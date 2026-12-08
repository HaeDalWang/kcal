//! 앱 업데이트 조회·설치(docs/decisions/0032). `tauri-plugin-updater`를 Rust에서만 쓴다: 프론트엔드는 아래 command와
//! `update-status` event만 쓰고 플러그인 command는 capability에 열지 않는다. TS 짝은 `src/lib/ipc-update.ts`.
//!
//! 조회는 시작 때 한 번, 그 뒤 tuning `updateCheckHours`마다 Rust 타이머가 한다(프론트 polling 없음).
//! 자동 조회 실패는 `eprintln!`만 한다. "지금 확인"·설치 실패는 눌러서 한 일이므로 화면에 알린다.
//! 설정 `updateMode`: auto면 찾는 즉시 받아 설치하고(다음 실행에 적용) "지금 재시작"을 보인다. manual이면 알리기만 한다.

use std::sync::Mutex;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, Runtime};
use tauri_plugin_updater::{Update, UpdaterExt};
use time::OffsetDateTime;
use time::format_description::well_known::Rfc3339;

use crate::error::AppError;
use crate::settings::{SettingsState, UpdateMode};
use crate::tr;

pub const UPDATE_STATUS_EVENT: &str = "update-status";

/// TS 짝은 `ipc-update.ts`의 `UpdatePhase`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Phase {
    /// 새 버전 없음(또는 아직 조회 전).
    #[default]
    Idle,
    /// 새 버전을 찾았고 아직 받지 않았다(수동이면 "설치" 버튼).
    Available,
    Downloading,
    /// 받아서 설치했다. 다음 실행에 적용되고 "지금 재시작"으로 바로 쓸 수 있다.
    Ready,
}

/// TS 짝은 `ipc-update.ts`의 `UpdateStatus`. `checked_at`은 마지막으로 조회에 성공한 시각(RFC 3339).
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateStatus {
    pub phase: Phase,
    pub version: Option<String>,
    pub checked_at: Option<String>,
}

impl UpdateStatus {
    /// 조회에 성공한 뒤의 상태. `found`는 플러그인이 "실행 중인 버전보다 높다"고 알려 준 버전이다(비교는 플러그인이 한다).
    /// 받는 중·받은 뒤의 상태는 같은 버전이 다시 보이거나 안 보여도 유지한다: 이미 설치한 파일이 사라지지 않는다.
    fn after_check(&self, found: Option<&str>, checked_at: String) -> Self {
        let checked_at = Some(checked_at);
        let is_settled = matches!(self.phase, Phase::Downloading | Phase::Ready);
        match found {
            Some(version) if is_settled && self.version.as_deref() == Some(version) => Self {
                checked_at,
                ..self.clone()
            },
            None if is_settled => Self {
                checked_at,
                ..self.clone()
            },
            Some(version) => Self {
                phase: Phase::Available,
                version: Some(version.to_owned()),
                checked_at,
            },
            None => Self {
                checked_at,
                ..Self::default()
            },
        }
    }
}

#[derive(Default)]
struct Staged {
    /// 찾아 둔 업데이트(수동 "설치"가 쓴다).
    update: Option<Update>,
    /// Windows 자동 모드: 설치기가 앱을 끝내므로 받기만 하고 "지금 재시작"에서 설치한다.
    bytes: Option<Vec<u8>>,
}

#[derive(Default)]
pub struct UpdateState {
    status: Mutex<UpdateStatus>,
    staged: Mutex<Staged>,
    /// 조회·내려받기는 한 번에 하나만. 겹치면 뒤에 온 쪽은 아무것도 하지 않는다.
    busy: tokio::sync::Mutex<()>,
}

impl UpdateState {
    fn snapshot(&self) -> UpdateStatus {
        self.status
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .clone()
    }

    fn staged(&self) -> std::sync::MutexGuard<'_, Staged> {
        self.staged
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
    }
}

fn publish<R: Runtime>(
    app: &AppHandle<R>,
    change: impl FnOnce(&UpdateStatus) -> UpdateStatus,
) -> UpdateStatus {
    let state = app.state::<UpdateState>();
    let next = {
        let mut status = state
            .status
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        let next = change(&status);
        *status = next.clone();
        next
    };
    if app.emit(UPDATE_STATUS_EVENT, &next).is_err() {
        eprintln!("kcal: {UPDATE_STATUS_EVENT} event 전송 실패");
    }
    next
}

fn now() -> String {
    OffsetDateTime::now_utc()
        .format(&Rfc3339)
        .unwrap_or_default()
}

fn mode<R: Runtime>(app: &AppHandle<R>) -> UpdateMode {
    app.state::<SettingsState>()
        .get()
        .map(|settings| settings.update_mode)
        .unwrap_or_default()
}

/// 받아서 서명을 검증한다. 설치까지 할지는 `install_now`와 플랫폼이 정한다:
/// macOS는 실행 중인 앱을 그대로 두고 번들만 바꾼다(다음 실행에 적용). Windows 설치기는 앱을 끝내므로
/// 사용자가 누른 설치(`install_now`)일 때만 바로 설치하고, 자동이면 받아만 둔다.
async fn stage<R: Runtime>(
    app: &AppHandle<R>,
    mut update: Update,
    install_now: bool,
) -> Result<(), tauri_plugin_updater::Error> {
    let state = app.state::<UpdateState>();
    let version = update.version.clone();
    publish(app, |status| UpdateStatus {
        phase: Phase::Downloading,
        version: Some(version.clone()),
        ..status.clone()
    });
    update.timeout = Some(
        app.state::<SettingsState>()
            .tuning()
            .update_download_timeout(),
    );
    let result = async {
        let bytes = update.download(|_, _| {}, || {}).await?;
        if install_now || !cfg!(windows) {
            update.install(&bytes)?;
        } else {
            let mut staged = state.staged();
            staged.update = Some(update.clone());
            staged.bytes = Some(bytes);
        }
        Ok(())
    }
    .await;
    let phase = if result.is_ok() {
        Phase::Ready
    } else {
        Phase::Available
    };
    publish(app, |status| UpdateStatus {
        phase,
        ..status.clone()
    });
    result
}

/// 조회가 실패했을 때만 `false`. 다른 조회·내려받기가 돌고 있어 건너뛴 것은 실패가 아니다.
async fn run_check<R: Runtime>(app: &AppHandle<R>) -> bool {
    let state = app.state::<UpdateState>();
    let Ok(_busy) = state.busy.try_lock() else {
        return true;
    };
    let timeout = app.state::<SettingsState>().tuning().http_timeout();
    let checked = match app.updater_builder().timeout(timeout).build() {
        Ok(updater) => updater.check().await,
        Err(error) => Err(error),
    };
    let update = match checked {
        Ok(update) => update,
        Err(error) => {
            eprintln!("kcal: 업데이트 조회 실패: {error}");
            return false;
        }
    };
    let found = update.as_ref().map(|update| update.version.clone());
    let at = now();
    let next = publish(app, |status| status.after_check(found.as_deref(), at));
    let Some(update) = update.filter(|_| next.phase == Phase::Available) else {
        return true;
    };
    state.staged().update = Some(update.clone());
    // dev 빌드는 .app 번들이 아니라 교체 대상이 없다. 자동 설치는 릴리스 빌드에서만 한다.
    if mode(app) == UpdateMode::Auto
        && !cfg!(debug_assertions)
        && let Err(error) = stage(app, update, false).await
    {
        eprintln!("kcal: 업데이트 자동 설치 실패: {error}");
    }
    true
}

/// 시작 때 한 번, 그 뒤 tuning `updateCheckHours`마다 조회한다. 주기는 조회가 끝날 때마다 현재 settings에서 읽는다.
pub fn start<R: Runtime>(app: AppHandle<R>) {
    tauri::async_runtime::spawn(async move {
        loop {
            run_check(&app).await;
            let wait = app
                .state::<SettingsState>()
                .tuning()
                .update_check_interval();
            tokio::time::sleep(wait).await;
        }
    });
}

/// 설정을 저장한 뒤 부른다. 수동 → 자동으로 바꾸면 이미 찾아 둔 새 버전을 바로 받는다.
pub fn settings_changed<R: Runtime>(app: &AppHandle<R>) {
    if cfg!(debug_assertions)
        || app.try_state::<UpdateState>().is_none()
        || mode(app) != UpdateMode::Auto
    {
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let state = app.state::<UpdateState>();
        let Ok(_busy) = state.busy.try_lock() else {
            return;
        };
        let update = state.staged().update.clone();
        if state.snapshot().phase != Phase::Available {
            return;
        }
        if let Some(update) = update
            && let Err(error) = stage(&app, update, false).await
        {
            eprintln!("kcal: 업데이트 자동 설치 실패: {error}");
        }
    });
}

#[tauri::command]
pub fn get_update_status(state: tauri::State<'_, UpdateState>) -> Result<UpdateStatus, AppError> {
    Ok(state.snapshot())
}

/// 설정 화면의 "지금 확인". 조회가 실패하면 오류를 돌려준다(화면은 회색 안내 한 줄, 2026-12-08 사용자 결정).
/// 자동 설치 실패는 여기서 알리지 않는다: 조회는 성공했고 상태가 `available`로 남는다.
#[tauri::command]
pub async fn check_update(app: AppHandle) -> Result<UpdateStatus, AppError> {
    if !run_check(&app).await {
        return Err(AppError::InvalidInput(tr!(
            "확인하지 못했어요. 인터넷 연결을 보고 다시 눌러 주세요.",
            "Couldn't check. Check your connection and try again."
        )));
    }
    Ok(app.state::<UpdateState>().snapshot())
}

/// 수동 모드의 "설치". 받아 설치하고(Windows는 설치기가 앱을 끝낸다) 상태를 `ready`로 바꾼다.
#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<UpdateStatus, AppError> {
    let state = app.state::<UpdateState>();
    let Ok(_busy) = state.busy.try_lock() else {
        return Ok(state.snapshot());
    };
    let update = state.staged().update.clone();
    let Some(update) = update.filter(|_| state.snapshot().phase == Phase::Available) else {
        return Ok(state.snapshot());
    };
    stage(&app, update, true).await.map_err(|error| {
        eprintln!("kcal: 업데이트 설치 실패: {error}");
        AppError::InvalidInput(tr!(
            "업데이트를 설치하지 못했어요. 앱이 /Applications에 있고 쓸 수 있는지 확인하세요.",
            "Couldn't install the update. Check that the app is in /Applications and writable."
        ))
    })?;
    Ok(state.snapshot())
}

/// "지금 재시작". 받아 둔 설치 파일이 있으면(Windows 자동) 설치하고, 없으면 이미 설치된 새 버전으로 다시 켠다.
#[tauri::command]
pub fn restart_for_update(app: AppHandle) -> Result<(), AppError> {
    let state = app.state::<UpdateState>();
    if state.snapshot().phase != Phase::Ready {
        return Err(AppError::InvalidInput(tr!(
            "다시 시작할 업데이트가 없어요.",
            "There is no update to restart into."
        )));
    }
    let (update, bytes) = {
        let mut staged = state.staged();
        (staged.update.clone(), staged.bytes.take())
    };
    if let (Some(update), Some(bytes)) = (update, bytes)
        && let Err(error) = update.install(&bytes)
    {
        // 설치 파일을 되돌려 둔다. 버리면 다음 "지금 재시작"이 설치 없이 옛 버전으로 다시 켠다.
        eprintln!("kcal: 업데이트 설치 실패: {error}");
        state.staged().bytes = Some(bytes);
        return Err(AppError::Internal);
    }
    app.restart()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn status(phase: Phase, version: Option<&str>) -> UpdateStatus {
        UpdateStatus {
            phase,
            version: version.map(str::to_owned),
            checked_at: Some("old".into()),
        }
    }

    #[test]
    fn a_found_version_becomes_available_and_none_clears_it() {
        let idle = UpdateStatus::default();
        let found = idle.after_check(Some("0.2.0"), "t1".into());
        assert_eq!(
            found,
            UpdateStatus {
                phase: Phase::Available,
                version: Some("0.2.0".into()),
                checked_at: Some("t1".into())
            }
        );
        // 릴리스가 내려가면 알림도 사라진다. 시각은 갱신된다.
        let cleared = found.after_check(None, "t2".into());
        assert_eq!(cleared.phase, Phase::Idle);
        assert_eq!(cleared.version, None);
        assert_eq!(cleared.checked_at.as_deref(), Some("t2"));
        // 더 높은 버전이 나오면 그 버전으로 바뀐다.
        let newer = found.after_check(Some("0.3.0"), "t3".into());
        assert_eq!(newer.version.as_deref(), Some("0.3.0"));
    }

    #[test]
    fn a_ready_or_downloading_update_survives_the_next_check() {
        for phase in [Phase::Ready, Phase::Downloading] {
            let current = status(phase, Some("0.2.0"));
            for found in [Some("0.2.0"), None] {
                let next = current.after_check(found, "t".into());
                assert_eq!(
                    (next.phase, next.version.as_deref()),
                    (phase, Some("0.2.0"))
                );
                assert_eq!(next.checked_at.as_deref(), Some("t"));
            }
        }
        // 설치한 것보다 높은 버전이 나오면 새 알림으로 바뀐다.
        let next = status(Phase::Ready, Some("0.2.0")).after_check(Some("0.2.1"), "t".into());
        assert_eq!(
            (next.phase, next.version.as_deref()),
            (Phase::Available, Some("0.2.1"))
        );
    }

    #[test]
    fn status_serializes_in_the_ipc_shape() {
        let json = serde_json::to_value(status(Phase::Available, Some("0.2.0"))).unwrap();
        assert_eq!(
            json,
            serde_json::json!({"phase": "available", "version": "0.2.0", "checkedAt": "old"})
        );
        let idle = serde_json::to_value(UpdateStatus::default()).unwrap();
        assert_eq!(
            idle,
            serde_json::json!({"phase": "idle", "version": null, "checkedAt": null})
        );
    }

    #[test]
    fn tauri_conf_updater_section_is_what_the_plugin_reads() {
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let config: tauri_plugin_updater::Config =
            serde_json::from_value(conf["plugins"]["updater"].clone()).unwrap();
        assert_eq!(config.endpoints.len(), 1);
        assert_eq!(config.endpoints[0].scheme(), "https");
        assert!(
            config.endpoints[0]
                .path()
                .ends_with("/releases/latest/download/latest.json")
        );
        // minisign 공개키는 "untrusted comment: minisign public key"로 시작하는 두 줄을 base64로 감싼 것이다.
        assert!(
            config
                .pubkey
                .starts_with("dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6")
        );
        // 서명 산출물은 릴리스 빌드에서만 만든다(키 없는 로컬 빌드가 깨지지 않게, 0032 "개발 빌드").
        assert_eq!(conf["bundle"].get("createUpdaterArtifacts"), None);
        let release: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.release.conf.json")).unwrap();
        assert_eq!(release["bundle"]["createUpdaterArtifacts"], true);
    }

    #[test]
    fn now_is_rfc3339() {
        assert!(OffsetDateTime::parse(&now(), &Rfc3339).is_ok());
    }
}
