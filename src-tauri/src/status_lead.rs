//! 한도 창의 "앞섬"(사용률 - 지난 시간 비율, %p). 팝오버의 `src/lib/pace.ts`와 같은 정의다(docs/decisions/0036).

use time::OffsetDateTime;

/// 창의 시작. 5h·7d는 고정 길이, 월은 `resetsAt`에서 달력 1개월을 뺀 시각(`pace.ts`의 `windowLength`와 같다).
/// 그 달에 없는 날(3월 31일 - 1개월)은 JS `setUTCMonth`처럼 다음 달로 넘어간다(= 3월 3일). 계산은 UTC.
fn window_start(id: &str, resets_at: OffsetDateTime) -> Option<OffsetDateTime> {
    match id {
        "5h" => Some(resets_at - time::Duration::hours(5)),
        "7d" => Some(resets_at - time::Duration::days(7)),
        "month" => {
            let date = resets_at.date();
            let (year, month) = if date.month() == time::Month::January {
                (date.year() - 1, time::Month::December)
            } else {
                (date.year(), date.month().previous())
            };
            let last = time::util::days_in_month(month, year);
            let first = time::Date::from_calendar_date(year, month, last.min(date.day())).ok()?;
            let overflow = i64::from(date.day().saturating_sub(last));
            Some(resets_at.replace_date(first + time::Duration::days(overflow)))
        }
        _ => None,
    }
}

/// 사용률 - 지난 시간 비율(%p). 초기화 시각이 없거나 모르는 창이면 `None`.
/// 초기화가 이미 지났으면 새 창은 0% 사용·막 시작으로 보고 0.
pub(crate) fn lead_points(
    id: &str,
    used_percent: f64,
    resets_at: Option<OffsetDateTime>,
    now: OffsetDateTime,
) -> Option<f64> {
    let resets_at = resets_at?;
    if resets_at <= now {
        return Some(0.0);
    }
    let start = window_start(id, resets_at)?;
    let length = (resets_at - start).as_seconds_f64();
    let elapsed = ((now - start).as_seconds_f64() / length).clamp(0.0, 1.0);
    Some(used_percent - 100.0 * elapsed)
}

#[cfg(test)]
mod tests {
    use super::*;
    use time::macros::datetime;

    /// `src/lib/pace.test.ts`·`pace.ts`와 같은 정의: 앞섬 = -(남은 % - 균등하게 썼다면 남았을 %).
    #[test]
    fn lead_matches_pace_ts_for_fixed_and_calendar_month_windows() {
        let near = |a: Option<f64>, b: f64| assert!((a.unwrap() - b).abs() < 1e-9, "{a:?} != {b}");
        let now = datetime!(2026-12-12 10:00 UTC);
        // 5h·7d: 절반이 지났다.
        near(
            lead_points("5h", 70.0, Some(now + time::Duration::minutes(150)), now),
            20.0,
        );
        near(
            lead_points("7d", 50.0, Some(now + time::Duration::hours(84)), now),
            0.0,
        );
        // 월: 12월 1일 시작 → 1월 1일 초기화(31일). 15.5일 지난 12-16 12:00.
        let mid = datetime!(2026-12-16 12:00 UTC);
        let reset = Some(datetime!(2027-01-01 0:00 UTC));
        near(
            lead_points("month", 60.0, reset, mid),
            60.0 - 100.0 * 15.5 / 31.0,
        );
        // 2월(28일): 3월 1일 초기화는 2월 1일 시작.
        let feb = datetime!(2026-02-15 0:00 UTC);
        near(
            lead_points("month", 0.0, Some(datetime!(2026-03-01 0:00 UTC)), feb),
            -50.0,
        );
        // 3월 31일 - 1개월: JS `setMonth`는 2월 31일 = 3월 3일로 넘어간다(길이 28일).
        let overflow = datetime!(2026-03-31 0:00 UTC);
        assert_eq!(
            window_start("month", overflow),
            Some(datetime!(2026-03-03 0:00 UTC))
        );
        // 1월 초기화는 전년 12월.
        assert_eq!(
            window_start("month", datetime!(2027-01-15 8:00 UTC)),
            Some(datetime!(2026-12-15 8:00 UTC))
        );
        // 초기화 시각이 없거나 지났거나 모르는 창.
        assert_eq!(lead_points("7d", 50.0, None, now), None);
        assert_eq!(
            lead_points("7d", 0.0, Some(now - time::Duration::hours(1)), now),
            Some(0.0)
        );
        assert_eq!(
            lead_points("nope", 5.0, Some(now + time::Duration::hours(1)), now),
            None
        );
    }
}
