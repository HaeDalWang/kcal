# 0039. 잠자기에서 깨어나면 한도를 바로 다시 조회한다 (macOS)

## Summary (English)

- Decision: on macOS, `NSWorkspaceScreensDidWakeNotification` triggers the existing refresh (`request_refresh` rules: 429 backoff and `refreshMinGapSecs` kept). If that fetch fails (not 429), the agent retries up to 3 times, `refreshMinGapSecs` apart, then returns to its normal interval.
- Why: the scheduler's `tokio::time::Instant` stops during sleep on macOS (std uses `CLOCK_UPTIME_RAW`), so after wake it waited out the remaining 5–10 min interval while a failed snapshot from a DarkWake stayed, and `kcal pick` answered `none` (issue #2).
- New direct dependencies (macOS only, already in Cargo.lock via tauri): `objc2-app-kit`, `objc2-foundation`, `block2`.
- Untested: real sleep/wake on a device; Windows and Linux are unchanged.

- 상태: 결정(구현함). 날짜: 2026-12-13. 이슈: #2. 관련: [0003](0003-product-scope.md) "주기 측정", [0036](0036-status-command.md).

## 원인 (확인됨)

- Rust `std::time::Instant`는 macOS에서 `CLOCK_UPTIME_RAW`를 쓴다(std `sys/time/unix.rs`). 자는 동안 멈춘다. tokio 타이머도 이 시계를 쓴다.
- 2026-12-13 `pmset -g log`: 14:43:13 DarkWake 2초(이때 조회가 실패해 `status.json`에 failure), 그 뒤 15:55:25까지 깨어남 없음. Claude 회복 16:00:56은 "깨어난 뒤 남은 5분을 마저 기다림"과 맞는다.

## 결정

- **깨어남 신호 = 화면이 깨어남**: `NSWorkspace` 알림 센터의 `NSWorkspaceScreensDidWakeNotification`. DarkWake는 화면을 켜지 않아 이 알림이 오지 않는다(추정). 그래서 자는 중 잠깐 깰 때 조회를 늘리지 않는다. 화면만 꺼졌다 켜져도 오는데, 사용자가 돌아온 때라 조회해도 되고 최소 간격이 지켜진다.
- **새 command·event 없음**: 알림은 `schedule.rs`의 `RefreshRequest` 셋째 칸을 켜고 기존 새로고침 경로로 타이머를 깨운다. `status`·`pick`은 그대로 스냅샷만 읽는다.
- **재시도**: 깨어난 뒤 첫 조회가 `ReasonKind::Failure`이고 429가 아니면 `refreshMinGapSecs`(기본 30초, 기본 간격보다 길면 기본 간격) 뒤 다시 조회한다. 최대 3번(`WAKE_RETRIES`). 성공하거나 429를 받으면 멈춘다. 평소 간격·429 처리는 바뀌지 않는다.
- **횟수는 tuning에 넣지 않는다**: 깨어난 직후 네트워크가 붙는 수십 초를 덮는 안전 상한이라 사용자가 조절할 값으로 보지 않았다. 간격은 이미 있는 조절 값을 쓴다.
- **의존성**: macOS 전용으로 `objc2-app-kit`(feature `NSWorkspace`)·`objc2-foundation`·`block2`를 직접 의존성으로 올렸다. 모두 tauri가 쓰는 같은 버전이라 새로 받는 crate는 없다. tao·tauri에는 잠자기·깨어남 event가 없다(소스 검색, 2026-12-13).

## 위험·남은 것

- 깨어난 뒤 첫 조회는 최소 간격 때문에 미뤄질 수 있다. 직전 조회가 DarkWake였으면 uptime 기준으로 몇 초 전이라 최대 30초 늦다. 그 사이 네트워크가 붙을 시간이 생겨 그대로 둔다.
- Windows·Linux: 바꾸지 않았다. Linux `CLOCK_MONOTONIC`도 suspend 동안 멈춰 같은 문제일 것으로 추정한다. Windows는 `QueryPerformanceCounter`와 대기 시간 초과가 잠자기를 어떻게 세는지 모른다. 고치려면 Windows `PowerRegisterSuspendResumeNotification`, Linux logind `PrepareForSleep`(D-Bus)이 후보다.

## 실기 확인 (2026-12-13, 이 Mac, dev 앱)

- 16:38 조회 뒤 뚜껑을 닫음. 그 사이 DarkWake 3번(16:39·16:49·17:04)이 있었고, 깨어난 직후 Kiro 값이 40분 전(16:38) 것이라 Kiro는 DarkWake 때 조회하지 않았다(확인됨, 다른 에이전트는 모름). 17:18:18 깨어남(`pmset` "Wake … lid") → 세 에이전트 모두 17:18:18에 조회 시작, 17:18:31 스냅샷. 17:18:45 `kcal pick --from claude,kiro` = `claude …`, 제외 없음(확인됨).
- 깨어난 직후 네트워크가 바로 붙어 재시도 경로는 실기에서 타지 않았다(단위 테스트만).
- 17:18:28(Kiro CLI 조회가 끝나기 전)에 부른 `pick`은 Kiro를 `excluded: stale`(40분 전 값)로 뺐다. 깨어난 뒤 약 13초 동안은 이렇게 답할 수 있다.
