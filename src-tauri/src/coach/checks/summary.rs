//! 점검 단위는 카드 수가 아니라 판정 함수·saved advice의 종류다.
use super::models::RecentRecords;
use crate::usage::Agent;
use serde::Serialize;

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckRecordRequirement {
    pub source: &'static str,
    pub checks: usize,
    pub recent_requests: u64,
    pub required_requests: u64,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckSummary {
    pub agent: Agent,
    /// 기록 부족을 제외하고 판정을 실행할 수 있는 점검 수.
    pub evaluated_checks: usize,
    pub insufficient_checks: usize,
    pub days: u64,
    pub recent_requests: u64,
    pub requirements: Vec<CheckRecordRequirement>,
}

pub(super) fn summaries(records: &RecentRecords) -> Vec<CheckSummary> {
    let known_requests = records.known.iter().map(|(c, _)| c.requests).sum::<u64>();
    let recent_requests = known_requests + records.unknown.iter().map(|c| c.requests).sum::<u64>();
    // 1건은 통계 임계값이 아니라 기존 판정이 모델/서브에이전트를 관측하는 데 필요한 최소 입력.
    // 기간은 기존 tuning.check_model_days. 카드 판정과 같은 전제를 보내며 새 기준은 만들지 않는다.
    // 서브에이전트 effort 점검은 모델 기록 안에서 서브에이전트를 찾는다. 서브에이전트를 안 쓰면 "해당 없음"(통과)이지
    // 기록 부족이 아니므로 모델 기록 하나에 4개를 묶는다.
    let requirements = vec![CheckRecordRequirement {
        source: "models",
        checks: 4,
        recent_requests: known_requests,
        required_requests: 1,
    }];
    let insufficient_checks = requirements
        .iter()
        .filter(|r| r.recent_requests < r.required_requests)
        .map(|r| r.checks)
        .sum();
    // list(): Claude 기록 4 + git/hooks/skills/long instructions/rules, Codex fast + saved 3종, Kiro saved 2종.
    [(Agent::Claude, 9), (Agent::Codex, 4), (Agent::Kiro, 2)]
        .into_iter()
        .map(|(agent, total)| {
            let is_claude = agent == Agent::Claude;
            let insufficient = if is_claude { insufficient_checks } else { 0 };
            CheckSummary {
                agent,
                evaluated_checks: total - insufficient,
                insufficient_checks: insufficient,
                days: if is_claude { records.days } else { 0 },
                recent_requests: if is_claude { recent_requests } else { 0 },
                requirements: if is_claude {
                    requirements.clone()
                } else {
                    vec![]
                },
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::coach::checks::{list, read_records};
    use crate::context::fsutil::testing::TempDir;
    use crate::tuning::Tuning;
    use time::macros::datetime;

    fn evaluate(home: &TempDir) -> Vec<CheckSummary> {
        let tuning = Tuning {
            check_model_days: 14,
            ..Tuning::default()
        };
        let records = read_records(
            home.path(),
            &tuning,
            crate::metrics::unix_secs(datetime!(2026-11-07 12:00 UTC)),
        );
        assert!(list(home.path(), &records, &tuning).is_empty());
        summaries(&records)
    }

    #[test]
    fn sufficient_records_and_clean_settings_report_all_checks_passed() {
        let home = TempDir::new("checks-summary-sufficient");
        home.write(".claude/settings.json", "{}");
        let line = serde_json::json!({"type":"assistant", "timestamp":"2026-11-07T11:00:00Z",
            "effort":"high", "message":{"id":"sub-1", "model":"claude-opus-5-5",
                "usage":{"input_tokens":1}}})
        .to_string();
        home.write(".claude/projects/-w/s/subagents/a.jsonl", &line);
        let got = evaluate(&home);
        assert_eq!(got[0].evaluated_checks, 9);
        assert_eq!(got[0].insufficient_checks, 0);
        assert_eq!(got[0].recent_requests, 1);
        assert_eq!(got[0].days, 14);
        assert!(
            got[0]
                .requirements
                .iter()
                .all(|r| r.recent_requests == r.required_requests)
        );
        let json = serde_json::to_value(&got[0]).unwrap();
        assert_eq!(json["evaluatedChecks"], 9);
        assert_eq!(json["requirements"][0]["requiredRequests"], 1);
    }

    #[test]
    fn zero_records_report_four_unassessed_checks_and_file_checks_passed() {
        let home = TempDir::new("checks-summary-empty");
        home.write(".claude/settings.json", "{}");
        let got = evaluate(&home);
        assert_eq!(got[0].evaluated_checks, 5);
        assert_eq!(got[0].insufficient_checks, 4);
        assert_eq!(got[0].recent_requests, 0);
        assert!(got[0].requirements.iter().all(|r| r.recent_requests == 0));
        for (summary, expected) in got[1..].iter().zip([4, 2]) {
            assert_eq!(summary.evaluated_checks, expected);
            assert_eq!(summary.insufficient_checks, 0);
            assert_eq!(summary.recent_requests, 0);
            assert_eq!(summary.days, 0);
            assert!(summary.requirements.is_empty());
        }
    }

    #[test]
    fn unknown_models_and_missing_subagents_are_not_counted_as_assessed() {
        let records = RecentRecords::from_requests(30, vec![(0.0, None, "unknown".into())]);
        let got = summaries(&records);
        assert_eq!(got[0].recent_requests, 1);
        assert_eq!(got[0].insufficient_checks, 4);
        let records = RecentRecords::from_requests(30, vec![(0.0, None, "claude-opus-5-5".into())]);
        let got = summaries(&records);
        // 서브에이전트 기록이 없어도 기록 부족이 아니다(해당 없음 = 통과).
        assert_eq!(got[0].evaluated_checks, 9);
        assert_eq!(got[0].insufficient_checks, 0);
    }
}
