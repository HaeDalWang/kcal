# 0032. 앱 안 업데이트(자동/수동)

## Summary (English)

- Decision: add `tauri-plugin-updater` and let the user choose in Settings: Manual shows "vX available · Install" and installs only on click; Automatic (default since 2026-12-23) downloads and installs a new version and applies it after a restart ("Restart now" is the user's choice).
- Why: v0.1.5 users never saw v0.1.6 because the only update path was re-running the install command.
- How: Rust checks once at launch and then every `updateCheckHours` (default 24) and emits an `update-status` event; the frontend only calls four Rust commands. The plugin's own commands are not in any capability. The release workflow signs updater artifacts with a minisign key (GitHub secrets) and uploads `latest.json` to the draft release.
- Risks: losing the private key means installed copies can never update again. Whether the updater can replace an ad-hoc signed, unnotarized `.app` on a clean Mac is not verified yet; the default was Manual for that reason until the user chose Automatic on 2026-12-23. Any `tauri build` now needs the key (or `createUpdaterArtifacts=false`).
- Exception: the update check is a Rust-side timer under the AGENTS.md "no polling" rule, like the limit timer (0003).

- 상태: 결정(구현함). 실제 교체 시험(v0.1.6 → 시험 버전)과 릴리스 게시는 사람이 한다.
- 날짜: 2026-12-02
- 앞선 결정: [0020](0020-unsigned-macos-release.md) 서명 없는 macOS 릴리스, [0029](0029-windows-release.md) Windows 릴리스, [0007](0007-tuning.md) tuning, [0024](0024-login-autostart.md) 플러그인 추가 선례

## 2026-12-23 변경: 기본값 자동 (사용자 결정)

- 새로 설치하거나 `updateMode`가 저장되지 않은 파일이면 자동이다. 이미 저장된 `manual`은 직접 고른 값인지 옛 기본값인지 구분할 수 없어 바꾸지 않는다.
- 값이 틀리거나 설정 파일을 못 읽으면 수동이다(고른 값을 모르니 멋대로 설치하지 않는다).
- 근거: 이 Mac에서 v0.1.8 → v0.1.9 앱 안 설치 성공(2026-12-12). 처음 설치한 다른 Mac에서 미서명 교체가 되는지는 여전히 모름. 자동 설치가 실패하면 앱은 그대로이고 상태가 `available`로 남아 "설치"가 보인다.
- 아래 표의 "기본 `manual`"과 "기본값" 줄은 2026-12-02 당시 결정이다.

## 문제

0020은 자동 업데이트를 "없다, 같은 설치 명령을 다시 실행하면 바뀐다"로 남겼다. 동료 피드백(2026-12-01): v0.1.5 사용자가 v0.1.6의 새 기능(메뉴바 % 표기)을 못 봤고, 업데이트하려면 설치 명령을 다시 돌려야 한다는 것도 몰랐다.

## 사용자 결정 (2026-12-01)

설정에서 업데이트를 "자동 / 수동"으로 고른다. 자동 = 새 버전을 찾으면 받아 설치하고 다음 실행 때 적용(재시작 안내). 수동 = "새 버전 vX 있음" 표시 + 사용자가 눌러 설치. Apple Developer 서명, 델타 업데이트, 베타 채널은 하지 않는다.

## 결정

| 항목               | 결정                                                                                                                                                                                                                                                                                         | 이유                                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 의존성             | `tauri-plugin-updater` 2.14.1 하나. `tauri-plugin-process`는 넣지 않는다                                                                                                                                                                                                                     | 재시작은 `AppHandle::restart()`로 된다. 의존성 추가는 Cargo.lock이 +456줄(zip·tar·flate2·minisign-verify 등 전이 crate)이다                                                                     |
| 호출 경계          | 프론트엔드는 `src/lib/ipc-update.ts` 래퍼로 Rust command 4개(`get_update_status`·`check_update`·`install_update`·`restart_for_update`)와 `update-status` event만 쓴다. 플러그인 JS 패키지는 없고 `updater:default` capability도 열지 않는다                                                  | `capabilities/default.json`은 `core:default`만 유지(AGENTS.md 보안 원칙). 플러그인 command는 프론트에서 호출할 수 없다. 상태 전이(`after_check`)를 Rust 순수 함수로 두어 단위 테스트한다        |
| 설정               | `settings.json`에 `updateMode: "auto" \| "manual"`(기본 `manual`, 틀린 값은 `manual`). tuning에 `updateCheckHours`(기본 24, 1~720)와 `updateDownloadTimeoutSecs`(기본 600, 30~3600)                                                                                                          | 주기·타임아웃은 하드코딩하지 않는다(AGENTS.md). 조회는 기존 `httpTimeoutSecs`를, 내려받기는 따로 둔 값을 쓴다: reqwest의 `timeout`은 본문까지 포함한 전체 시간이라 15초로는 수십 MB를 못 받는다 |
| 조회               | 시작 때 1회, 그 뒤 `updateCheckHours`마다 Rust 타이머. 조회가 끝날 때마다 현재 주기를 다시 읽는다. 자동 조회 실패는 `eprintln!`만 하고 화면에는 마지막 성공 시각만 남는다. "지금 확인" 실패는 설정 칸에 회색 안내 한 줄(2026-12-08 사용자 결정, `latest.json` 404에서 안내가 없던 것을 고침) | 사용자 요청. 조용한 실패가 지나치게 조용한지는 첫 실사용에서 본다                                                                                                                               |
| 설치               | 자동: 찾으면 바로 받아 서명을 확인하고 macOS는 번들을 바꾼다(실행 중인 앱은 그대로, 다음 실행에 적용) → 상태 `ready` → "지금 재시작". 수동: "설치"를 누르면 같은 동작. Windows 설치기는 앱을 끝내므로(`Update::install` 문서) 자동일 때는 받기만 하고 "지금 재시작"에서 설치한다             | 사용자가 재시작 시점을 고른다. 설치 실패는 사용자가 누른 일이라 화면에 오류를 보인다                                                                                                            |
| 기본값             | **수동**                                                                                                                                                                                                                                                                                     | 미서명 macOS(0020)에서 updater 교체가 실제로 되는지 아직 모른다. 확인 전에는 사용자가 누를 때만 바꾼다. 확인 뒤 자동으로 바꿀지 다시 본다                                                       |
| 화면               | 설정: 업데이트 방식 선택, 현재 버전 + "지금 확인", 새 버전이 있으면 상태 줄 + "설치"/"지금 재시작". 팝오버: 새 버전이 있을 때만 메뉴에 한 줄("vX 있음 · 설치", 받는 중에는 눌리지 않음, 설치 뒤 "vX 설치함 · 지금 재시작")                                                                   | `docs/design.md` "트레이는 결론만". 평소에는 줄이 없다                                                                                                                                          |
| 설정 파일·endpoint | `tauri.conf.json`: `plugins.updater.endpoints = ["https://github.com/HaeDalWang/kcal/releases/latest/download/latest.json"]`, `pubkey`(공개키, 저장소에 둔다). `bundle.createUpdaterArtifacts: true`는 릴리스 전용 `tauri.release.conf.json`에만 둔다                                        | 단위 테스트가 이 값을 플러그인 `Config`로 읽어 본다                                                                                                                                             |

### 릴리스 workflow

- 두 빌드 step에만 `TAURI_SIGNING_PRIVATE_KEY`·`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`(GitHub secret, 사람이 넣는다)를 env로 준다. macOS job은 빌드 전에 secret이 비었으면 바로 실패한다(macOS 분이 10배라 빌드가 끝난 뒤 실패하는 것을 막는다).
- macOS: `kcal.app.tar.gz`와 `.sig`를 `kcal-macos-universal.app.tar.gz(.sig)`로 올린다. 기존 `kcal-macos-universal.tar.gz`(install.sh용)와 이름이 다르고 기존 산출물 이름과 install.sh는 그대로다. Windows: NSIS `.exe`의 `.sig`를 `kcal-windows-x64-setup.exe.sig`로 함께 올린다.
- 마지막 `manifest` job(ubuntu)이 초안에서 `.sig`를 받아 `latest.json`(`version`·`notes`·`pub_date`·`platforms`: `darwin-aarch64`·`darwin-x86_64` → 같은 universal tar, `windows-x86_64` → setup exe, 각 `signature`는 .sig 파일 내용)을 만들어 초안에 올린다. 노트는 `docs/release-notes/<tag>.md`가 있으면 그것. 초안을 게시해야 `releases/latest/download/latest.json`이 이 파일을 가리킨다.
- action은 기존 SHA 고정 것만 쓴다(새 action 없음). 이 workflow는 GitHub에서 아직 돌려 보지 않았다.

## 키 관리

- 공개키는 `tauri.conf.json`에 있고 이미 설치된 앱 안에 박힌다. 개인키와 비밀번호는 저장소·로그·문서에 넣지 않는다. 사람이 repository secret 두 개로 넣는다.
- **개인키를 잃으면 이미 설치된 앱은 다시는 업데이트를 받을 수 없다.** 새 키로 서명한 버전은 옛 공개키로 검증이 안 되므로, 그때는 사용자가 설치 명령(또는 설치 파일)을 한 번 다시 돌려야 한다. 키를 저장소 밖 두 곳에 백업한다.
- 개인키가 새면 릴리스 자산을 바꿀 수 있는 사람이 악성 업데이트를 올릴 수 있다. 이 경우 새 키 쌍을 만들고, 옛 키로 서명한 마지막 버전에 새 공개키를 넣어 내보낸 뒤 옛 키를 폐기한다(그 한 번은 사용자가 업데이트를 받아야 이어진다).
- 서명은 내려받은 산출물에만 걸린다. `latest.json`은 서명되지 않는다. `require_signed_version`(플러그인 2.14)은 켜지 않았다: 어느 Tauri CLI 버전부터 서명에 버전을 기록하는지 확인하지 못했다(모름). 켜기 전에 이 저장소의 CLI 2.12가 기록하는지 확인한다. 안 켠 동안은 릴리스 자산을 쓸 수 있는 사람이 옛 서명 산출물로 되돌릴 수 있다.

## 미서명 macOS 위험과 확인 방법

- 확인됨(이 Mac): 키 없이 `tauri build --debug --bundles app`은 `.app`과 updater용 `kcal.app.tar.gz`까지 만들고 서명 단계에서 실패한다(exit 1). `.app.tar.gz`는 ad-hoc 서명 뒤에 묶인다.
- 모름: 서명이 ad-hoc(`-`)이고 공증이 없는 앱을 플러그인이 `/Applications/kcal.app`에 덮어쓴 뒤 새 앱이 확인 창 없이 열리는지. 플러그인은 `reqwest`로 받으므로 quarantine이 붙지 않는다고 본다(추정, 0020과 같은 이유). 설치 폴더에 쓸 수 없을 때(예: 다른 사용자 소유) 동작도 확인하지 않았다.
- 확인 방법(사람이 한다): 깨끗한 Mac에 v0.1.6이 아닌 이 변경이 든 버전(A)을 설치 → 더 높은 시험 버전(B)을 올린 초안을 게시 → A에서 "지금 확인" → "설치" → "지금 재시작" 뒤 `codesign -dv /Applications/kcal.app`이 `Signature=adhoc`이고 `xattr -l`에 `com.apple.quarantine`이 없으며 열리는지 본다. 되면 기본값을 자동으로 바꿀지 다시 본다.
- 이미 나간 v0.1.6 이하에는 업데이터가 없다. 그 사용자는 설치 명령을 한 번 더 돌려야 한다.

## 성능 원칙의 예외

`AGENTS.md` "유휴 상태에서 CPU를 쓰지 않는다"의 예외로 **업데이트 조회**를 더한다: Rust 쪽 타이머만(`updater::start`), 시작 때 1회 + `updateCheckHours`(기본 24시간)마다 HTTPS 요청 하나. 프론트엔드 polling은 없고 화면은 `update-status` event와 열 때 한 번 읽기로 갱신한다. 타이머는 `tokio::time::sleep` 하나라 대기 중 CPU를 쓰지 않는다. 조회 중에는 `busy` 잠금으로 겹침을 막는다.

## 개발 빌드

`createUpdaterArtifacts`가 켜져 있으면 `tauri build`는 키가 없을 때 실패한다(확인됨). 그래서 이 값은 릴리스 workflow가 `--config src-tauri/tauri.release.conf.json`으로만 켠다(2026-12-02, 조율자 결정: 기여자·로컬 `pnpm tauri:build`가 키 없이 돌아야 한다). `pnpm tauri:dev`는 번들을 만들지 않아 영향이 없다. dev 빌드(`debug_assertions`)는 자동 모드여도 받지 않고 알림만 한다(교체할 .app 번들이 없다).

## 남은 것

- (2026-12-08 `docs/privacy.md` 업데이트 조회 줄·`docs/design.md` 업데이트 칸 줄 추가함.)
- 실제 교체 시험(위)과 첫 릴리스 workflow 실행. Windows에서 자동(받기만) → "지금 재시작" 경로와 수동 설치 경로.
