//! 에이전트용 조회 명령 `kcal status`(docs/decisions/0036).
//!
//! 앱은 한도를 새로 계산할 때마다(`usage::schedule`) 설정이 켜져 있으면 `app_data_dir()/status.json`을 쓴다.
//! 명령은 Tauri를 띄우기 전에(`main.rs`) 그 파일을 읽어 JSON(또는 `--line` 한 줄)을 찍고 끝난다.
//! 한도 API를 부르지 않고, 토큰·경로·계정 값은 파일에도 출력에도 넣지 않는다.

use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, Runtime};
use time::OffsetDateTime;

use crate::error::AppError;
use crate::settings::{SETTINGS_UPDATED_EVENT, Settings, SettingsState};
use crate::usage::{AgentUsage, UsageSnapshot, UsageState};

const SCHEMA: u32 = 1;
const FILE_NAME: &str = "status.json";
const IDENTIFIER: &str = "io.github.haedalwang.kcal";

/// 종료 코드. 0 = 성공.
const EXIT_OFF: i32 = 2;
const EXIT_NO_SNAPSHOT: i32 = 3;
const EXIT_UNREADABLE: i32 = 4;
const EXIT_USAGE: i32 = 64;

/// 스냅샷 쓰기·삭제를 한 번에 하나만(끄는 순간 다른 스레드가 파일을 다시 쓰지 않게).
static FILE_LOCK: Mutex<()> = Mutex::new(());

/// 값이 어디서 왔나. 한도 API·로그·CLI에서 읽은 값은 `measured`, 리셋이 지나 0으로 둔 값은 `estimated`.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum Source {
    Measured,
    Estimated,
}

/// 한도 창 하나. 필드 이름은 IPC `LimitWindow`와 같다(`id`·`usedPercent`·`resetsAt`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatusWindow {
    id: String,
    used_percent: f64,
    #[serde(with = "time::serde::rfc3339::option")]
    resets_at: Option<OffsetDateTime>,
    #[serde(with = "time::serde::rfc3339::option")]
    measured_at: Option<OffsetDateTime>,
    source: Source,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct StatusAgent {
    agent: String,
    windows: Vec<StatusWindow>,
}

/// 파일과 출력이 같은 모양이다.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatusFile {
    schema: u32,
    #[serde(with = "time::serde::rfc3339")]
    generated_at: OffsetDateTime,
    agents: Vec<StatusAgent>,
}

fn build(snapshot: &UsageSnapshot, settings: &Settings, now: OffsetDateTime) -> StatusFile {
    let agents = snapshot
        .agents
        .iter()
        .filter(|usage| settings.is_enabled(usage.agent))
        .map(|usage| StatusAgent {
            agent: usage.agent.id().to_owned(),
            windows: windows(usage),
        })
        .collect();
    StatusFile {
        schema: SCHEMA,
        generated_at: now,
        agents,
    }
}

fn windows(usage: &AgentUsage) -> Vec<StatusWindow> {
    let measured_at = usage.observed_at.or(usage.checked_at);
    usage
        .windows
        .iter()
        .map(|w| StatusWindow {
            id: serde_json::to_value(w.id)
                .ok()
                .and_then(|v| v.as_str().map(str::to_owned))
                .unwrap_or_default(),
            used_percent: w.used_percent,
            resets_at: w.resets_at,
            measured_at,
            source: if w.reset_passed {
                Source::Estimated
            } else {
                Source::Measured
            },
        })
        .collect()
}

/// 읽는 시각 기준 보정. 스냅샷을 찍은 뒤 리셋이 지난 창은 0%(추정)로 본다. 앱이 꺼져 있어도 옛 값을 그대로 내지 않는다.
fn at(mut file: StatusFile, now: OffsetDateTime) -> StatusFile {
    for window in file.agents.iter_mut().flat_map(|a| a.windows.iter_mut()) {
        if window.resets_at.is_some_and(|reset| reset <= now) {
            window.used_percent = 0.0;
            window.source = Source::Estimated;
        }
    }
    file
}

/// 임시 파일에 쓴 뒤 rename한다(읽는 쪽이 반쯤 쓴 파일을 보지 않는다).
fn write_atomic(dir: &Path, file: &StatusFile) -> std::io::Result<()> {
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    std::fs::create_dir_all(dir)?;
    let json = serde_json::to_string_pretty(file)?;
    let tmp = dir.join(format!(
        "{FILE_NAME}.{}.{}.tmp",
        std::process::id(),
        COUNTER.fetch_add(1, Ordering::Relaxed)
    ));
    std::fs::write(&tmp, json)?;
    std::fs::rename(&tmp, dir.join(FILE_NAME)).inspect_err(|_| {
        let _ = std::fs::remove_file(&tmp);
    })
}

fn remove(dir: &Path) -> std::io::Result<()> {
    match std::fs::remove_file(dir.join(FILE_NAME)) {
        Err(error) if error.kind() != std::io::ErrorKind::NotFound => Err(error),
        _ => Ok(()),
    }
}

/// 한도를 새로 계산한 곳에서 부른다. 설정이 꺼져 있으면 아무것도 하지 않는다.
pub fn on_update<R: Runtime>(app: &AppHandle<R>, snapshot: &UsageSnapshot) {
    let Ok(_guard) = FILE_LOCK.lock() else { return };
    let Ok(settings) = app.state::<SettingsState>().get() else {
        return;
    };
    if !settings.status_command {
        return;
    }
    let Ok(dir) = app.path().app_data_dir() else {
        return;
    };
    let file = build(snapshot, &settings, OffsetDateTime::now_utc());
    if let Err(error) = write_atomic(&dir, &file) {
        eprintln!("kcal: status.json 쓰기 실패: {}", error.kind());
    }
}

/// 설정 화면 스위치. 켜면 지금 값으로 바로 파일을 만들고, 끄면 파일을 지운다.
#[tauri::command]
pub fn set_status_command<R: Runtime>(
    app: AppHandle<R>,
    settings: tauri::State<'_, SettingsState>,
    usage: tauri::State<'_, UsageState>,
    enabled: bool,
) -> Result<Settings, AppError> {
    let next = settings.set_status_command(enabled)?;
    if enabled {
        on_update(&app, &usage.snapshot()?);
    } else {
        let _guard = FILE_LOCK.lock().map_err(|_| AppError::Internal)?;
        let dir = app.path().app_data_dir().map_err(|_| AppError::Internal)?;
        remove(&dir).map_err(|error| {
            eprintln!("kcal: status.json 삭제 실패: {}", error.kind());
            AppError::Internal
        })?;
    }
    if app.emit(SETTINGS_UPDATED_EVENT, &next).is_err() {
        eprintln!("kcal: {SETTINGS_UPDATED_EVENT} event 전송 실패");
    }
    Ok(next)
}

/// 설정 화면에 보일 전체 명령. 한 줄에 `status`까지 붙여 그대로 복사해 쓴다.
#[tauri::command]
pub fn get_status_command_line() -> Result<String, AppError> {
    let exe = std::env::current_exe().map_err(|_| AppError::Internal)?;
    Ok(command_line(&exe.display().to_string(), cfg!(windows)))
}

/// 공백이 있는 경로는 따옴표로 감싼다. Windows는 PowerShell 줄을 낸다: 실행 파일이 GUI 앱이라 PowerShell은
/// 그냥 부르면 끝나기를 기다리지 않아 출력·종료 코드가 사라진다. 파이프(`| Write-Output`)를 붙이면 기다린다.
/// cmd도 기다리지 않는다(2026-12-12 Windows 11 VM에서 확인).
fn command_line(exe: &str, is_windows: bool) -> String {
    if is_windows {
        return format!("& \"{exe}\" status | Write-Output");
    }
    if exe.contains(char::is_whitespace) {
        format!("\"{exe}\" status")
    } else {
        format!("{exe} status")
    }
}

/// 앱이 Tauri 없이 알아야 하는 경로 둘: (설정 폴더, 데이터 폴더). Tauri `app_config_dir`·`app_data_dir`와 같은 규칙이다
/// (macOS·Windows는 같은 폴더).
fn app_dirs(home: &Path, env: &dyn Fn(&str) -> Option<OsString>) -> (PathBuf, PathBuf) {
    if cfg!(target_os = "macos") {
        let dir = home
            .join("Library")
            .join("Application Support")
            .join(IDENTIFIER);
        (dir.clone(), dir)
    } else if cfg!(windows) {
        let base =
            env("APPDATA").map_or_else(|| home.join("AppData").join("Roaming"), PathBuf::from);
        let dir = base.join(IDENTIFIER);
        (dir.clone(), dir)
    } else {
        let base = |var: &str, fallback: &[&str]| {
            env(var).map(PathBuf::from).unwrap_or_else(|| {
                fallback
                    .iter()
                    .fold(home.to_path_buf(), |path, part| path.join(part))
            })
        };
        (
            base("XDG_CONFIG_HOME", &[".config"]).join(IDENTIFIER),
            base("XDG_DATA_HOME", &[".local", "share"]).join(IDENTIFIER),
        )
    }
}

enum Mode {
    Json,
    Line,
}

/// 인자가 `status ...`면 처리하고 종료 코드를 돌려준다. 아니면 `None`(앱을 평소처럼 띄운다).
/// Tauri builder보다 먼저 불러야 한다: 두 번째 GUI 인스턴스·트레이가 뜨면 안 된다.
pub fn run_from_args(args: impl IntoIterator<Item = OsString>) -> Option<i32> {
    let args: Vec<OsString> = args.into_iter().collect();
    if args.first().is_none_or(|first| first != "status") {
        return None;
    }
    attach_parent_console();
    let mode = match &args[1..] {
        [] => Some(Mode::Json),
        [flag] if flag == "--line" => Some(Mode::Line),
        _ => None,
    };
    let (code, out, err) = match (mode, std::env::home_dir()) {
        (Some(mode), Some(home)) => {
            let (config, data) = app_dirs(&home, &|name| std::env::var_os(name));
            execute(&mode, &config, &data, OffsetDateTime::now_utc())
        }
        (None, _) => (
            EXIT_USAGE,
            String::new(),
            "usage: kcal status [--line]".to_owned(),
        ),
        (_, None) => (
            EXIT_UNREADABLE,
            String::new(),
            "no home directory".to_owned(),
        ),
    };
    print_all(&out, &err);
    Some(code)
}

fn print_all(out: &str, err: &str) {
    use std::io::Write;
    if !out.is_empty() {
        let _ = writeln!(std::io::stdout(), "{out}");
    }
    if !err.is_empty() {
        let _ = writeln!(std::io::stderr(), "{err}");
    }
}

/// (종료 코드, stdout, stderr). 파일 읽기만 하고 네트워크·창은 쓰지 않는다.
fn execute(mode: &Mode, config: &Path, data: &Path, now: OffsetDateTime) -> (i32, String, String) {
    let settings = crate::settings::load(&config.join("settings.json"));
    let lang = settings.effective_language();
    // 테스트는 전역 언어를 바꾸지 않는다(다른 테스트가 한국어를 기대한다).
    #[cfg(test)]
    return crate::i18n::with_lang(lang, || respond(mode, &settings, data, now));
    #[cfg(not(test))]
    {
        crate::i18n::set(lang);
        respond(mode, &settings, data, now)
    }
}

fn respond(
    mode: &Mode,
    settings: &Settings,
    data: &Path,
    now: OffsetDateTime,
) -> (i32, String, String) {
    if !settings.status_command {
        let message = crate::tr!(
            "kcal status가 꺼져 있어요. kcal 설정에서 '에이전트용 조회 명령'을 켜세요.",
            "kcal status is off. Turn on 'Status command for agents' in kcal settings."
        );
        return (EXIT_OFF, String::new(), message);
    }
    let text = match std::fs::read_to_string(data.join(FILE_NAME)) {
        Ok(text) => text,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            let message = crate::tr!(
                "아직 측정값이 없어요. kcal 앱을 실행해 첫 조회가 끝나길 기다리세요.",
                "No measurement yet. Start the kcal app and wait for its first check."
            );
            return (EXIT_NO_SNAPSHOT, String::new(), message);
        }
        Err(error) => return unreadable(&error.to_string()),
    };
    let file = match serde_json::from_str::<StatusFile>(&text) {
        Ok(file) if file.schema == SCHEMA => at(file, now),
        Ok(file) => return unreadable(&format!("schema {}", file.schema)),
        Err(error) => return unreadable(&error.to_string()),
    };
    let out = match mode {
        Mode::Json => serde_json::to_string_pretty(&file).unwrap_or_default(),
        Mode::Line => line(&file, now),
    };
    (0, out, String::new())
}

fn unreadable(why: &str) -> (i32, String, String) {
    // 파일 내용은 넣지 않는다(이유만).
    let message = crate::tr!(
        "측정값 파일을 읽지 못했어요({why}). kcal 앱이 다시 쓸 때까지 기다리세요.",
        "Couldn't read the measurement file ({why}). Wait for the kcal app to rewrite it."
    );
    (EXIT_UNREADABLE, String::new(), message)
}

/// statusLine용 한 줄: `claude 5h 42% 7d 12% | codex 5h ~0% | 3m ago`. `~`는 추정, 끝은 가장 오래된 측정의 나이.
fn line(file: &StatusFile, now: OffsetDateTime) -> String {
    let mut parts: Vec<String> = file
        .agents
        .iter()
        .map(|agent| {
            let windows = if agent.windows.is_empty() {
                "-".to_owned()
            } else {
                agent
                    .windows
                    .iter()
                    .map(|w| {
                        let mark = if w.source == Source::Estimated {
                            "~"
                        } else {
                            ""
                        };
                        format!("{} {mark}{:.0}%", w.id, w.used_percent)
                    })
                    .collect::<Vec<_>>()
                    .join(" ")
            };
            format!("{} {windows}", agent.agent)
        })
        .collect();
    let oldest = file
        .agents
        .iter()
        .flat_map(|a| &a.windows)
        .filter_map(|w| w.measured_at)
        .min();
    if let Some(at) = oldest {
        parts.push(age(now - at));
    }
    parts.join(" | ")
}

fn age(elapsed: time::Duration) -> String {
    let minutes = elapsed.whole_minutes().max(0);
    match minutes {
        0..=59 => format!("{minutes}m ago"),
        60..=1439 => format!("{}h ago", minutes / 60),
        _ => format!("{}d ago", minutes / 1440),
    }
}

/// Windows 릴리스 빌드는 GUI 하위 시스템이라 콘솔이 없다. 부모 콘솔에 붙고, 표준 출력이 비어 있으면(리다이렉트 안 함)
/// 그 콘솔(`CONOUT$`)로 잇는다. 파이프로 받는 경우는 이미 있는 핸들을 그대로 쓴다.
#[cfg(windows)]
fn attach_parent_console() {
    use std::os::windows::io::IntoRawHandle;

    type Handle = *mut core::ffi::c_void;
    const ATTACH_PARENT_PROCESS: u32 = u32::MAX;
    const STD_OUTPUT_HANDLE: u32 = -11i32 as u32;
    const STD_ERROR_HANDLE: u32 = -12i32 as u32;
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn AttachConsole(process_id: u32) -> i32;
        fn GetStdHandle(which: u32) -> Handle;
        fn SetStdHandle(which: u32, handle: Handle) -> i32;
    }
    // SAFETY: 인자는 상수이고, 핸들은 이 프로세스가 연 `CONOUT$`를 프로세스 끝까지 쥔다(`into_raw_handle`).
    unsafe {
        if AttachConsole(ATTACH_PARENT_PROCESS) == 0 {
            return;
        }
        for which in [STD_OUTPUT_HANDLE, STD_ERROR_HANDLE] {
            let current = GetStdHandle(which);
            if (current.is_null() || current as isize == -1)
                && let Ok(console) = std::fs::OpenOptions::new().write(true).open("CONOUT$")
            {
                SetStdHandle(which, console.into_raw_handle().cast());
            }
        }
    }
}

#[cfg(not(windows))]
fn attach_parent_console() {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn command_line_quotes_spaced_paths_and_pipes_on_windows_so_powershell_waits() {
        assert_eq!(command_line("/a/kcal", false), "/a/kcal status");
        assert_eq!(command_line("/a b/kcal", false), "\"/a b/kcal\" status");
        assert_eq!(
            command_line(r"C:\Users\Jane Doe\kcal.exe", true),
            r#"& "C:\Users\Jane Doe\kcal.exe" status | Write-Output"#
        );
        assert_eq!(
            command_line(r"C:\kcal\kcal.exe", true),
            r#"& "C:\kcal\kcal.exe" status | Write-Output"#
        );
    }
    use crate::usage::{Agent, Extras, LimitWindow, UsageSource, WindowId};
    use time::macros::datetime;

    const NOW: OffsetDateTime = datetime!(2026-12-12 10:00 UTC);

    fn temp(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("kcal-status-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        dir
    }

    fn usage(agent: Agent, used: f64, resets: OffsetDateTime, passed: bool) -> AgentUsage {
        AgentUsage {
            agent,
            source: Some(UsageSource::Api),
            observed_at: Some(NOW - time::Duration::minutes(3)),
            windows: vec![LimitWindow {
                id: WindowId::FiveHour,
                used_percent: used,
                resets_at: Some(resets),
                reset_passed: passed,
                used: None,
                limit: None,
                group: None,
            }],
            extras: Extras::default(),
            reason: Some("token sk-secret-1234 rejected".into()),
            reason_kind: None,
            checked_at: Some(NOW),
        }
    }

    fn sample() -> (UsageSnapshot, Settings) {
        let snapshot = UsageSnapshot {
            agents: vec![
                usage(Agent::Claude, 42.0, NOW + time::Duration::hours(2), false),
                usage(Agent::Codex, 0.0, NOW - time::Duration::hours(1), true),
                usage(Agent::Kiro, 9.0, NOW + time::Duration::hours(1), false),
            ],
        };
        let settings = Settings {
            enabled_agents: vec![Agent::Claude, Agent::Codex],
            status_command: true,
            ..Settings::default()
        };
        (snapshot, settings)
    }

    #[test]
    fn build_keeps_enabled_agents_and_no_secrets() {
        let (snapshot, settings) = sample();
        let json = serde_json::to_value(build(&snapshot, &settings, NOW)).unwrap();
        assert_eq!(json["schema"], 1);
        assert_eq!(json["generatedAt"], "2026-12-12T10:00:00Z");
        let agents = json["agents"].as_array().unwrap();
        assert_eq!(agents.len(), 2, "꺼진 Kiro는 빠진다");
        let window = &agents[0]["windows"][0];
        assert_eq!(agents[0]["agent"], "claude");
        assert_eq!(window["id"], "5h");
        assert_eq!(window["usedPercent"], 42.0);
        assert_eq!(window["resetsAt"], "2026-12-12T12:00:00Z");
        assert_eq!(window["measuredAt"], "2026-12-12T09:57:00Z");
        assert_eq!(window["source"], "measured");
        assert_eq!(agents[1]["windows"][0]["source"], "estimated");
        let text = json.to_string();
        for forbidden in ["sk-secret", "reason", "token", "/Users", "account"] {
            assert!(!text.contains(forbidden), "{forbidden} leaked: {text}");
        }
    }

    #[test]
    fn write_is_atomic_and_leaves_no_temp_files() {
        let dir = temp("write");
        let (snapshot, settings) = sample();
        let file = build(&snapshot, &settings, NOW);
        write_atomic(&dir, &file).unwrap();
        write_atomic(&dir, &file).unwrap();
        let names: Vec<_> = std::fs::read_dir(&dir)
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .collect();
        assert_eq!(names, [FILE_NAME]);
        let back: StatusFile =
            serde_json::from_str(&std::fs::read_to_string(dir.join(FILE_NAME)).unwrap()).unwrap();
        assert_eq!(back, file);
        remove(&dir).unwrap();
        assert!(!dir.join(FILE_NAME).exists());
        remove(&dir).unwrap();
        let _ = std::fs::remove_dir_all(&dir);
    }

    fn setup(name: &str, enabled: bool) -> (PathBuf, PathBuf) {
        let dir = temp(name);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("settings.json"),
            format!(r#"{{"enabledAgents":["claude"],"language":"en","statusCommand":{enabled}}}"#),
        )
        .unwrap();
        (dir.clone(), dir)
    }

    #[test]
    fn off_prints_guidance_and_exits_nonzero_even_with_a_file() {
        let (config, data) = setup("off", false);
        let (snapshot, settings) = sample();
        write_atomic(&data, &build(&snapshot, &settings, NOW)).unwrap();
        let (code, out, err) = execute(&Mode::Json, &config, &data, NOW);
        assert_eq!((code, out.as_str()), (EXIT_OFF, ""));
        assert!(err.contains("off") && !err.contains('\n'), "{err}");
        let _ = std::fs::remove_dir_all(&config);
    }

    #[test]
    fn missing_settings_file_counts_as_off() {
        let dir = temp("nosettings");
        assert_eq!(execute(&Mode::Json, &dir, &dir, NOW).0, EXIT_OFF);
    }

    #[test]
    fn on_without_snapshot_or_with_broken_snapshot_exits_nonzero() {
        let (config, data) = setup("on-empty", true);
        assert_eq!(
            execute(&Mode::Json, &config, &data, NOW).0,
            EXIT_NO_SNAPSHOT
        );
        std::fs::write(data.join(FILE_NAME), "{ nope token=sk-1").unwrap();
        let (code, _, err) = execute(&Mode::Json, &config, &data, NOW);
        assert_eq!(code, EXIT_UNREADABLE);
        assert!(
            !err.contains("sk-1"),
            "파일 내용을 오류에 넣지 않는다: {err}"
        );
        let _ = std::fs::remove_dir_all(&config);
    }

    #[test]
    fn on_prints_json_and_zeroes_windows_whose_reset_has_passed() {
        let (config, data) = setup("on-json", true);
        let (snapshot, settings) = sample();
        write_atomic(&data, &build(&snapshot, &settings, NOW)).unwrap();
        // 앱이 꺼진 채 3시간이 지났다: Claude 5h는 리셋(2시간 뒤)이 지났다.
        let later = NOW + time::Duration::hours(3);
        let (code, out, err) = execute(&Mode::Json, &config, &data, later);
        assert_eq!((code, err.as_str()), (0, ""));
        let json: serde_json::Value = serde_json::from_str(&out).unwrap();
        let window = &json["agents"][0]["windows"][0];
        assert_eq!(window["usedPercent"], 0.0);
        assert_eq!(window["source"], "estimated");
        assert_eq!(window["measuredAt"], "2026-12-12T09:57:00Z");
        let _ = std::fs::remove_dir_all(&config);
    }

    #[test]
    fn line_is_one_text_line_with_estimates_and_age() {
        let (snapshot, settings) = sample();
        let file = build(&snapshot, &settings, NOW);
        assert_eq!(line(&file, NOW), "claude 5h 42% | codex 5h ~0% | 3m ago");
        assert_eq!(
            line(&file, NOW + time::Duration::hours(5)),
            "claude 5h 42% | codex 5h ~0% | 5h ago"
        );
        let (config, data) = setup("line", true);
        write_atomic(&data, &file).unwrap();
        let (code, out, _) = execute(&Mode::Line, &config, &data, NOW);
        assert_eq!(
            (code, out.as_str()),
            (0, "claude 5h 42% | codex 5h ~0% | 3m ago")
        );
        let _ = std::fs::remove_dir_all(&config);
    }

    #[test]
    fn only_a_leading_status_argument_is_handled() {
        let os = |list: &[&str]| list.iter().map(OsString::from).collect::<Vec<_>>();
        assert_eq!(run_from_args(os(&[])), None);
        assert_eq!(run_from_args(os(&["--minimized"])), None);
        assert_eq!(run_from_args(os(&["status", "--bogus"])), Some(EXIT_USAGE));
    }

    #[test]
    fn app_dirs_follow_tauri_rules() {
        let home = Path::new("/home/me");
        let (config, data) = app_dirs(home, &|_| None);
        if cfg!(target_os = "macos") {
            let want = home.join("Library/Application Support").join(IDENTIFIER);
            assert_eq!((config, data), (want.clone(), want));
        } else if cfg!(windows) {
            assert_eq!(config, data);
        } else {
            assert_eq!(config, home.join(".config").join(IDENTIFIER));
            assert_eq!(data, home.join(".local/share").join(IDENTIFIER));
        }
    }

    #[test]
    fn identifier_matches_tauri_conf() {
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert_eq!(conf["identifier"], IDENTIFIER);
    }
}
