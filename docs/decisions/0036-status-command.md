# 0036. 에이전트용 조회 명령 `kcal status`

## Summary (English)

- Decision: `kcal status` (JSON) and `kcal status --line` (one text line for a Claude Code statusLine) read the limits kcal last computed. Same executable, argument mode, handled before the Tauri builder so no second GUI or tray starts. Off by default; a Settings switch turns it on.
- How: when the app recomputes limits (the existing `usage::schedule` path, no new timer) and the switch is on, it writes `status.json` under `app_data_dir()` atomically (temp file, then rename). The command only reads that file; it never calls a limit API. If the app is not running it prints the last snapshot with its `measuredAt`, and windows whose reset time has passed since are shown as 0% `estimated`.
- Off: the command prints one guidance line and exits 2. Exit codes: 0 ok, 2 off, 3 no snapshot yet, 4 unreadable file, 64 bad argument.
- Windows: the release build is a GUI-subsystem exe with no console, so the command attaches to the parent console (`AttachConsole`) and, if stdout is not redirected, connects it to `CONOUT$`. Declared with a three-function `extern` block against kernel32, so no new dependency. Tested 2026-12-12 on a Windows 11 VM: PowerShell does not wait for a GUI-subsystem exe, so a bare `& kcal.exe status` loses output and exit code; piped (`| Write-Output`) or `Start-Process -Wait` it prints and returns 0/2/64 correctly. cmd does not wait either. Settings therefore shows `& "<exe>" status | Write-Output` on Windows.

- 상태: 채택
- 날짜: 2026-12-12
- 관련: [0003](0003-product-scope.md) "Glance" 행(statusLine 인자 모드는 그때 결정), [0005](0005-context-measurement.md) 실측/추정, [0007](0007-tuning.md) tuning

## 결정

| 결정                                                                                                                                                                                                                                                                | 이유                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 같은 실행 파일의 인자 모드. `main()` 첫머리에서 `status_cmd::run_from_args`가 인자를 보고, 처리하면 `exit`한다. Tauri builder·플러그인 등록보다 앞이다                                                                                                              | 두 번째 GUI 인스턴스·트레이가 뜨면 안 된다. single-instance 플러그인은 없다(`lib.rs` 확인)                                  |
| 값은 앱이 쓴 스냅샷 파일(`app_data_dir()/status.json`)에서만 읽는다. 쓰는 곳은 한도를 새로 받은 직후(`usage::schedule`의 `usage-updated` 옆) 한 곳이다                                                                                                              | 명령이 한도 API·토큰을 만지지 않는다. 새 타이머가 없다(성능 원칙). 앱이 꺼져 있어도 마지막 값이 나온다                      |
| 설정 `statusCommand`(기본 `false`, `settings.json`). 끄면 쓰지 않고 파일을 지운다. 파일 쓰기·삭제는 뮤텍스 하나로 직렬화한다                                                                                                                                        | 켜지 않은 사용자의 디스크에 아무것도 남기지 않는다. 끄는 순간 다른 스레드가 파일을 되살리지 않는다                          |
| 명령은 Tauri 없이 경로를 계산한다: macOS `~/Library/Application Support/<identifier>`, Windows `%APPDATA%\<identifier>`(설정·데이터 같은 폴더), 그 밖은 XDG. 테스트가 `tauri.conf.json`의 identifier와 맞는지 확인한다                                              | builder 앞에서는 `PathResolver`를 쓸 수 없다. identifier는 배포 후 변경 금지(0003)                                          |
| 출력 `{schema, generatedAt, agents:[{agent, windows:[{id, usedPercent, resetsAt, measuredAt, source}]}]}`. 필드 이름은 IPC `LimitWindow`와 같다. `source`: 한도 API·로그·CLI에서 읽은 값은 `measured`, 리셋이 지나 0으로 둔 값은 `estimated`(0005). 켜진 에이전트만 | 에이전트가 낡음(`measuredAt`)과 추정 여부를 직접 본다. `reason` 문구·토큰·경로·계정은 파일에도 출력에도 넣지 않는다(테스트) |
| `--line`: `claude 5h 42% 7d 12% \| codex 5h ~0% \| 3m ago`. `~`는 추정, 끝은 가장 오래된 측정의 나이                                                                                                                                                                | statusLine은 한 줄만 받는다. 형식은 언어에 따르지 않는다                                                                    |
| 설정 화면: 스위치 + 켜져 있으면 실행 파일 전체 경로가 든 명령과 "명령 복사"(기존 `CopyCommand`). PATH 설치는 하지 않는다                                                                                                                                            | 앱을 옮기면 경로가 바뀌므로 화면이 현재 경로를 보인다. PATH를 건드리는 것은 이번 범위 밖                                    |
| 새 의존성 없음, capability 변경 없음. Windows 콘솔 연결은 kernel32 `extern` 선언 3개                                                                                                                                                                                | `windows` 크레이트 기능 없이 되는 양이다. 앱 command는 capability가 필요 없다(0007)                                         |

## 한계

- 앱이 한 번도 한도를 못 받았으면 파일이 없다(종료 코드 3). 켤 때 지금 값으로 바로 한 번 쓴다.
- 스냅샷이 오래돼도 값은 그대로 나온다. 낡음 판단은 읽는 쪽이 `measuredAt`(`--line`은 끝의 나이)으로 한다.
- Windows: 파이프로 받는 경우는 2026-12-12 VM에서 확인했다. 대화형 콘솔에서 파이프 없이 부를 때 `AttachConsole`이 프롬프트 뒤에 글자를 찍는지, Git Bash가 기다리는지는 모름.
