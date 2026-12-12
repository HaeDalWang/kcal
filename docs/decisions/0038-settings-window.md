# 0038. 설정을 별도 창으로

## Summary (English)

- Decision: settings move out of the popover into their own window (label `settings`, Rex/macOS-settings layout: sidebar with search and 6 categories, page on the right). The popover's Settings item (⌘,) opens it. The dashboard header gets one button to settings, the settings sidebar one button to the dashboard.
- Why: the popover (310px) stacked every setting on one screen, most rows had only a title, and the menu bar icon could not be previewed before choosing. Settings will keep growing. User picked this from mockups on 2026-12-12.
- Cost: one more window in `capabilities/default.json` (`windows` list only, permissions unchanged). Linux gains a way to reach settings (dashboard button), which it lacked (0037: no popover).

- 상태: 구현함(v0.1.9). 날짜: 2026-12-12. 앞선 결정: [0010](0010-tray-and-dashboard.md), [0011](0011-visual-design.md), [0037](0037-linux-first.md).

## 결정

- **창**: Rust `open_settings` command가 label `settings` 창을 만든다(없으면 만들고, 있으면 앞으로). `open_dashboard`와 같은 모양(async, 팝오버 숨김). 크기 720×600, 최소 560×420, 크기 조절 가능. 제목 "kcal 설정" / "kcal Settings".
- **진입**: 팝오버 메뉴 "설정"(⌘,) → `open_settings`. 팝오버 안 설정 화면(`settings-view.tsx`)은 없앤다. 대시보드 머리줄 오른쪽에 "설정" 버튼 1개, 설정 창 왼쪽 목록 맨 아래에 "대시보드 열기" 버튼 1개(사용자 요청: 각 방향 하나씩만).
- **구성**: 분류 6개 — 일반(언어·로그인 시 시작) / 메뉴바(미리보기·아이콘 모드·막대 순서) / 에이전트(표시할 에이전트·에이전트 폴더) / 에이전트용 명령 / 업데이트 / 조절 값(tuning 전체, 저장·기본값으로). 모양 규칙은 `docs/design.md` 1-1절.
- **설명 방식**: 시안 C(2026-12-12 사용자 선택) — 모든 행에 회색 한 줄, 긴 설명은 `(i)`로 펼침. 페이지 머리에 적용 범위 한 줄(바로 저장 / 저장을 눌러야 적용).
- **메뉴바 미리보기**: 지금 사용량으로 HTML에서 그린다(Rust 이미지와 같은 규칙: 켠 에이전트마다 막대, 숫자 모드는 가장 적게 남은 하나). Rust PNG를 받아 오지 않는다.
  - ponytail: 그림 규칙이 두 곳(Rust `tray/icon.rs`, TS 미리보기)이라 어긋날 수 있다. 어긋남이 보고되면 Rust가 PNG(base64)를 돌려주는 command로 바꾼다.

## 위험·남은 것

- 창이 셋(팝오버·대시보드·설정) 동시에 열릴 수 있다. 세 창 모두 `use-settings.ts`(`get_settings` + `settings-updated` 이벤트)로 값을 받으므로 따로 동기화하지 않는다.
- Windows·Linux에서 새 창을 띄운 적은 아직 없다.
