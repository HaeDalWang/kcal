//! `kcal pick`: 에이전트가 일을 맡길 곳을 한 번에 고른다(docs/decisions/0036).
//!
//! `status.json`(스냅샷)만 읽는다. 한도 API·다른 CLI를 부르지 않고 타이머도 없다.
//! 기준값(남은 양·5시간 창·앞섬·낡음)은 사람마다 달라서 앱에 고정하지 않고 인자로 받는다.

use std::ffi::OsString;
use std::path::Path;

use serde::Serialize;
use time::OffsetDateTime;

use crate::status_cmd::{EXIT_USAGE, StatusAgent, StatusFile, StatusWindow, age, with_status};
use crate::usage::{Agent, ReasonKind};

const USAGE: &str = "usage: kcal pick [--from claude,kiro] [--min-left agent=N] [--max-5h N] [--max-lead N] [--max-age MINUTES] [--json]";
const DEFAULT_MAX_AGE_MINUTES: f64 = 30.0;

struct Options {
    /// 비교할 에이전트(순서가 동점일 때의 우선순위). 없으면 파일에 있는 전부.
    from: Option<Vec<String>>,
    min_left: Vec<(String, f64)>,
    max_5h: Option<f64>,
    max_lead: Option<f64>,
    max_age_minutes: f64,
    json: bool,
}

fn number(value: &str) -> Result<f64, String> {
    value
        .parse::<f64>()
        .ok()
        .filter(|n| n.is_finite() && *n >= 0.0)
        .ok_or_else(|| format!("not a non-negative number: {value}"))
}

fn agent_id(value: &str) -> Result<String, String> {
    Agent::from_id(value)
        .map(|agent| agent.id().to_owned())
        .ok_or_else(|| format!("unknown agent: {value}"))
}

/// `--flag value`와 `--flag=value`를 모두 받는다.
fn parse(args: &[OsString]) -> Result<Options, String> {
    let mut options = Options {
        from: None,
        min_left: Vec::new(),
        max_5h: None,
        max_lead: None,
        max_age_minutes: DEFAULT_MAX_AGE_MINUTES,
        json: false,
    };
    let mut iter = args.iter().map(|a| a.to_str().ok_or("non-UTF-8 argument"));
    while let Some(arg) = iter.next() {
        let arg = arg?;
        if arg == "--json" {
            options.json = true;
            continue;
        }
        let (flag, inline) = match arg.split_once('=') {
            Some((flag, value)) if flag.starts_with("--") => (flag, Some(value)),
            _ => (arg, None),
        };
        let value = match inline {
            Some(value) => value,
            None => iter
                .next()
                .ok_or_else(|| format!("{flag} needs a value"))??,
        };
        apply(&mut options, flag, value)?;
    }
    Ok(options)
}

fn apply(options: &mut Options, flag: &str, value: &str) -> Result<(), String> {
    match flag {
        "--from" => {
            let list: Result<Vec<_>, _> = value.split(',').map(agent_id).collect();
            options.from = Some(list?);
        }
        "--min-left" => {
            for pair in value.split(',') {
                let (agent, amount) = pair
                    .split_once('=')
                    .ok_or_else(|| format!("--min-left wants agent=N: {pair}"))?;
                options.min_left.push((agent_id(agent)?, number(amount)?));
            }
        }
        "--max-5h" => options.max_5h = Some(number(value)?),
        "--max-lead" => options.max_lead = Some(number(value)?),
        "--max-age" => options.max_age_minutes = number(value)?,
        _ => return Err(format!("unknown argument: {flag}")),
    }
    Ok(())
}

/// 뺀 이유. JSON에는 이 이름 그대로 나간다.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
enum Excluded {
    /// 꺼져 있거나 스냅샷에 없는 에이전트.
    NotTracked,
    /// 비교할 창(주간·월)이나 초기화 시각이 없다.
    NoData,
    /// 조회가 막혔다(설치·로그인 필요 / 조회 실패). 마지막 값이 남아 있어도 쓰지 않는다.
    Setup,
    Failure,
    Stale,
    /// `--min-left`가 있는데 크레딧 수(`used`·`limit`)가 없다.
    NoCount,
    LowLeft,
    FiveHourFull,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
enum NoneReason {
    NoCandidate,
    /// 후보가 둘 이상이고 모두 `--max-lead`를 넘게 앞선다.
    AllAhead,
}

/// 에이전트 하나의 판정과 근거 수치.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct Row {
    agent: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    excluded: Option<Excluded>,
    /// 비교한 창: Kiro는 `month`, 나머지는 `7d`.
    #[serde(skip_serializing_if = "Option::is_none")]
    window: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    used_percent: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    lead_points: Option<f64>,
    /// 남은 크레딧(`limit - used`). 크레딧 수가 있는 창만.
    #[serde(skip_serializing_if = "Option::is_none")]
    left: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    five_hour_percent: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    age_minutes: Option<i64>,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct Decision {
    schema: u32,
    /// 고른 에이전트 id, 없으면 `none`.
    pick: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    none_reason: Option<NoneReason>,
    agents: Vec<Row>,
}

fn find<'a>(windows: &'a [StatusWindow], id: &str) -> Option<&'a StatusWindow> {
    windows.iter().find(|w| w.id == id)
}

fn row_of(name: &str, agent: Option<&StatusAgent>, now: OffsetDateTime) -> Row {
    let mut row = Row {
        agent: name.to_owned(),
        excluded: Some(Excluded::NotTracked),
        window: None,
        used_percent: None,
        lead_points: None,
        left: None,
        five_hour_percent: None,
        age_minutes: None,
    };
    let Some(agent) = agent else { return row };
    row.excluded = None;
    let five = find(&agent.windows, "5h");
    let compare = find(&agent.windows, "month").or_else(|| find(&agent.windows, "7d"));
    row.five_hour_percent = five.map(|w| w.used_percent);
    if let Some(w) = compare {
        row.window = Some(w.id.clone());
        row.used_percent = Some(w.used_percent);
        row.lead_points = w.lead_points;
        row.left = w.used.zip(w.limit).map(|(used, limit)| limit - used);
    }
    let oldest = [five, compare]
        .into_iter()
        .flatten()
        .filter_map(|w| w.measured_at)
        .min();
    row.age_minutes = oldest.map(|at| (now - at).whole_minutes().max(0));
    row
}

/// 뺄 이유가 있으면 첫 번째 것. 순서: 조회 막힘 → 값 없음 → 낡음 → 남은 양 → 5시간 창.
fn exclusion(row: &Row, agent: &StatusAgent, options: &Options) -> Option<Excluded> {
    if let Some(kind) = agent.problem {
        return Some(match kind {
            ReasonKind::Setup => Excluded::Setup,
            ReasonKind::Failure => Excluded::Failure,
        });
    }
    let Some(age) = row.age_minutes.filter(|_| row.lead_points.is_some()) else {
        return Some(Excluded::NoData);
    };
    if age as f64 > options.max_age_minutes {
        return Some(Excluded::Stale);
    }
    if let Some((_, min)) = options.min_left.iter().find(|(id, _)| *id == row.agent) {
        match row.left {
            None => return Some(Excluded::NoCount),
            Some(left) if left < *min => return Some(Excluded::LowLeft),
            Some(_) => {}
        }
    }
    let full = options.max_5h.zip(row.five_hour_percent);
    full.is_some_and(|(max, used)| used >= max)
        .then_some(Excluded::FiveHourFull)
}

fn decide(file: &StatusFile, options: &Options, now: OffsetDateTime) -> Decision {
    let names: Vec<String> = options
        .from
        .clone()
        .unwrap_or_else(|| file.agents.iter().map(|a| a.agent.clone()).collect());
    let rows: Vec<Row> = names
        .iter()
        .map(|name| {
            let agent = file.agents.iter().find(|a| a.agent == *name);
            let mut row = row_of(name, agent, now);
            if let Some(agent) = agent {
                row.excluded = exclusion(&row, agent, options);
            }
            row
        })
        .collect();
    let candidates: Vec<&Row> = rows.iter().filter(|r| r.excluded.is_none()).collect();
    let (pick, none_reason) = choose(&candidates, options.max_lead);
    Decision {
        schema: 1,
        pick,
        none_reason,
        agents: rows,
    }
}

/// 앞섬이 가장 낮은 후보(동점이면 `--from` 순서). 후보가 둘 이상이고 모두 `max_lead`를 넘으면 `none`.
fn choose(candidates: &[&Row], max_lead: Option<f64>) -> (String, Option<NoneReason>) {
    let lead = |r: &&Row| r.lead_points.unwrap_or(f64::MAX);
    let Some(best) = candidates.iter().min_by(|a, b| lead(a).total_cmp(&lead(b))) else {
        return ("none".to_owned(), Some(NoneReason::NoCandidate));
    };
    let all_ahead = max_lead.is_some_and(|max| candidates.iter().all(|r| lead(r) > max));
    if candidates.len() >= 2 && all_ahead {
        return ("none".to_owned(), Some(NoneReason::AllAhead));
    }
    (best.agent.clone(), None)
}

/// 첫 단어가 답이다. 뒤는 에이전트별 근거: `kiro 4644 left, month 54%, +17%p | claude 7d 43%, -5%p, 5h 40% | 2m ago`.
fn line(decision: &Decision) -> String {
    let mut parts: Vec<String> = decision.agents.iter().map(describe).collect();
    let oldest = decision.agents.iter().filter_map(|r| r.age_minutes).max();
    if let Some(minutes) = oldest {
        parts.push(age(time::Duration::minutes(minutes)));
    }
    format!("{}  {}", decision.pick, parts.join(" | "))
}

fn describe(row: &Row) -> String {
    let mut items = Vec::new();
    if let Some(left) = row.left {
        items.push(format!("{left:.0} left"));
    }
    if let (Some(window), Some(used)) = (&row.window, row.used_percent) {
        items.push(format!("{window} {used:.0}%"));
    }
    if let Some(lead) = row.lead_points {
        items.push(format!("{lead:+.0}%p"));
    }
    if let Some(five) = row.five_hour_percent {
        items.push(format!("5h {five:.0}%"));
    }
    let mut text = format!("{} {}", row.agent, items.join(", "));
    if let Some(reason) = row.excluded {
        let name = serde_json::to_value(reason)
            .ok()
            .and_then(|v| v.as_str().map(str::to_owned))
            .unwrap_or_default();
        text = format!("{} (excluded: {name})", text.trim_end());
    }
    text
}

/// `kcal pick ...`. (종료 코드, stdout, stderr). 인자 오류는 파일을 읽기 전에 64로 끝낸다.
pub fn run(
    args: &[OsString],
    config: &Path,
    data: &Path,
    now: OffsetDateTime,
) -> (i32, String, String) {
    let options = match parse(args) {
        Ok(options) => options,
        Err(why) => return (EXIT_USAGE, String::new(), format!("{why}\n{USAGE}")),
    };
    with_status(config, data, now, |file| {
        let decision = decide(&file, &options, now);
        let out = if options.json {
            serde_json::to_string_pretty(&decision).unwrap_or_default()
        } else {
            line(&decision)
        };
        (0, out, String::new())
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::status_cmd::at;
    use serde_json::{Value, json};
    use time::macros::datetime;

    const NOW: OffsetDateTime = datetime!(2026-12-12 10:00 UTC);
    const WEEK_HALF: &str = "2026-12-15T22:00:00Z"; // 7일 창의 딱 절반이 지났다.
    const MONTH_END: &str = "2027-01-01T00:00:00Z"; // 12월 창: 36.8% 지났다.

    fn window(id: &str, used: f64, resets: &str, extra: Value) -> Value {
        let mut w = json!({"id": id, "usedPercent": used, "resetsAt": resets,
            "measuredAt": "2026-12-12T09:58:00Z", "source": "measured"});
        w.as_object_mut()
            .unwrap()
            .extend(extra.as_object().unwrap().clone());
        w
    }

    fn claude(used_7d: f64, used_5h: f64) -> Value {
        json!({"agent": "claude", "windows": [
            window("5h", used_5h, "2026-12-12T13:00:00Z", json!({})),
            window("7d", used_7d, WEEK_HALF, json!({}))]})
    }

    fn kiro(used: f64, limit: f64) -> Value {
        json!({"agent": "kiro", "windows": [
            window("month", used / limit * 100.0, MONTH_END, json!({"used": used, "limit": limit}))]})
    }

    fn file(agents: &[Value]) -> StatusFile {
        let raw = json!({"schema": 1, "generatedAt": "2026-12-12T09:58:00Z", "agents": agents});
        at(serde_json::from_value(raw).unwrap(), NOW)
    }

    fn pick(agents: &[Value], args: &[&str]) -> Decision {
        let args: Vec<OsString> = args.iter().map(OsString::from).collect();
        decide(&file(agents), &parse(&args).unwrap(), NOW)
    }

    fn reasons(d: &Decision) -> Vec<(&str, Option<Excluded>)> {
        d.agents
            .iter()
            .map(|r| (r.agent.as_str(), r.excluded))
            .collect()
    }

    #[test]
    fn picks_the_agent_that_leads_less() {
        // claude 43% 사용, 50% 지남 → -7. kiro 54% 사용, 36.8% 지남 → +17.
        let d = pick(
            &[kiro(2500.0, 4630.0), claude(43.0, 40.0)],
            &["--from", "kiro,claude"],
        );
        assert_eq!(d.pick, "claude");
        let k = &d.agents[0];
        assert_eq!(k.left, Some(2130.0));
        assert!((k.lead_points.unwrap() - 17.2).abs() < 0.2, "{k:?}");
        let c = &d.agents[1];
        assert!((c.lead_points.unwrap() + 7.0).abs() < 1e-6, "{c:?}");
        assert_eq!(line(&d).split_whitespace().next(), Some("claude"));
        // 반대로 claude가 더 빨리 쓰면 kiro.
        assert_eq!(
            pick(&[kiro(1000.0, 4630.0), claude(80.0, 40.0)], &[]).pick,
            "kiro"
        );
    }

    #[test]
    fn excludes_agent_whose_remaining_is_below_min_left() {
        let d = pick(
            &[kiro(4300.0, 4630.0), claude(80.0, 10.0)],
            &["--from=kiro,claude", "--min-left", "kiro=500"],
        );
        assert_eq!(d.pick, "claude");
        assert_eq!(d.agents[0].excluded, Some(Excluded::LowLeft));
        // 크레딧 수가 없으면 비교할 수 없어 뺀다.
        let d = pick(&[claude(10.0, 10.0)], &["--min-left", "claude=5"]);
        assert_eq!(d.agents[0].excluded, Some(Excluded::NoCount));
    }

    #[test]
    fn excludes_agent_whose_five_hour_window_is_too_full() {
        let d = pick(
            &[claude(10.0, 90.0), kiro(4000.0, 4630.0)],
            &["--max-5h", "90"],
        );
        assert_eq!(d.pick, "kiro");
        assert_eq!(d.agents[0].excluded, Some(Excluded::FiveHourFull));
        assert_eq!(
            pick(&[claude(10.0, 89.0)], &["--max-5h", "90"]).pick,
            "claude"
        );
    }

    #[test]
    fn none_when_two_or_more_candidates_all_lead_beyond_max_lead() {
        let both = [kiro(3000.0, 4630.0), claude(80.0, 10.0)];
        let d = pick(&both, &["--max-lead", "15"]);
        assert_eq!(
            (d.pick.as_str(), d.none_reason),
            ("none", Some(NoneReason::AllAhead))
        );
        // 하나만 남으면 앞서도 그것을 고른다(남은 후보가 하나뿐이라서).
        let d = pick(&both, &["--max-lead", "15", "--min-left", "kiro=9999"]);
        assert_eq!((d.pick.as_str(), d.none_reason), ("claude", None));
        // max-lead 없으면 기준 없음.
        assert_ne!(pick(&both, &[]).pick, "none");
    }

    #[test]
    fn none_when_no_candidate_is_left() {
        let d = pick(
            &[claude(10.0, 95.0)],
            &["--max-5h", "90", "--from", "claude,codex"],
        );
        assert_eq!(
            (d.pick.as_str(), d.none_reason),
            ("none", Some(NoneReason::NoCandidate))
        );
        assert_eq!(
            reasons(&d),
            [
                ("claude", Some(Excluded::FiveHourFull)),
                ("codex", Some(Excluded::NotTracked))
            ]
        );
    }

    #[test]
    fn excludes_stale_values_with_30_minute_default() {
        let mut old = claude(10.0, 10.0);
        for w in old["windows"].as_array_mut().unwrap() {
            w["measuredAt"] = json!("2026-12-12T09:20:00Z"); // 40분 전
        }
        let d = pick(&[old.clone(), kiro(1000.0, 4630.0)], &[]);
        assert_eq!(
            (d.pick.as_str(), d.agents[0].excluded),
            ("kiro", Some(Excluded::Stale))
        );
        assert_eq!(d.agents[0].age_minutes, Some(40));
        assert_eq!(pick(&[old], &["--max-age", "60"]).pick, "claude");
    }

    #[test]
    fn excludes_agent_whose_last_check_failed_even_with_old_values_kept() {
        let mut failed = claude(10.0, 10.0);
        failed["problem"] = json!("failure");
        let mut setup = kiro(1000.0, 4630.0);
        setup["problem"] = json!("setup");
        let d = pick(&[failed, setup], &[]);
        assert_eq!(
            reasons(&d),
            [
                ("claude", Some(Excluded::Failure)),
                ("kiro", Some(Excluded::Setup))
            ]
        );
        assert_eq!(d.pick, "none");
    }

    #[test]
    fn window_whose_reset_has_passed_counts_as_fresh_estimate() {
        let mut passed = claude(95.0, 99.0);
        passed["windows"][0]["resetsAt"] = json!("2026-12-12T09:59:00Z");
        passed["windows"][1]["resetsAt"] = json!("2026-12-12T09:59:30Z");
        let d = pick(&[passed, kiro(2000.0, 4630.0)], &["--max-5h", "90"]);
        let c = &d.agents[0];
        assert_eq!(
            (c.used_percent, c.lead_points, c.five_hour_percent),
            (Some(0.0), Some(0.0), Some(0.0))
        );
        assert_eq!(d.pick, "claude");
    }

    #[test]
    fn bad_arguments_exit_64_before_reading_anything() {
        let dir = std::env::temp_dir().join("kcal-pick-no-such-dir");
        for args in [
            &["--bogus"][..],
            &["--from", "gpt"],
            &["--min-left", "kiro"],
            &["--max-5h", "x"],
            &["--max-lead"],
            &["--max-age", "-1"],
        ] {
            let args: Vec<OsString> = args.iter().map(OsString::from).collect();
            let (code, out, err) = run(&args, &dir, &dir, NOW);
            assert_eq!((code, out.as_str()), (EXIT_USAGE, ""), "{args:?}");
            assert!(err.contains("usage: kcal pick"), "{err}");
        }
    }

    #[test]
    fn off_exits_2_and_json_names_picked_and_excluded_agents() {
        let dir = std::env::temp_dir().join(format!("kcal-pick-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let settings = |on: bool| format!(r#"{{"language":"en","statusCommand":{on}}}"#);
        std::fs::write(dir.join("settings.json"), settings(false)).unwrap();
        let (code, out, err) = run(&[], &dir, &dir, NOW);
        assert_eq!((code, out.as_str()), (2, ""));
        assert!(err.contains("off"), "{err}");

        std::fs::write(dir.join("settings.json"), settings(true)).unwrap();
        let raw = json!({"schema": 1, "generatedAt": "2026-12-12T09:58:00Z",
            "agents": [claude(43.0, 99.0), kiro(1000.0, 4630.0)]});
        std::fs::write(dir.join("status.json"), raw.to_string()).unwrap();
        let args = ["--json", "--max-5h", "90"].map(OsString::from);
        let (code, out, _) = run(&args, &dir, &dir, NOW);
        assert_eq!(code, 0);
        let json: Value = serde_json::from_str(&out).unwrap();
        assert_eq!(json["pick"], "kiro");
        assert_eq!(json["agents"][0]["excluded"], "five-hour-full");
        assert!(json["agents"][1].get("excluded").is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }
}
