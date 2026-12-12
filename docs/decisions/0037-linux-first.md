# 0037. Linux 1차 지원: 소스 빌드, 트레이 메뉴로 대시보드

## Summary (English)

- Decision: experimental Linux support. CI compiles and tests on `ubuntu-24.04` (PRs and manual runs); the tray menu has "Open dashboard"; popover code is not reached on Linux. No Linux bundle or updater manifest yet.
- Why: Tauri does not emit tray click events on Linux and `tray.rect()` is always `None`, so the popover cannot be opened or placed (Tauri docs). One user asked for Linux.
- Untested: real desktop sessions (GNOME needs an AppIndicator extension to show tray icons), Wayland focus/always-on-top, autostart.

- 상태: 결정(구현함). 날짜: 2026-12-12. 앞선 결정: [0029](0029-windows-release.md).

## 결정

- **팝오버 없음**: `tray.rs`의 `POPOVER_SUPPORTED`(`!cfg!(target_os = "linux")`)가 false이면 트레이 클릭 처리를 건너뛰고, 첫 실행(`show_once`)에는 팝오버 대신 대시보드를 연다(트레이가 안 보이는 데스크톱에서도 앱이 떴음을 알게). cfg!라 macOS에서도 컴파일된다. 위치 계산 코드는 `not(macos)` 그대로다.
- **진입점**: Linux 트레이 메뉴에 "대시보드 열기 / Open dashboard"를 넣는다(기존 `open_dashboard`). macOS·Windows 메뉴는 그대로(종료만).
- **창 효과**: `windowEffects`는 Linux 미지원이라 무시된다(Tauri 문서). `public/theme-init.js`는 `Mac|Windows`에만 `vibrancy`를 붙이므로 Linux는 이미 불투명 단색이다. 설정 변경 없음.
- **경로·인증**: 기존 `not(macos)` 분기(`~/.claude/.credentials.json`)를 쓴다. `CLAUDE_CONFIG_DIR`은 다른 OS와 같이 아직 안 읽는다.
- **CI**: `linux-check` job(`ubuntu-24.04`, PR·수동만)이 `pnpm check`를 돌린다. 번들은 만들지 않는다. apt는 Tauri 2 prerequisites 목록(`libayatana-appindicator3-dev`)을 따랐다. 파이프라인 문서는 `libappindicator3-dev`·`ubuntu-22.04`를 적어 서로 다르다. 2026-12-12 첫 CI에서 `libayatana-appindicator3-dev`·`ubuntu-24.04`로 통과했다(확인됨). Cargo.toml·capabilities·tauri.conf.json은 바꾸지 않았다.

## 위험·남은 것

- Linux 컴파일·`pnpm check`: 2026-12-12 수동 CI(run 48964824265)의 `linux-check`가 통과했다(확인됨). `install.test.sh`는 Linux에서 건너뛴다(macOS 전용). 실제 데스크톱에서 띄운 적은 없다.
- GNOME 기본 셸은 트레이 아이콘을 안 보여 줄 수 있다(추정). 보이지 않으면 메뉴 진입 자체가 불가하다.
- 메뉴가 좌클릭에도 뜨는지, Wayland 포커스, 자동 시작은 실제 데스크톱 시험이 필요하다.
- 2차: AppImage/deb 릴리스, `release.yml`의 `latest.json`에 `linux-x86_64`.
