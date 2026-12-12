# 0035. `CLAUDE_CONFIG_DIR`·`CODEX_HOME` 재지정 읽기

## Summary (English)

- Decision: kcal reads the folder named by `CLAUDE_CONFIG_DIR` / `CODEX_HOME` instead of `~/.claude` / `~/.codex`, for limits, history, startup context, checks and coaching. Without them nothing changes.
- Source of the folder, in order: Settings > Agent folders field, then the app process environment variable, then the default. A field or variable that points to a missing folder is ignored (falls through).
- Why a field: on macOS an app opened from Finder or a login item does not inherit shell rc variables, so the environment variable alone helps few users. Windows GUI apps do see user environment variables.
- Not done: reading the variable through a login shell (`$SHELL -lic`).
- Unknown: the exact macOS Keychain service name Claude Code uses when `CLAUDE_CONFIG_DIR` is set. kcal does not guess it: with an override on macOS it reads `<dir>/.credentials.json` only and never the default Keychain entry (that entry is another account).

- 상태: 채택
- 날짜: 2026-12-12
- 바꾸는 결정: [0005](0005-context-measurement.md) "옮기지 않은 것"의 재지정 항목, 같은 문서의 `context/paths.rs` 규칙

## 공식 문서로 확인한 것 (2026-12-12, code.claude.com·openai/codex 소스, Context7)

| 변수                | 확인됨                                                                                                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLAUDE_CONFIG_DIR` | `~/.claude`를 대신한다: 설정·세션 기록·플러그인(env-vars, claude-directory). `.claude.json`은 홈 루트가 아니라 **그 폴더 안**에서 읽는다(mcp-quickstart). `.credentials.json`도 그 폴더 안, macOS Keychain 항목은 폴더마다 따로다(authentication) |
| `CODEX_HOME`        | 기본 `~/.codex`를 대신한다. `config.toml`·`auth.json`·skills·plugins·세션이 모두 그 안이다. 값은 존재하는 폴더여야 하고 아니면 Codex가 오류를 낸다(`find_codex_home` 소스)                                                                        |
| 모름                | Keychain 서비스 이름 규칙(문서에 없음). `CLAUDE_CONFIG_DIR`가 있을 때 홈 루트 `~/.claude.json`을 보조로 읽는지. 설정 파일 `env`로 준 `CLAUDE_CONFIG_DIR`는 kcal이 읽지 않는다(문서: 사용자 설정 `env`에도 쓸 수 있음)                             |

## 결정

| 결정                                                                                                                                                                                                                    | 이유                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 경로 해석은 `context/paths.rs` 한 곳. `claude_root`·`claude_state_file`·`codex_root`가 재지정을 보고, `usage/paths.rs`의 credentials·auth·sessions도 이 함수를 거친다. 새로 `.claude`·`.codex`를 홈에서 조립하지 않는다 | 호출처 40곳 넘게 `home`을 받아 쓴다. 시그니처를 바꾸지 않으려고 모듈 전역(`RwLock<Overrides>`)에 둔다. 비어 있으면(테스트 포함) 기본 위치라서 기존 테스트가 그대로다                                                                                                                            |
| 폴더 출처: 설정 칸 > 앱 프로세스 env > 기본. `apply_config_dirs`가 앱 시작(설치 감지 전)과 저장 때 전역을 맞춘다                                                                                                        | 사용자가 칸에 적은 값은 명시적이라 env보다 앞이다                                                                                                                                                                                                                                               |
| 해결 후보 비교 (a) 로그인 셸 `$SHELL -lic 'printenv …'` (b) 설정 칸 (c) 둘 다 → **(b) + 프로세스 env**                                                                                                                  | (a): 시작 때 사용자 rc를 실행한다(느린 rc 수백 ms~수 초, `-i`가 프롬프트·tty를 기다릴 수 있음, rc 안의 임의 명령 실행 = 보안 면). (b): 비용 없음, 화면에서 보이고 고칠 수 있다. 프로세스 env는 터미널 실행·Windows·dev 앱에서 공짜로 맞는다. 틀리면 비용: macOS 사용자가 칸에 한 번 적어야 한다 |
| 칸 검증은 Rust(`normalize_dir`): `~/` 풀이, 절대 경로, `..` 없음, 존재하는 폴더. **홈 밖은 허용**                                                                                                                       | Claude Code·Codex 본체가 외부 디스크 등 어디든 허용하고 kcal은 읽기만 한다. 저장 때 틀리면 `invalid_input`(저장 안 함). 저장 뒤 폴더가 지워지면 읽을 때 그 값을 건너뛰고 env, 기본 순으로 내려간다                                                                                              |
| 새 IPC `set_config_dirs(claude, codex) -> Settings`(빈 문자열 = 해제). `Settings`에 `claudeConfigDir`·`codexHome` 문자열 추가                                                                                           | `set_settings` 인자를 늘리면 호출·테스트 20곳이 바뀐다. 저장하면 조회 타이머를 깨우고 컨텍스트를 다시 잰다                                                                                                                                                                                      |
| macOS에서 Claude 폴더를 재지정했으면 기본 Keychain 항목(`Claude Code-credentials`)을 읽지 않고 `<폴더>/.credentials.json`만 본다. 없으면 로그인 안내                                                                    | 폴더마다 Keychain 항목이 다르다고 문서가 말하므로 기본 항목은 다른 계정의 토큰이다. 틀린 계정의 한도를 보이는 것보다 "없음"이 낫다. 항목 이름은 모름이라 추측해 읽지 않는다. 틀리면 비용: 그 폴더에 파일이 없는 macOS 사용자는 한도가 비어 보인다(시작 컨텍스트·점검은 그대로)                  |
| 안 바꾼 것: statusLine 기록기 경로(`~/.local/share/agent-usage-audit`), Kiro, `~/.local/bin/claude` CLI 후보, 작업 폴더의 `.claude/`                                                                                    | 다른 도구가 정하는 위치이거나 재지정 변수가 없다                                                                                                                                                                                                                                                |
| 프론트엔드: 기존 설정 화면 안에 "에이전트 폴더" 칸 두 개만 더했다(새 화면 아님). 칸을 떠나거나 Enter에서 저장                                                                                                           | 설정 화면 레이아웃은 그대로                                                                                                                                                                                                                                                                     |

## 검증

- 단위: `context::paths::tests`(env만 / 설정이 env보다 앞 / 틀린 값은 내려감 / `~` / 없음 = 기본 위치), `settings::tests::config_dirs_*`(검증·저장·다른 저장에 안 지워짐), `settings-view.test.tsx`.
- 실제: `~/.claude/projects` 일부를 임시 폴더에 복사하고 `CLAUDE_CONFIG_DIR`를 그쪽으로 둔 채 ignored 테스트 `reads_real_files_through_overrides`로 Claude 기록 읽기 확인. Codex는 이 Mac에 `~/.codex`가 없어 fixture 폴더(`sessions/rollout-*.jsonl`)로만 확인했다.
- 확인 못 한 것: 실제 macOS Finder 실행 + 칸 입력의 종단 동작, Windows.
