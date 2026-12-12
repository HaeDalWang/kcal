//! Antigravity 지표(결정 0034). `~/.gemini/antigravity-cli/conversation_summaries.db`(SQLite, WAL)의
//! `conversation_summaries`에서 대화마다 `step_count`·`last_modified_time`만 읽는다(읽기 전용). 토큰은 protobuf
//! 스키마가 비공개라 읽지 않는다. 요청 = 단계(`step_count`, 도구 호출 포함)이고, 대화가 마지막으로 바뀐
//! 시각의 시간 버킷에 통째로 넣는다(대화 안 단계별 시각은 protobuf라 모른다). 5시간 한도가 없어 막대는 비운다.

use std::path::{Path, PathBuf};

use rusqlite::{Connection, OpenFlags};

use super::{AgentMetrics, BarUnit, FIVE_HOURS_SECS, hourly, hourly_start};
use crate::context::paths;
use crate::tuning::Tuning;
use crate::usage::Agent;

pub(crate) fn db_path(home: &Path) -> PathBuf {
    paths::antigravity_root(home)
        .join("antigravity-cli")
        .join("conversation_summaries.db")
}

/// (마지막 바뀐 시각 유닉스 초, 단계 수). `cut` 이후만. 파일이 없거나 못 열면 `None`.
fn read_rows(db: &Path, cut: f64, busy: std::time::Duration) -> Option<Vec<(f64, u64)>> {
    if !db.is_file() {
        return None;
    }
    let conn = Connection::open_with_flags(
        db,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )
    .inspect_err(|e| eprintln!("kcal: Antigravity 기록을 열지 못했어요({e})"))
    .ok()?;
    conn.busy_timeout(busy).ok()?;
    // strftime('%s')가 "+00:00" 꼬리와 소수초를 처리한다. 읽을 수 없는 시각은 NULL이라 걸러진다.
    let mut statement = conn
        .prepare(
            "SELECT ts, step_count FROM (SELECT CAST(strftime('%s', last_modified_time) AS INTEGER) AS ts, \
             step_count FROM conversation_summaries) WHERE ts >= ?1 AND step_count > 0",
        )
        .inspect_err(|e| eprintln!("kcal: Antigravity 기록 형식이 예상과 달라요({e})"))
        .ok()?;
    let rows = statement
        .query_map([cut as i64], |row| {
            Ok((
                row.get::<_, i64>(0)? as f64,
                row.get::<_, i64>(1)?.max(0) as u64,
            ))
        })
        .ok()?
        .filter_map(Result::ok)
        .collect();
    Some(rows)
}

/// 기록 파일이 없으면 `None`(화면은 이 에이전트의 기록 카드를 그리지 않는다).
pub fn metrics(home: &Path, now: f64, tuning: &Tuning) -> Option<AgentMetrics> {
    let rows = read_rows(
        &db_path(home),
        hourly_start(now, tuning.bar_days),
        tuning.antigravity_db_timeout(),
    )?;
    Some(from_rows(&rows, now, tuning.bar_days))
}

fn from_rows(rows: &[(f64, u64)], now: f64, days: u64) -> AgentMetrics {
    let steps: Vec<(f64, u64)> = rows.iter().copied().filter(|(ts, _)| *ts <= now).collect();
    let recent: u64 = steps
        .iter()
        .filter(|(ts, _)| *ts >= now - FIVE_HOURS_SECS)
        .map(|(_, n)| n)
        .sum();
    // ponytail: 단계마다 시각을 한 번씩 펼친다. 대화 하나가 수만 단계면 느려진다 → 버킷에 직접 더하기.
    let requests: Vec<f64> = steps
        .iter()
        .flat_map(|&(ts, n)| std::iter::repeat_n(ts, n as usize))
        .collect();
    let used: Vec<(f64, f64)> = steps.iter().map(|&(ts, n)| (ts, n as f64)).collect();
    AgentMetrics {
        agent: Agent::Antigravity,
        recent_requests: Some(recent),
        cache_hit_ratio: None,
        // 막대가 비어 있어 단위는 쓰이지 않는다. 시간 버킷 `used`는 요청 수다.
        bar_unit: BarUnit::Percent,
        bars: Vec::new(),
        hourly: hourly(now, days, &requests, &used),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::context::fsutil::testing::TempDir;
    use crate::metrics::DAY_SECS;

    const H: f64 = 3600.0;

    #[test]
    fn counts_steps_in_the_last_five_hours_and_per_hour_bucket() {
        let now = 100.0 * DAY_SECS + 30.0 * 60.0;
        let rows = [
            (now - H, 4),
            (now - 6.0 * H, 2),
            (now - 4.0 * DAY_SECS, 7), // 기간(2일 + 1) 밖
            (now + H, 9),              // 미래
        ];
        let got = from_rows(&rows, now, 2);
        assert_eq!(got.recent_requests, Some(4));
        assert!(got.bars.is_empty());
        let requests: u64 = got.hourly.iter().map(|b| b.requests).sum();
        let used: f64 = got.hourly.iter().map(|b| b.used).sum();
        assert_eq!((requests, used), (6, 6.0));
    }

    #[test]
    fn reads_a_wal_database_read_only_and_skips_unreadable_times() {
        let dir = TempDir::new("agy-summaries");
        let db = dir.path().join("conversation_summaries.db");
        let conn = Connection::open(&db).unwrap();
        conn.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE conversation_summaries (conversation_id text, step_count integer NOT NULL DEFAULT 0, last_modified_time datetime NOT NULL);
             INSERT INTO conversation_summaries VALUES ('a', 2, '2026-12-12 08:07:38.609677+00:00');
             INSERT INTO conversation_summaries VALUES ('b', 4, '2026-12-12 09:51:54.023209+00:00');
             INSERT INTO conversation_summaries VALUES ('c', 3, 'garbage');
             INSERT INTO conversation_summaries VALUES ('d', 0, '2026-12-12 09:00:00+00:00');",
        )
        .unwrap();
        // 쓰는 연결이 열린 채로 읽어도 된다.
        let rows = read_rows(&db, 0.0, std::time::Duration::from_secs(2)).unwrap();
        drop(conn);
        let mut steps: Vec<u64> = rows.iter().map(|r| r.1).collect();
        steps.sort();
        assert_eq!(steps, [2, 4]);
        assert!(rows.iter().all(|(ts, _)| *ts > 1.78e9));
        assert!(
            read_rows(
                &dir.path().join("none.db"),
                0.0,
                std::time::Duration::from_secs(2)
            )
            .is_none()
        );
    }

    /// 이 Mac의 실제 기록: `cargo test antigravity_real -- --ignored --nocapture`.
    #[test]
    #[ignore]
    fn antigravity_real_records() {
        let home = std::env::home_dir().unwrap();
        let now = super::super::unix_secs(time::OffsetDateTime::now_utc());
        let got = metrics(&home, now, &Tuning::default()).expect("기록 파일 없음");
        let days = got.hourly.iter().filter(|b| b.requests > 0).fold(
            std::collections::BTreeMap::<String, u64>::new(),
            |mut m, b| {
                *m.entry(b.starts_at.date().to_string()).or_default() += b.requests;
                m
            },
        );
        let rows = read_rows(&db_path(&home), 0.0, std::time::Duration::from_secs(2)).unwrap();
        println!(
            "conversations(all time)={} recent5h={:?}",
            rows.len(),
            got.recent_requests
        );
        println!("days_with_requests={} per-day(UTC)={days:?}", days.len());
    }
}
