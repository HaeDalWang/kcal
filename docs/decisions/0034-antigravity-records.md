# 0034. Antigravity 2차: 요청 수 기록과 시작 컨텍스트

- 상태: 채택(2026-12-12 사용자 요청: Antigravity 탭에도 일별 링·시간대 그래프·세션 목록·점검)
- 날짜: 2026-12-12
- 앞선 결정: [0033](0033-antigravity-agent.md)(한도만), [0027](0027-agent-descriptor-and-picker.md), [0007](0007-tuning-settings.md), `docs/design.md`
- 범위: 요청 수 기록(일별 링·시간대 그래프·최근 5시간 요청)과 시작 컨텍스트(규칙·skill·MCP). 토큰·1%당 토큰·점검 카드는 하지 않는다.

## 결정

### 수집: `conversation_summaries.db`를 읽기 전용으로

- `~/.gemini/antigravity-cli/conversation_summaries.db`(SQLite, WAL)의 `conversation_summaries`에서 `step_count`·`last_modified_time`만 읽는다(열 이름은 이 Mac에서 `PRAGMA table_info`로 확인됨, 27개 대화·2026-12-12 하루). 제목·미리보기·작업 폴더·`raw_summary`는 읽지 않는다.
- 새 크레이트 `rusqlite`(`bundled`, 기본 기능 끔). 이유: SQLite 파일을 읽을 수 있는 의존성이 이미 없었고(Cargo.lock 확인됨), 시스템 `sqlite3` 실행 파일은 Windows에 없어 쓸 수 없다. 순수 Rust 구현은 WAL 읽기가 불완전해 고르지 않았다(추정). 비용은 번들 C SQLite 컴파일 시간과 바이너리 증가(크기는 재지 않았다, 모름).
- `SQLITE_OPEN_READ_ONLY`로 열고 `busy_timeout` 2초. 시각은 SQL `strftime('%s', …)`로 바꿔 `+00:00` 꼬리·소수초를 처리하고, 읽을 수 없는 시각은 건너뛴다. 기록 파일이 없거나 못 열면 지표 항목이 없다(`None`).
- 이 샌드박스 셸에서는 `sqlite3 -readonly`가 `unable to open database file`로 실패했고(WAL의 `-shm` 생성이 막힌 것으로 추정), 앱·cargo 테스트에서는 같은 파일이 열렸다(확인됨).

### 요청의 정의와 한계

- 요청 = `step_count`(단계, 도구 호출 포함). Claude·Codex의 "요청"(모델 호출)과 같은 양이 아니다: 대화 하나에 단계가 2개(사용자 입력 + 답)인 경우가 이 Mac 기록 대부분이었다. 화면 단위는 "요청"이고 링 단위 툴팁에 "(단계)"를 붙인다.
- 한계(ponytail): 대화의 단계 전부를 마지막으로 바뀐 시각의 시간 버킷에 넣는다. 며칠에 걸친 긴 대화는 마지막 날에 몰린다. 단계별 시각은 `conversations/<id>.db`의 protobuf에 있어 읽지 않는다(해독 금지, 0033). 올리는 길: 스키마가 공개되면 단계별 시각으로 나눈다. 하위·부모 대화(`parent_conversation_id`)가 단계를 이중으로 세는지는 모른다(모름): 전부 센다.
- 토큰·1%당 토큰·환율은 만들지 않는다. 막대(`bars`)는 5시간 한도 구간이 없어 비운다.

### 링: 하루 몫 = tuning `antigravityDailyRequests`

- 링은 그날 요청 수 ÷ 하루 몫. 기본 100(이 Mac 하루 56단계를 기준으로 어림한 값이라 근거가 약하다, 추정). 1~100000, Rust 범위 검증, TS·설정 화면에 같은 이름(0007). 틀리면 설정에서 바꾼다.
- 한도 %로 링을 채우지 않는다: 한도 % 증가분은 앱이 켜져 있는 동안의 표본에 의존한다(0015).

### 기능 플래그: `records`는 그대로, 곁가지 3개를 더한다

`records`를 쪼개지 않고 Antigravity에 켠다. 그러면 `records`로 묶여 있던 화면 중 Antigravity가 못 하는 것이 걸린다. 가장 작은 길로 이렇게 갈랐다.

- `tokenRate`: `RateLine`(1%당 토큰)만 이것을 본다. Claude·Codex·Kiro가 갖는다. (이 부분은 사실상 `records`에서 떼어낸 것이다: 토큰을 못 읽는 에이전트가 처음 생겨서다.)
- `HealthCompare`(점검 전후 비교)는 새 플래그 없이 기존 `checks`를 본다.
- `requestRing`: 일별 링 단위가 요청 수(`AgentDay.unit`이 `"requests"`).
- `optionalRecords`: 기록 파일이 없을 수 있다. 지표에 항목이 없으면 `DailyActivity`가 빈 링 카드를 그리지 않고, `EmptyGuide`는 한도만 읽었어도 "값 있음"으로 센다(0033 동작 유지). 빈 HOME은 지금처럼 한도만 보인다.
- 대안으로 `records`를 둘로 쪼개는 길도 있었으나 호출 지점이 5곳이라 같은 크기였고, 지시(쪼개지 않기)를 따랐다.

### 시작 컨텍스트: 확인된 위치만

agy 바이너리 안 문서·changelog(`strings`, 2026-12-12)에서 확인한 것만 센다.

| 항목           | 위치                                                                                                                | 상태                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 전역 규칙      | `~/.gemini/GEMINI.md`, `~/.gemini/AGENTS.md`, 같은 이름의 `~/.gemini/config/` 쪽(같은 파일을 가리키는 링크는 한 번) | 확인됨(changelog)                                             |
| 작업 폴더 규칙 | `GEMINI.md`, `AGENTS.md`                                                                                            | 확인됨(문서 "Discovery Locations")                            |
| skill          | 전역 `~/.gemini/config/skills/<name>/SKILL.md`, 작업 폴더 `.agents/skills/`                                         | 확인됨(문서)                                                  |
| MCP            | `~/.gemini/config/mcp_config.json`의 `mcpServers`(`disabled: true`는 뺌)                                            | 확인됨(로더 오류 문구 `reads servers only from "mcpServers"`) |

- 모름(넣지 않음): MCP 도구를 시작에 싣는지 미루는지(시작에 든다고 센다, 크기도 모른다), hook(`hooks.json`)·플러그인·워크플로의 컨텍스트 몫, `.agents/rules/*.md`의 `trigger` 구분, 규칙 20,000토큰 예산 초과 시 경로로 바뀌는 동작.
- 이 Mac에는 위 규칙·skill 파일이 없고 `mcp_config.json`이 비어 있어 시작 컨텍스트 목록은 비어 보인다(확인됨).

### 점검(checks): 이번에는 하지 않는다

- `checks` 기능은 켜지 않는다. 점검 카드·스위치·처방은 에이전트마다 쓰기 경로(되돌리기 백업 포함)와 근거 로그가 달라 `coach/`(약 1.8만 줄)에 Antigravity 전용 읽기·쓰기를 따로 만들어야 하고, 위 표의 "모름"이 그대로 오판 위험이다. 다음 작업에서 `~/.gemini/config/mcp_config.json` 켬/끔 스위치부터 붙인다(`docs/backlog.md`는 조율자가 갱신).

### 세션 목록

- Claude·Codex·Kiro에도 대시보드 "세션 목록"이 없다(Claude 실행 중 프로세스 목록은 트레이 전용). 같은 수준으로 맞춰 대화 목록 UI는 만들지 않았다. 대화 수·시간대 요청은 위 그래프로 보인다. 제목·작업 폴더는 사적 내용이라 읽지 않는다.

## 위험

- `conversation_summaries.db`는 비공식 파일이다. 열 이름이 바뀌면 쿼리 준비가 실패하고 stderr에 남기며 기록 카드만 사라진다(한도는 계속). 되돌리기: `metrics/mod.rs`의 Antigravity 줄을 `None`으로.
- 읽기 전용이어도 WAL DB를 열면 SQLite가 `-shm` 파일을 만들 수 있다.
