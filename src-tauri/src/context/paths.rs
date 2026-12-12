//! 에이전트 설정 폴더 해석의 유일한 곳. 다른 모듈은 홈에서 `.claude`·`.codex`를 직접 만들지 않는다.
//!
//! 기본은 홈(`%USERPROFILE%`) 아래 `.claude`·`.claude.json`·`.codex`·`.kiro`(docs/platform/README.md).
//! `CLAUDE_CONFIG_DIR`·`CODEX_HOME`이나 설정 화면의 폴더 칸이 있으면 그 폴더가 대신한다(0035).
//! 폴더 안 구조(`skills/`, `rules/` 등)는 OS와 상관없이 같아서 각 스캔 모듈이 붙인다.

use std::ffi::OsString;
use std::path::{Component, Path, PathBuf};
use std::sync::RwLock;

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Overrides {
    pub claude: Option<PathBuf>,
    pub codex: Option<PathBuf>,
}

/// 앱 시작·설정 저장 때 `apply`가 채운다. 비어 있으면(테스트 포함) 기본 위치.
static OVERRIDES: RwLock<Overrides> = RwLock::new(Overrides {
    claude: None,
    codex: None,
});

/// 쓸 수 있는 폴더인가: `~` 풀이 뒤 절대 경로, `..` 없음, 존재하는 폴더. 홈 밖은 허용한다
/// (Claude Code·Codex 본체가 어디든 허용하고, kcal은 읽기만 한다).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum DirError {
    NotAbsolute,
    ParentDir,
    NotFound,
    NotFolder,
}

pub fn normalize_dir(raw: &str, home: Option<&Path>) -> Result<PathBuf, DirError> {
    let raw = raw.trim();
    let path = match (
        raw.strip_prefix("~/").or_else(|| raw.strip_prefix("~\\")),
        home,
    ) {
        (Some(rest), Some(home)) => home.join(rest),
        _ if raw == "~" => home.map(Path::to_path_buf).unwrap_or_default(),
        _ => PathBuf::from(raw),
    };
    if !path.is_absolute() {
        return Err(DirError::NotAbsolute);
    }
    if path.components().any(|c| c == Component::ParentDir) {
        return Err(DirError::ParentDir);
    }
    match std::fs::metadata(&path) {
        Ok(m) if m.is_dir() => Ok(path),
        Ok(_) => Err(DirError::NotFolder),
        Err(_) => Err(DirError::NotFound),
    }
}

/// 설정 칸이 env보다 먼저. 칸이 비었거나 틀리면(폴더가 지워짐) env, 그것도 틀리면 `None`(기본 위치).
pub fn resolve(
    setting: Option<&str>,
    env: Option<OsString>,
    home: Option<&Path>,
) -> Option<PathBuf> {
    let ok = |raw: &str| normalize_dir(raw, home).ok();
    setting
        .filter(|s| !s.trim().is_empty())
        .and_then(ok)
        .or_else(|| env.and_then(|v| v.to_str().and_then(ok)))
}

impl Overrides {
    pub fn resolve(
        claude_setting: Option<&str>,
        codex_setting: Option<&str>,
        env: impl Fn(&str) -> Option<OsString>,
        home: Option<&Path>,
    ) -> Self {
        Self {
            claude: resolve(claude_setting, env("CLAUDE_CONFIG_DIR"), home),
            codex: resolve(codex_setting, env("CODEX_HOME"), home),
        }
    }
}

pub fn apply(overrides: Overrides) {
    if let Ok(mut guard) = OVERRIDES.write() {
        *guard = overrides;
    }
}

fn current() -> Overrides {
    OVERRIDES.read().map(|g| g.clone()).unwrap_or_default()
}

/// 재지정된 Claude 폴더. macOS Keychain 항목이 폴더마다 달라 기본 항목을 못 쓰는 판단에 쓴다.
#[cfg(target_os = "macos")]
pub fn claude_override() -> Option<PathBuf> {
    current().claude
}

pub fn claude_root(home: &Path) -> PathBuf {
    current().claude.unwrap_or_else(|| home.join(".claude"))
}

/// Claude Code 상태 파일: user·local scope MCP 서버, 프로젝트별 승인.
/// 재지정하면 그 폴더 안의 `.claude.json`(공식 문서: mcp-quickstart).
pub fn claude_state_file(home: &Path) -> PathBuf {
    match current().claude {
        Some(dir) => dir.join(".claude.json"),
        None => home.join(".claude.json"),
    }
}

pub fn codex_root(home: &Path) -> PathBuf {
    current().codex.unwrap_or_else(|| home.join(".codex"))
}

pub fn kiro_root(home: &Path) -> PathBuf {
    home.join(".kiro")
}

/// Antigravity(`agy`) 루트. 기록은 `antigravity-cli/`, 전역 설정은 `config/` 아래(결정 0034).
pub fn antigravity_root(home: &Path) -> PathBuf {
    home.join(".gemini")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("kcal-paths-{name}-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn unset_means_default_locations() {
        let o = Overrides::resolve(None, None, |_| None, None);
        assert_eq!(o, Overrides::default());
        // 전역이 비어 있으면 홈 아래 기본 이름.
        let home = Path::new("/h");
        assert_eq!(claude_root(home), home.join(".claude"));
        assert_eq!(claude_state_file(home), home.join(".claude.json"));
        assert_eq!(codex_root(home), home.join(".codex"));
    }

    #[test]
    fn env_is_used_and_setting_wins_over_env() {
        let (a, b) = (dir("env-a"), dir("env-b"));
        let env = |k: &str| match k {
            "CLAUDE_CONFIG_DIR" => Some(a.clone().into_os_string()),
            "CODEX_HOME" => Some(b.clone().into_os_string()),
            _ => None,
        };
        let o = Overrides::resolve(None, None, env, None);
        assert_eq!((o.claude.as_ref(), o.codex.as_ref()), (Some(&a), Some(&b)));
        let o = Overrides::resolve(b.to_str(), a.to_str(), env, None);
        assert_eq!((o.claude.as_ref(), o.codex.as_ref()), (Some(&b), Some(&a)));
    }

    #[test]
    fn invalid_values_fall_back() {
        let a = dir("fallback");
        let file = a.join("f");
        std::fs::write(&file, "").unwrap();
        for bad in [
            "relative/dir",
            "/nonexistent-kcal-dir",
            file.to_str().unwrap(),
        ] {
            assert!(normalize_dir(bad, None).is_err(), "{bad}");
        }
        let dotdot = format!("{}/../x", a.display());
        assert!(normalize_dir(&dotdot, None).is_err());
        // 틀린 설정 칸은 env로, env도 틀리면 기본.
        let env = |_: &str| Some(a.clone().into_os_string());
        assert_eq!(
            resolve(Some("/nonexistent-kcal-dir"), env(""), None),
            Some(a.clone())
        );
        assert_eq!(resolve(Some("/nonexistent-kcal-dir"), None, None), None);
        assert_eq!(resolve(None, Some("rel".into()), None), None);
    }

    #[test]
    fn tilde_expands_to_home() {
        let home = dir("tilde");
        std::fs::create_dir_all(home.join(".claude-work")).unwrap();
        assert_eq!(
            normalize_dir("~/.claude-work", Some(&home)).unwrap(),
            home.join(".claude-work")
        );
    }

    /// 전역 `OVERRIDES`를 바꾸므로 다른 테스트와 같이 돌리지 않는다(`-- --ignored --exact`).
    /// 실행: `CLAUDE_CONFIG_DIR=<복사본 폴더> cargo test -- --ignored --nocapture --exact context::paths::tests::reads_real_files_through_overrides`
    #[test]
    #[ignore = "전역 경로 재지정을 바꾼다; CLAUDE_CONFIG_DIR가 가리키는 폴더를 읽는다"]
    fn reads_real_files_through_overrides() {
        let empty_home = dir("real-home");
        let codex = dir("real-codex");
        std::fs::create_dir_all(codex.join("sessions")).unwrap();
        std::fs::write(codex.join("sessions/rollout-x.jsonl"), "{}\n").unwrap();
        let before = crate::metrics::claude::log_files(&empty_home, 0.0, 10_000).len();
        assert_eq!(crate::rate::codex::rollout_files(&empty_home).len(), 0);
        apply(Overrides::resolve(
            None,
            codex.to_str(),
            |k| std::env::var_os(k),
            Some(&empty_home),
        ));
        let claude = crate::metrics::claude::log_files(&empty_home, 0.0, 10_000);
        let rollouts = crate::rate::codex::rollout_files(&empty_home);
        println!("PATHS claude_root={:?}", claude_root(&empty_home));
        println!("PATHS claude files: before={before} after={}", claude.len());
        println!("PATHS codex rollouts={}", rollouts.len());
        apply(Overrides::default());
        assert_eq!(rollouts.len(), 1);
        assert!(
            claude.len() > before,
            "CLAUDE_CONFIG_DIR 폴더에서 기록이 안 읽혔다"
        );
    }
}
