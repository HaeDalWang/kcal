# kcal 설치, 업데이트, 삭제

[README](../README.ko.md) · [English](install.md)

## 요구 사항

- macOS. 범용 바이너리(arm64와 x86_64)로 빌드합니다. 앱이 선언한 최소 버전은 macOS 10.13(Tauri 기본값)입니다.
- [Claude Code](https://code.claude.com)를 Claude Pro 또는 Max 계정으로 로그인해야 합니다(한도는 구독 요금제에만 있습니다). API 키, Bedrock, Vertex를 쓰면 시작 컨텍스트는 보이지만 한도는 보이지 않습니다.
- Codex CLI, Kiro CLI, Antigravity CLI(`agy`, 로그인 필요)는 선택입니다. kcal은 설정에서 켠 에이전트만 보여 주고, 처음 실행할 때 찾은 에이전트를 켭니다.
- `CLAUDE_CONFIG_DIR`나 `CODEX_HOME`을 따로 지정했다면 환경 변수 또는 설정의 에이전트 폴더에서 읽습니다. macOS에서는 설정에서 지정하세요. Finder로 연 앱은 셸 변수를 받지 못합니다.
- Windows x64: 서명 없는 NSIS 설치 파일입니다. 설치 방법과 한계는 [Windows](#windows-x64)를 보세요.

## macOS

macOS에서는 한 줄입니다.

```sh
curl -fsSL https://raw.githubusercontent.com/HaeDalWang/kcal/main/install.sh | sh
```

스크립트는 최신 릴리스를 받아 SHA-256을 확인하고, `kcal.app`을 `/Applications`에 설치한 뒤 실행합니다. 쓸 수 없으면 `~/Applications`에 설치합니다(sudo 없음). 다시 실행하면 업데이트됩니다. 짧으니 먼저 [`install.sh`](../install.sh)를 읽어 봐도 됩니다.

**설치하면 보이는 것.** kcal은 Dock 아이콘도 창도 없습니다. 처음 실행하면 메뉴 막대 아이콘 아래에 팝오버가 한 번 열리고, 그다음부터는 아이콘을 누르세요. 아이콘이 보이지 않으면 메뉴 막대가 가득 찼거나 노치에 가려진 것일 수 있으니 다른 메뉴 막대 앱을 종료해 보세요. kcal은 찾은 에이전트(Claude Code, Codex, Kiro, Antigravity)를 켜고, 하나도 없으면 Claude만 켭니다. 변경을 확인하기 전에는 읽기만 합니다.

## 업데이트

설정의 _업데이트 방식_은 기본이 _자동_입니다. 새 버전을 kcal이 알아서 받아 설치하고, 다시 시작하면 적용합니다(팝오버나 설정의 "지금 재시작"). _수동_으로 바꾸면 팝오버 메뉴에 "vX 있음 · 설치"만 나오고, 누르기 전에는 아무것도 설치하지 않습니다. 이전 버전에서 저장한 방식은 그대로 둡니다. kcal은 시작할 때와 그 뒤 24시간마다(설정 → 조절 값 → "새 버전 확인 주기") GitHub에 최신 릴리스의 `latest.json`을 묻고, **지금 확인**을 누르면 바로 확인합니다. 받은 파일은 서명이 앱에 내장된 키와 맞을 때만 설치합니다. 업데이트 기능이 생기기 전 릴리스에는 업데이트 기능이 없으니 위의 한 줄로 한 번 다시 설치하세요. 서명 없는 macOS 앱을 새 Mac에서 업데이트 기능이 교체할 수 있는지는 아직 확인하지 못했습니다. 업데이트가 실패하면 설치된 버전이 그대로 남으니 위의 한 줄을 다시 실행하면 됩니다([결정 0032](decisions/0032-auto-update.md)).

## Keychain 창과 로그인

첫 한도 확인 때 kcal은 macOS Keychain에서 Claude Code 로그인 정보를 읽습니다([무엇을 보내는지](privacy.ko.md)). macOS가 묻는다면 창에는 kcal이 아니라 `security`가 뜨니 허용을 누르면 됩니다. 새 Mac에서 묻는지는 [아직 시험하지 못한 것](#아직-시험하지-못한-것)에 있습니다. Claude Code에 로그인하지 않았다면 팝오버가 `claude`를 실행해 로그인하라고 알려 주고 Claude 한도는 보이지 않습니다. 시작 컨텍스트는 로그인이 필요 없지만, Claude Code 세션을 처음 열기 전에는 예상값뿐입니다.

## 서명이 없는 이유

**kcal은 Apple 서명과 공증이 없습니다.** Apple Developer 계정이 없어서 ad-hoc 서명만 했습니다. 뜻은 다음과 같습니다.

- 한 줄 설치는 `curl`로 받습니다. `curl`은 격리(quarantine) 표시를 붙이지 않습니다. 스크립트도 설치한 `kcal.app`에서 그 표시를 직접 지웁니다([`install.sh`](../install.sh)의 `xattr -dr com.apple.quarantine` 줄). 그래서 macOS가 Gatekeeper 창을 띄우지 않습니다. 표시가 없기 때문이지 Apple이 앱을 확인해서가 아닙니다. macOS가 `curl` 동작을 바꿀 수 있습니다. [아직 시험하지 못한 것](#아직-시험하지-못한-것)과 [결정 0020](decisions/0020-unsigned-macos-release.md)(한국어)을 보세요.
- 브라우저로 [Releases](https://github.com/HaeDalWang/kcal/releases/latest)에서 `kcal-macos-universal.dmg`를 받으면 첫 실행을 macOS가 막습니다. 한 번 열어 본 뒤 **시스템 설정 → 개인정보 보호 및 보안 → 그래도 열기**를 누르세요. 스크립트로 설치한 뒤에 창이 뜨더라도 같은 방법을 쓰면 됩니다.
- SHA-256 확인은 깨진 다운로드를 잡습니다. 누가 만들었는지는 증명하지 않습니다. 그게 중요하면 [소스에서 빌드](../CONTRIBUTING.md)하세요.
- 이 모두의 해결책은 유료 Apple Developer ID와 공증이고, kcal에는 그것이 없습니다.

## 로그인 시 시작

**설정 → 로그인 시 시작** 스위치를 켜세요. 기본은 꺼짐이며, OS 등록 상태를 읽고 끄면 등록을 해제합니다. macOS에서는 현재 앱 경로를 저장하므로 앱을 옮기거나 삭제하기 전에 끄고, 옮긴 뒤 다시 켜세요.
대체 방법: macOS는 **시스템 설정 → 일반 → 로그인 항목 → 로그인 시 열기 → +**에서 kcal.app을 고르세요. Windows는 [시작 프로그램 폴더](#windows-x64)를 쓰세요. 중복 실행을 피하려면 수동으로 추가한 항목은 따로 지우세요.

## Windows (x64)

최신 릴리스에서 [kcal-windows-x64-setup.exe](https://github.com/HaeDalWang/kcal/releases/latest/download/kcal-windows-x64-setup.exe)를 받아 실행하세요. 설치 파일은 **서명되지 않았습니다**. SmartScreen에 **Windows protected your PC(Windows의 PC 보호)**가 나오면 **More info(추가 정보) → Run anyway(실행)**를 누르세요. 조직 정책이 이 선택을 막을 수 있습니다.

- **읽는 것:** Claude 로그인은 `%USERPROFILE%\.claude\.credentials.json`에서(Keychain 없음), Codex 로그인은 `%USERPROFILE%\.codex\auth.json`에서 읽습니다. 세션 로그와 설정은 `%USERPROFILE%\.claude`, `%USERPROFILE%\.codex`, `%USERPROFILE%\.kiro`, 그리고 `%USERPROFILE%\.claude.json`과 `%USERPROFILE%\.agents\skills`에서 읽습니다. 프로젝트 지침·설정 파일도 읽습니다([개인정보 표](privacy.md)). Kiro 한도는 설치된 `kiro-cli`로 조회합니다. 선택적인 대체 로그 `%USERPROFILE%\.local\share\agent-usage-audit\data\claude-ratelimits.jsonl`도 있으면 읽습니다.
- **설정:** `%APPDATA%\io.github.haedalwang.kcal\settings.json`. kcal의 다른 저장 데이터도 같은 폴더에 있습니다. `%USERPROFILE%`은 홈 폴더, `%APPDATA%`는 Windows의 로밍 앱 데이터 폴더입니다. 파일 탐색기 주소창에 경로를 붙여 넣으세요.
- **트레이:** 작업 표시줄의 숨겨진 아이콘(**^**)을 열고 kcal 아이콘을 보이는 트레이로 끌어 고정하세요. 아이콘을 누르면 팝오버가 열립니다.
- **로그인 시 시작:** **설정 → 로그인 시 시작** 스위치를 켜세요(기본 꺼짐). 끄면 등록을 해제합니다. 대체 방법: **Win+R**에서 `shell:startup`을 열고 설치된 앱의 바로가기를 넣으세요. 중지하려면 그 바로가기를 지우세요.
- **삭제:** **설정 → 로그인 시 시작**을 끈 뒤 kcal을 종료하고 **설정 → 앱 → 설치된 앱 → kcal → 제거**를 누르세요. 저장 데이터까지 지우려면 위 설정 폴더를 삭제하고, 시작 바로가기도 제거하세요. 확인 후 적용한 에이전트 수정과 백업은 원본 파일 옆에 남습니다. 원하면 삭제 전에 되돌리기를 누르세요.

Windows 11 PC 한 대에서 개발 빌드의 트레이·툴팁·팝오버를 실행해 봤습니다. 배포용 NSIS 설치·제거 과정, 라이트 모드, 배율이 다른 다중 모니터의 위치는 **시험하지 않았습니다**.

## Linux (실험적)

소스 빌드만 됩니다(`pnpm tauri:build`, [Tauri Linux 라이브러리](https://v2.tauri.app/start/prerequisites/#linux) 필요). Linux는 트레이 클릭 이벤트가 없어 팝오버가 없습니다. 트레이 메뉴의 **대시보드 열기**를 쓰세요. GNOME은 트레이 아이콘을 보려면 AppIndicator 확장이 필요합니다. 설치 파일과 자동 업데이트는 아직 없고, 실제 Linux 데스크톱에서는 **시험하지 않았습니다**(CI가 컴파일·테스트만 합니다).

## 삭제

Windows는 [삭제 안내](#windows-x64)를 보세요. macOS는:

```sh
rm -rf /Applications/kcal.app "$HOME/Applications/kcal.app" \
  "$HOME/Library/Application Support/io.github.haedalwang.kcal" \
  "$HOME/Library/WebKit/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/kcal" "$HOME/Library/WebKit/kcal"
```

이 명령은 kcal이 에이전트 설정 옆에 만든 `*.kcal-<시각>.bak` 백업과 kcal이 만든 스킬은 지우지 않습니다. 그 변경(kcal이 만든 `<프로젝트>/.claude/settings.local.json` 포함)도 되돌리려면 먼저 kcal에서 되돌리기(Undo)를 누르세요.

## 아직 시험하지 못한 것

- 하드웨어와 macOS: 개발과 실행은 Apple Silicon의 macOS 27에서만 했습니다. Intel Mac에서는 실행해 보지 않았고, 선언한 최소 버전을 포함해 개발용 Mac보다 오래된 버전은 시험하지 않았습니다.
- Keychain 창: 시험한 Mac 한 대에서는 macOS가 묻지 않았습니다. Claude Code가 로그인 항목을 kcal과 같은 `/usr/bin/security`로 저장했기 때문입니다. 새 Mac에서는 확인하지 못했습니다.
- Gatekeeper: `curl`이 격리 표시를 붙이지 않는 것을 2026-11-11에 Mac 한 대에서 봤습니다. 새 Mac에서는 확인하지 못했고, macOS가 바꿀 수 있습니다.
