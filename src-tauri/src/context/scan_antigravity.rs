//! Antigravity(`agy`) 시작 컨텍스트 읽기(결정 0034). 확인된 위치만 본다(agy 바이너리 안 문서·changelog):
//! 전역 규칙 `~/.gemini/{GEMINI,AGENTS}.md`와 `~/.gemini/config/` 쪽 같은 이름(심볼릭 링크는 한 번만),
//! 전역 skill `~/.gemini/config/skills/<name>/SKILL.md`, MCP `~/.gemini/config/mcp_config.json`의 `mcpServers`,
//! 작업 폴더 `GEMINI.md`·`AGENTS.md`·`.agents/skills`. hook·플러그인·워크플로는 세지 않는다.

use super::*;

pub fn antigravity(home: &Path, workspace: Option<&Path>, tuning: &Tuning) -> AgentContext {
    let root = paths::antigravity_root(home);
    let config = root.join("config");
    let mut items = Vec::new();
    let mut warnings = Vec::new();

    let mut rule_files = vec![
        root.join("GEMINI.md"),
        root.join("AGENTS.md"),
        config.join("GEMINI.md"),
        config.join("AGENTS.md"),
    ];
    if let Some(w) = workspace {
        rule_files.extend([w.join("GEMINI.md"), w.join("AGENTS.md")]);
    }
    // 같은 파일을 가리키는 링크는 한 번만 실린다(agy changelog).
    let mut seen = HashSet::new();
    for file in rule_files {
        let Some(real) = fsutil::real_file(&file) else {
            continue;
        };
        let bytes = fsutil::file_size(&real).unwrap_or(0);
        if bytes > 0 && seen.insert(real.clone()) {
            items.push(ContextItem::estimated(
                ContextKind::Instructions,
                file_name(&file),
                Some(&real),
                bytes,
                Loading::Startup,
            ));
        }
    }

    let mut skill_places = vec![("global-skills", vec![config.join("skills")])];
    if let Some(w) = workspace {
        skill_places.insert(
            0,
            ("workspace-skills", vec![w.join(".agents").join("skills")]),
        );
    }
    items.extend(named_skill_items(&skill_places));

    // MCP 도구를 시작에 싣는지 미루는지는 문서에서 확인하지 못했다(모름): 시작에 든다고 센다.
    let servers = object(
        read_json(&config.join("mcp_config.json"))
            .as_ref()
            .and_then(|v| v.get("mcpServers")),
    )
    .into_iter()
    .filter(|(_, v)| v.is_object() && v.get("disabled") != Some(&Value::Bool(true)))
    .map(|(name, _)| (name, Loading::Startup))
    .collect();
    mcp_items(servers, &mut items, &mut warnings);

    AgentContext::new(Agent::Antigravity, items, warnings, tuning.bytes_per_token)
}
