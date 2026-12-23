//! 진행 표시 테스트: stream-json 줄(실측 모양, CLI 2.1.356) → 단계·쓴 양. 실제 `claude`는 실행하지 않는다.

use serde_json::json;

use super::progress::{PROGRESS_INTERVAL, Phase, Tracker};
use super::*;

const STEP: Duration = PROGRESS_INTERVAL;

fn line(event: Value) -> Vec<u8> {
    json!({"type": "stream_event", "event": event, "parent_tool_use_id": null})
        .to_string()
        .into_bytes()
}

fn message_start() -> Vec<u8> {
    line(json!({"type": "message_start", "message": {}}))
}

fn block_start(index: u64, kind: &str, name: &str) -> Vec<u8> {
    line(json!({"type": "content_block_start", "index": index,
        "content_block": {"type": kind, "name": name, "input": {}}}))
}

fn tool_start(index: u64) -> Vec<u8> {
    block_start(index, "tool_use", "StructuredOutput")
}

fn delta(index: u64, part: &str) -> Vec<u8> {
    line(json!({"type": "content_block_delta", "index": index,
        "delta": {"type": "input_json_delta", "partial_json": part}}))
}

fn stop(index: u64) -> Vec<u8> {
    line(json!({"type": "content_block_stop", "index": index}))
}

/// 줄마다 `STEP`씩 지난 것으로 넣고 나온 (단계, 쓴 양)을 모은다.
fn feed(count: Count, total: usize, lines: &[Vec<u8>]) -> Vec<(Phase, usize)> {
    let start = Instant::now();
    let (mut tracker, first) = Tracker::new("id", count, total, start);
    let mut seen = vec![(first.phase, first.done)];
    let mut at = start;
    for line in lines {
        at += STEP;
        if let Some(p) = tracker.line(line, at) {
            seen.push((p.phase, p.done));
        }
    }
    seen
}

#[test]
fn phases_go_sending_thinking_writing_and_count_text_characters_only() {
    use Phase::{Sending, Thinking, Writing};
    let lines = [
        br#"{"type":"system","subtype":"init"}"#.to_vec(),
        message_start(),
        block_start(0, "thinking", ""),
        line(json!({"type": "content_block_delta", "index": 0,
            "delta": {"type": "thinking_delta", "thinking": ""}})),
        stop(0),
        block_start(1, "text", ""),
        line(json!({"type": "content_block_delta", "index": 1,
            "delta": {"type": "text_delta", "text": "설명"}})),
        stop(1),
        tool_start(2),
        delta(2, ""),
        delta(2, r#"{"text": "abc"#),
        delta(2, r#"de", "removed": ["text", "무시"]}"#),
        stop(2),
        b"not json\n".to_vec(),
    ];
    assert_eq!(
        feed(Count::Text, 9, &lines),
        [
            (Sending, 0),
            (Thinking, 0),
            (Writing, 0),
            (Writing, 3),
            (Writing, 5)
        ]
    );
}

#[test]
fn chunks_cut_inside_an_escape_count_one_character_each() {
    // \n, \", \uAC00, 서로게이트 쌍 하나, 글자 a = 다섯 글자. 한 글자씩 끊어 보낸다.
    let answer = r#"{"removed": ["x"], "text": "\n\"\uac00\ud83d\ude00a"}"#;
    let mut lines = vec![tool_start(0)];
    lines.extend(answer.chars().map(|c| delta(0, &c.to_string())));
    assert_eq!(
        feed(Count::Text, 5, &lines).last(),
        Some(&(Phase::Writing, 5))
    );
}

#[test]
fn a_retry_never_goes_back() {
    let lines = [
        message_start(),
        tool_start(0),
        delta(0, r#"{"text": "abcdef"#),
        stop(0),
        message_start(),
        block_start(0, "thinking", ""),
        stop(0),
        tool_start(1),
        delta(1, r#"{"text": "ab"#),
        delta(1, r#"cdefgh"}"#),
    ];
    let seen = feed(Count::Text, 8, &lines);
    assert!(
        seen.windows(2)
            .all(|w| w[0].0 <= w[1].0 && w[0].1 <= w[1].1),
        "{seen:?}"
    );
    assert_eq!(seen.last(), Some(&(Phase::Writing, 8)));
}

#[test]
fn rules_count_completed_key_names_up_to_the_total() {
    let lines = [
        tool_start(0),
        delta(0, r#"{"rules": [{"ke"#),
        delta(0, r#"y": "r1", "reason": "\"key\": x", "name": "key"}"#),
        delta(0, r#", {"key"#),
        delta(0, r#"": "r2"}, {"key": "r3"}]}"#),
    ];
    let done: Vec<usize> = feed(Count::Rules, 2, &lines).iter().map(|s| s.1).collect();
    assert_eq!(done, [0, 0, 1, 2]);
}

#[test]
fn count_changes_are_sent_at_most_every_half_second_but_phases_at_once() {
    let start = Instant::now();
    let (mut tracker, _) = Tracker::new("id", Count::Text, 10, start);
    let soon = start + Duration::from_millis(10);
    assert_eq!(
        tracker.line(&message_start(), soon).unwrap().phase,
        Phase::Thinking
    );
    assert_eq!(
        tracker.line(&tool_start(0), soon).unwrap().phase,
        Phase::Writing
    );
    assert_eq!(tracker.line(&delta(0, r#"{"text": "a"#), soon), None);
    let later = soon + Duration::from_millis(499);
    assert_eq!(tracker.line(&delta(0, "b"), later), None);
    let due = soon + PROGRESS_INTERVAL;
    assert_eq!(tracker.line(&delta(0, "c"), due).unwrap().done, 3);
}

#[cfg(unix)]
mod fake_stream {
    use super::*;
    use crate::context::fsutil::testing::TempDir;
    use std::os::unix::fs::PermissionsExt;

    /// `stream`을 그대로 내는 가짜 claude로 `execute`를 한 번 돌린다.
    fn execute_with(
        name: &str,
        tail: &str,
        stream: &[Vec<u8>],
    ) -> (Result<Value, HandoffError>, Vec<Progress>) {
        let dir = TempDir::new(&format!("handoff-progress-{name}"));
        let body = String::from_utf8(stream.join(&b'\n')).unwrap();
        dir.write("bin/stream.jsonl", &body);
        let script = format!(
            "#!/bin/sh\nd=\"$(dirname \"$0\")\"\nprintf '%s\\n' \"$@\" > \"$d/args\"\ncat > /dev/null\n{tail}\n"
        );
        let cli = dir.write("bin/claude", &script);
        std::fs::set_permissions(&cli, std::fs::Permissions::from_mode(0o755)).unwrap();
        let spec = RunSpec {
            cli: Some(cli.clone()),
            dir: dir.path().join(DIR_NAME),
            timeout: Duration::from_secs(5),
        };
        let mut seen = Vec::new();
        let result = tauri::async_runtime::block_on(execute::<Value>(
            &spec,
            &cli,
            "prompt",
            "{}",
            Watch {
                id: "card",
                count: Count::Text,
                total: 4,
                on_progress: &mut |p| seen.push(p),
            },
        ));
        let args = std::fs::read_to_string(dir.path().join("bin/args")).unwrap();
        for arg in ["stream-json", "--verbose", "--include-partial-messages"] {
            assert!(args.lines().any(|l| l == arg), "{arg} missing: {args}");
        }
        (result, seen)
    }

    fn result_line(body: Value) -> Vec<u8> {
        body.to_string().into_bytes()
    }

    fn phases(seen: &[Progress]) -> Vec<Phase> {
        seen.iter().map(|p| p.phase).collect()
    }

    const CAT: &str = "cat \"$d/stream.jsonl\"";

    #[test]
    fn result_line_is_judged_and_large_stderr_does_not_block() {
        let ok = result_line(
            json!({"type": "result", "is_error": false, "structured_output": {"a": 1}}),
        );
        // stderr 200KiB를 stdout보다 먼저 쓴다. 비우지 않으면 파이프가 차서 시간 초과가 난다.
        let tail = format!("head -c 204800 /dev/zero >&2\n{CAT}");
        let stream = [message_start(), tool_start(0), ok];
        let (result, seen) = execute_with("stderr", &tail, &stream);
        assert_eq!(result, Ok(json!({"a": 1})));
        assert_eq!(
            phases(&seen),
            [Phase::Sending, Phase::Thinking, Phase::Writing]
        );
        assert_eq!((seen[0].id.as_str(), seen[0].total), ("card", 4));
    }

    #[test]
    fn a_stream_without_a_result_line_is_a_failure() {
        let (result, seen) = execute_with("no-result", CAT, &[message_start()]);
        assert_eq!(result, Err(failed("Claude 응답을 읽지 못했어요")));
        assert_eq!(phases(&seen), [Phase::Sending, Phase::Thinking]);
    }

    #[test]
    fn a_404_result_line_is_opus_unavailable() {
        let not_found = result_line(json!({"type": "result", "is_error": true,
            "terminal_reason": "api_error", "api_error_status": 404}));
        let tail = format!("{CAT}\nexit 1");
        let (result, _) = execute_with("404", &tail, &[not_found]);
        assert_eq!(result, Err(HandoffError::OpusUnavailable));
    }
}
