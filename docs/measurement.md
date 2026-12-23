# What kcal measures

[README](../README.md) · [한국어](measurement.ko.md)

## What you see

Click the menu bar icon and you see, per agent: how much of your 5-hour and weekly limit is left and when it resets, how many tokens the agent loads at startup (system prompt, tools, MCP servers, memory files, skills), and which of those you could turn off to get limit back. kcal runs locally and has no kcal account. In short:

- Limit left and reset time come from each provider's usage endpoint, with local logs as a fallback.
- Claude Code's startup context is measured from the request it actually sent; instruction files, rules and skills are estimated from file size.
- Estimated values are marked `~`.

## How each number is obtained

| Number                                                         | How it is obtained                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Limit left (5-hour, weekly, monthly) and reset time            | **Measured.** Read from each provider's usage endpoint; falls back to local logs when that request fails.                                                                                                                                                                                                                                                          |
| Startup context (Claude Code)                                  | **Measured.** System prompt, built-in tools and MCP tool definitions, taken from the request Claude Code actually sent (bytes ÷ 4 ≈ tokens). Needs Claude Code 2.1.300 or newer and at least one Claude Code session on this Mac. Before the first session, or if no recent session reported the size, kcal counts only files and marks the total "estimate only". |
| Instruction files, rules, skills, agent definitions            | **Estimated.** File size ÷ 4. Hooks are counted, not sized.                                                                                                                                                                                                                                                                                                        |
| Requests per window, cache hit rate                            | **Measured** from your session logs.                                                                                                                                                                                                                                                                                                                               |
| Tokens per 1% of the limit, share of the limit a setting costs | **Estimated** from your logs, shown with a `~`. Shows "No history yet" or "Collecting data" until there is enough history.                                                                                                                                                                                                                                         |
| Kiro credits per question                                      | **Measured** from Kiro session logs.                                                                                                                                                                                                                                                                                                                               |

The popover marks estimated values with `~` and lets you hover one to see how it was measured. When data is missing, kcal says so, and once a reset time passes it shows the window as reset until the next check.

## Changing your config

Beyond reading, kcal can switch off a Claude, Codex or Kiro plugin, or a Codex or Kiro MCP server, for you under **Checks → Diagnose**. For Claude Code MCP servers it only shows how to turn them off in `/mcp`, because Claude rewrites `~/.claude.json` while running. It can also add a `paths:` line to a rule file's front matter, so the rule loads only for matching files, or move a rule into a skill. It shows the exact line it will change, backs the file up next to the original (`<name>.kcal-<UTC time>.bak`), and has an Undo button. Undo works only while the file is as kcal left it: if you or your agent edited it afterwards, even on another line, kcal refuses and shows the `cp` command to restore the backup yourself. It changes nothing until you confirm. (`src-tauri/src/coach/switches.rs`, `scope.rs`, `checks/rules_apply.rs`)

The Claude tab can stop old idle sessions after confirmation (macOS); unsent input is lost, and conversations continue with `claude --resume`.

## When Diagnose suggests turning something off

Diagnose suggests turning something off only when your last 30 days of Claude Code history, at least 10 sessions, show it was never used. With less history it says it can't tell and suggests nothing. kcal can't see how often you use a Codex or Kiro plugin or MCP server, so it never suggests turning those off; you can still turn them off yourself. Plugins used in 1–3 projects get a "Turn on only where used" option, but only after at least 3 uses in those 30 days (and the 10 sessions). Each row shows the count, the sessions it was counted from, and when and where it was last used, all counted by kcal from your Claude session logs. The 30 days, 10 sessions and 3 uses are settings.

## Antigravity

Antigravity shows the limit left (via your `agy` CLI), daily request counts and the hourly chart from its local conversation list, and its startup rules, skills and MCP servers; no token counts or checks yet.

## An example: 20.6K tokens before the first message

**In the author's setup, Claude Code loaded 20.6K tokens before the first message: 5% of Opus 5.5's 400K-token context window. About 79% of that (16.2K) came from what the author added: 45 skills (8.8K), 6 memory files (4.5K), MCP server instructions and tools (2.3K), 4 custom agents (0.6K). Claude Code's own system prompt and tools were 4.4K.** kcal shows the same split for your setup and points at what you could switch off. <sub>Measured with `/context` in Claude Code 2.1.332 on 2026-11-25. Your numbers will differ.</sub>

## Is the startup number exact?

Not always. System prompt, built-in tools and MCP tool definitions are measured from the request Claude Code sent (Claude Code 2.1.300 or newer). Instruction files, rules, skills and agent definitions are file size, so the total is partly an estimate. Tokens are bytes ÷ 4, not a real tokenizer. kcal puts `~` in front of the total when any startup item is estimated, and the tooltip says which kind it is.

## Idle cost

It's a Tauri app (Rust + the system WebView: WebKit on macOS, WebView2 on Windows), not Electron. One run, release build, no agents set up, idle for 5 minutes on an Apple M5 Mac: the main process used 0.02 s of CPU time; its memory footprint was 24 MB, plus about 40 MB for the WebKit processes that draw the popover (their CPU time is not in the 0.02 s). Activity Monitor's RSS counts shared pages and showed about 91 MB for the main process alone. With agents set up it also checks your limits on a timer; that case is not measured yet.
