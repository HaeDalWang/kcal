# 0033. 4번째 에이전트 Antigravity (한도만)

- 상태: 채택(2026-12-12 사용자 결정: Gemini 위주, 이름 "Antigravity" + 파랑)
- 날짜: 2026-12-12
- 앞선 결정: [0027](0027-agent-descriptor-and-picker.md) ④(Antigravity 보류를 푼다), [0025](0025-agent-brand-marks.md) 마크, [0007](0007-tuning-settings.md) tuning, [0011](0011-visual-design.md) 크기·색, `docs/design.md`
- 범위: 남은 한도(5시간·주간)만. 세션·토큰·시작 컨텍스트·점검은 2차(`docs/backlog.md`).

## 결정

### 수집: `agy usage --json`

- Antigravity CLI(`agy`)의 공식 명령을 Kiro와 같은 `run()`(`usage/sources.rs`)으로 실행하고 stdout JSON을 읽는다. 이 Mac에서 약 3.5초, 토큰 0·턴 0이라 한도를 쓰지 않는다(확인됨, 2026-12-12).
- 토큰 파일·내부 API를 직접 부르지 않는다. kcal이 비밀값을 만지지 않고 네트워크 호출도 하지 않는다(`agy`가 하는 일은 `agy`의 몫). 보안 경계·capability는 그대로다.
- 출력 형식은 비공식이다. `status`가 `SUCCESS`가 아니거나 JSON이 아니면 "예상과 다른 응답"으로 실패하고 다른 에이전트·앱은 계속 돈다.
- 경로: macOS·Linux `~/.local/bin/agy`(확인됨) → `PATH`. **Windows 설치 위치는 모른다**(모름): `PATH`의 `agy.exe`와 `%LOCALAPPDATA%\Programs\agy\agy.exe` 추측뿐이다. Windows 실측 뒤 고친다(backlog).
- 설치 판정(`is_installed`)은 실행 파일이 있을 때만 참이다. `~/.gemini/antigravity-cli` 폴더는 IDE·옛 설치에도 생길 수 있어 보지 않는다. 그래서 첫 실행·새 설치 때 Kiro와 같은 규칙으로 설치된 경우만 켜지고, 설치 안 한 사용자는 기본 꺼짐이다.
- "로그인 안 됨" 때의 실제 출력은 확인하지 못했다(모름). 문구를 짐작해 가르지 않고 일반 실패 안내에 "agy를 실행해 로그인했는지 확인"을 함께 둔다.
- tuning(0007): `antigravityIntervalSecs`(기본 10분, 1분~1일, Kiro와 같다)와 `antigravityTimeoutSecs`(기본 15초 = 실측 3.5초의 4배, 1초~5분). Rust 범위 검증, TS·설정 화면에 같은 이름.

### 버킷 매핑 (`usage/parse.rs`: `antigravity_usage`)

그룹 이름 문구가 아니라 버킷 `id`로 읽는다. 모르는 id는 건너뛴다.

| `id`                          | 들어가는 곳                                                               | 창 id     |
| ----------------------------- | ------------------------------------------------------------------------- | --------- |
| `gemini-5h` / `gemini-weekly` | 기본 `windows`(트레이 막대·낮음 알림이 읽는다)                            | `5h`/`7d` |
| `3p-5h` / `3p-weekly`         | `modelWindows`, `group` = "Claude·GPT"(0027 ③). 알림·막대에 섞이지 않는다 | `5h`/`7d` |

- 사용 % = `(1 - remaining_fraction) × 100`. `reset_time`이 없으면 초기화 시각 없음(`resetsAt` 생략), 읽을 수 없는 문자열이면 실패.
- 기본 창(`gemini-*`)이 하나도 없으면 실패다(Claude·GPT만 있으면 보여 줄 기본 값이 없다).
- 이유: 사용자가 Gemini를 위주로 쓴다(2026-12-12 결정). Claude·GPT는 작은 모델 줄로만 둔다.

### 색·마크

- 새 토큰 `--agent-antigravity`: 라이트 `oklch(0.58 0.17 255)`, 다크 `oklch(0.72 0.14 255)`(Google 파랑 계열). 기존 토큰(claude 0.62/0.14·codex 0.59/0.15·kiro 0.57/0.20)과 명도·채도를 맞췄다. `--color-agent-antigravity`도 같이 둔다. 트레이 막대 sRGB `[101, 167, 250]`은 다크 값을 옮긴 것이다(`tray/icon.rs`).
- 마크: CodexBar(github.com/steipete/CodexBar, MIT) `Sources/CodexBar/Resources/ProviderIcon-antigravity.svg`의 경로를 그대로 쓴다(0025 방식, 2026-12-12 `gh api`로 받음, 라이선스 MIT는 저장소 license API로 확인). 마크는 Google의 상표다. 값이 어느 서비스 것인지 알리는 데만 쓰고, 빼 달라면 `src/lib/agents.ts`의 한 줄만 고친다.
- 탭 줄(폭 310): "Antigravity"가 4탭에서 넘치지 않는다(2026-12-12 `?s=extras` 라이트·다크 확인). 크기는 0011 그대로다.

### 화면: 기록 없는 에이전트

- 설명표에 기능 `records`(사용 기록: 요청 수·막대·시작 컨텍스트·1%당 토큰·점검 비교)를 더했고 Claude·Codex·Kiro만 가진다. Antigravity는 `features`가 `records` 없이 비어 있다.
- 기록이 없는 에이전트의 빈 카드("기록 없음" 링·처방 효과·시작 컨텍스트)를 그리지 않는다: `DailyActivity`·`HealthCompare`·대시보드 `RateLine`·`ContextList`가 `records`를 본다. Rust는 `metrics`·`context`에서 이 에이전트를 빼고 `health::compute`도 부르지 않는다. 프론트는 `snapshot.agents.find(...)`라 없는 항목에 안전하다.
- IPC 모양은 그대로다(새 필드 없음). fixture(`usage-snapshot.json`·`settings.json`)와 `agy-usage.json`(실제 출력 표본)을 갱신했고, 컨텍스트·지표·점검 fixture는 `RECORDED_AGENT`(Antigravity 제외)로 짝을 본다.

## 하지 않는 것 (2차)

- 세션 목록(`conversation_summaries.db`), 토큰(protobuf 해독), IDE 전용 경로(`state.vscdb`), 점검·시작 컨텍스트. `docs/backlog.md`에 남은 일을 적었다.
- IDE와 한도 공유는 추정이다(IDE 사용 전후 `agy usage` 비교로 확정).

## 위험

- 비공식 출력: `agy` 업데이트가 형식을 바꾸면 "예상과 다른 응답"이 뜬다. 되돌리기: `Agent::Antigravity`를 `Agent::ALL`에서 빼면 조회가 멈춘다.
- 설치 판정이 실행 파일만 보므로 `agy`가 `PATH`·`~/.local/bin` 밖(예: Windows)에 있으면 기본 꺼짐이다. 설정에서 켜면 "설치돼 있지 않아요" 안내가 뜬다.
