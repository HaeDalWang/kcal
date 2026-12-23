# 0040. Claude에게 맡긴 동안 진행을 보인다

## Summary (English)

- Decision: the handoff run uses `--output-format stream-json --verbose --include-partial-messages`. Rust reads stdout line by line, keeps only the `result` line for the existing verdict, and emits `handoff-progress` `{id, phase, done, total}`. The panel shows three steps (sent → thinking → writing), the amount actually written and the elapsed time. No percentage.
- Why: a run can take up to 5 minutes and one grey sentence did not tell whether it was stuck or how far it was.
- Exception to the idle rule: a 1-second `setInterval` (and a spinning icon) lives only while that panel is mounted and waiting.
- Not done: showing the written text, a cancel button, time estimates from earlier runs.
- Confirmed with Claude Code 2.1.356: stream shape and the 404 `result` line. No new dependency.

- 상태: 결정(구현함). 날짜: 2026-12-23. 관련: [0018](0018-claude-handoff.md), [0009](0009-ui-plain-language.md).

## 결정 (시안 B, 사용자 결정)

- **단계**: `sending`(실행 시작) → `thinking`(`message_start`) → `writing`(`StructuredOutput` 블록 시작). 뒤로 가지 않는다.
- **쓴 양**: 안내문 줄이기는 답의 `text` 값 글자 수(이스케이프 하나 = 한 글자, `removed`는 세지 않음) / 원본 글자 수. 규칙 옮기기는 답에 나온 규칙 `key` 수 / 맡긴 규칙 수. 모델이 다시 써도 줄지 않는다.
- **이벤트 빈도**: 단계가 바뀌면 바로, 쓴 양만 바뀌면 500ms에 최대 한 번. 안내문 내용·경로는 넣지 않는다. 500ms는 화면 갱신 상한일 뿐이라 tuning에 넣지 않았다.
- **판정은 그대로**(0018): `result` 줄의 필드가 `json` 출력과 같아 `classify`를 그대로 쓴다. 모르는 줄·깨진 줄은 진행 표시에서만 무시한다. stderr는 동시에 비운다.
- **지난 시간**: 화면의 1초 `setInterval`. 진행 칸이 unmount되면 지운다. Rust가 1초마다 이벤트를 보내는 방법은 창이 없어도 돌아 고르지 않았다.

## 남은 것

- `--include-partial-messages` 줄 모양은 문서가 아니라 실측(CLI 2.1.356)이다. 바뀌면 단계가 앞 단계에 머물 뿐 결과 판정에는 영향이 없다.
