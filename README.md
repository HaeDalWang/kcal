<p align="right"><a href="README.ko.md">한국어</a></p>

<p align="center"><img src="docs/assets/icon-512.png" alt="" width="112"></p>

<h1 align="center">kcal</h1>

<p align="center"><b>A macOS menu bar and Windows tray app for Claude Code, Codex, Kiro and Antigravity: see what your agent loads before you type, and how much usage limit is left.</b><br/>Local only. Changes your agent config only after you confirm, with a backup and Undo.</p>

<p align="center">
  <img src="docs/assets/demo.gif" alt="kcal demo with demo data: the menu bar popover shows usage limit left and startup context for Claude, Codex and Kiro; the Claude tab shows recent 5-hour window bars (hovering a bar shows its start time and usage) and running sessions, with a confirm dialog before stopping idle ones; then Settings, the dashboard Usage tab with why the limit burned, and Checks, where Optimize shows the exact line to fix and Diagnose turns a plugin off showing the line it changes, then Undo puts it back" width="720">
  <br/><sub>Demo data. kcal shows numbers from your own sessions.</sub>
</p>

**In the author's setup, Claude Code loaded 20.6K tokens before the first message: 5% of Opus 5.5's 400K-token context window. About 79% of that (16.2K) came from what the author added: 45 skills (8.8K), 6 memory files (4.5K), MCP server instructions and tools (2.3K), 4 custom agents (0.6K). Claude Code's own system prompt and tools were 4.4K.** kcal shows the same split for your setup and points at what you could switch off. <sub>Measured with `/context` in Claude Code 2.1.332 on 2026-11-25. Your numbers will differ.</sub>

[CodexBar](https://github.com/steipete/CodexBar) shows usage limits for many AI coding providers, [ccusage](https://github.com/ccusage/ccusage) reads token usage from local logs, and Claude Code's `/context` shows how the context window is used in the current session. kcal puts the limit left and the startup context for Claude Code, Codex and Kiro in one menu bar popover, and suggests what to switch off. Antigravity shows the limit left (via your `agy` CLI), daily request counts and the hourly chart from its local conversation list, and its startup rules, skills and MCP servers; no token counts or checks yet. Not affiliated with Anthropic, OpenAI, AWS or Google.

## Install

You need macOS or Windows x64 and Claude Code. For Windows, see [below](#windows-x64). With a Claude Pro or Max login you see your limit left and the startup context; with an API key, Bedrock or Vertex you see the startup context only. Codex and Kiro are optional. Details and what I have not tested: [Requirements](#requirements). On macOS, one line:

```sh
curl -fsSL https://raw.githubusercontent.com/HaeDalWang/kcal/main/install.sh | sh
```

The script downloads the latest release, checks its SHA-256, installs `kcal.app` to `/Applications` (or `~/Applications` if that isn't writable, no sudo), and opens it. Run it again to update, or use the in-app updater below. Read [`install.sh`](install.sh) first if you like; it is short.

**What you will see.** kcal has no Dock icon and no window. The first launch opens the popover once under its menu bar icon; after that, click the icon. If you don't see it, your menu bar may be full or behind the notch: quit another menu bar app. kcal turns on the agents it finds (Claude Code, Codex, Kiro, Antigravity); if it finds none, it turns on Claude only. It only reads until you confirm a change.

**Updates.** In Settings, _Update mode_ is _Automatic_ by default: kcal downloads and installs a new version by itself and applies it after a restart ("Restart now" in the popover or Settings). Switch to _Manual_ and the popover menu only shows "vX available · Install"; nothing is installed until you click. A mode already saved by an earlier version stays as it is. kcal asks GitHub for the latest release's `latest.json` at launch and then every 24 hours (Settings → Tuning → "Check for updates every"); **Check now** does it on demand. A download is installed only if its signature matches the key built into the app. Releases before the updater existed have no updater: install once with the line above. Whether the updater can replace this unsigned macOS app on a clean Mac is not verified yet; if an update fails, the installed version stays and you can run the line above again ([decision 0032](docs/decisions/0032-auto-update.md)).

<details>
<summary>Keychain prompt, sign-in, and why the app is unsigned</summary>

**Keychain and sign-in.** The first limit check reads your Claude Code login from the macOS Keychain ([what is sent](#privacy-and-what-it-reads)). If macOS asks, the prompt names `security`, not kcal: click Allow. Whether it asks on a clean Mac is listed under [Not yet tested](#not-yet-tested). If you aren't signed in to Claude Code, the popover tells you to run `claude` and sign in, and shows no Claude limit. Startup context doesn't need the sign-in, but before your first Claude Code session it is an estimate only.

**kcal is not signed or notarized by Apple.** There is no Apple Developer account behind it, so the app is ad-hoc signed only (signed without a developer certificate). What that means:

- The one-line install downloads with `curl`, which does not set the quarantine flag. The script also removes that flag from `kcal.app` itself (the `xattr -dr com.apple.quarantine` line in [`install.sh`](install.sh)). That is why macOS shows no Gatekeeper prompt: no flag is set, not because Apple checked the app. macOS may change the `curl` behavior; see [Not yet tested](#not-yet-tested) and [decision 0020](docs/decisions/0020-unsigned-macos-release.md) (English summary at the top).
- If you download `kcal-macos-universal.dmg` from [Releases](https://github.com/HaeDalWang/kcal/releases/latest) in a browser, macOS blocks the first launch. Try to open it once, then go to **System Settings → Privacy & Security → Open Anyway**. Use the same step if a prompt ever appears after the script install.
- The SHA-256 check catches corrupted downloads. It does not prove who built the file. If that matters to you, [build from source](CONTRIBUTING.md).
- The fix for all of this is a paid Apple Developer ID and notarization, which kcal does not have.

</details>

### Windows (x64)

Download [kcal-windows-x64-setup.exe](https://github.com/HaeDalWang/kcal/releases/latest/download/kcal-windows-x64-setup.exe) from the latest release and run it. The installer is **unsigned**. If SmartScreen shows **Windows protected your PC**, choose **More info → Run anyway**. Your organization's policy may block this option.

- **What it reads:** Claude login from `%USERPROFILE%\.claude\.credentials.json` (no Keychain); Codex login from `%USERPROFILE%\.codex\auth.json`; session logs and config under `%USERPROFILE%\.claude`, `%USERPROFILE%\.codex`, `%USERPROFILE%\.kiro`, plus `%USERPROFILE%\.claude.json` and `%USERPROFILE%\.agents\skills`. It also reads project instruction/config files; see [the privacy table](docs/privacy.md). Kiro limits use your installed `kiro-cli`. If present, the optional fallback log is `%USERPROFILE%\.local\share\agent-usage-audit\data\claude-ratelimits.jsonl`.
- **Settings:** `%APPDATA%\io.github.haedalwang.kcal\settings.json`. kcal's other saved data is in the same folder. `%USERPROFILE%` is your home folder; `%APPDATA%` is Windows' roaming application-data folder. Paste either path in File Explorer's address bar.
- **Tray:** open the hidden-icons overflow (**^**) on the taskbar, then drag kcal's icon onto the visible tray to pin it. Click it to open the popover.
- **Start at login:** Open **Settings → Start at login** and turn the switch on (OFF by default). Turn it off to remove the registration. Fallback: press **Win+R**, enter `shell:startup`, and add a shortcut to the installed app; remove that shortcut to stop it.
- **Remove:** turn off **Settings → Start at login**, quit kcal, then **Settings → Apps → Installed apps → kcal → Uninstall**. To remove saved data too, delete the settings folder above; remove any startup shortcut. Confirmed agent edits and their backups stay beside the original files; use Undo before uninstalling if wanted.

A development build ran on one Windows 11 PC (tray, tooltip, popover). The released NSIS install/uninstall flow, light mode and positioning across monitors with different scaling have **not been tested**.

### Linux (experimental)

Build from source (`pnpm tauri:build`; needs the [Tauri Linux libraries](https://v2.tauri.app/start/prerequisites/#linux)). Linux has no tray click events, so there is no popover: use the tray menu's **Open dashboard**. GNOME needs an AppIndicator extension to show the tray icon. No installer or auto-update yet, and I have not run it on a real Linux desktop (CI only compiles and tests it).

## What it measures

Click the menu bar icon and you see, per agent: how much of your 5-hour and weekly limit is left and when it resets, how many tokens the agent loads at startup (system prompt, tools, MCP servers, memory files, skills), and which of those you could turn off to get limit back. kcal runs locally and has no kcal account. In short:

- Limit left and reset time come from each provider's usage endpoint, with local logs as a fallback.
- Claude Code's startup context is measured from the request it actually sent; instruction files, rules and skills are estimated from file size.
- Estimated values are marked `~`.

| Number                                                         | How it is obtained                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Limit left (5-hour, weekly, monthly) and reset time            | **Measured.** Read from each provider's usage endpoint; falls back to local logs when that request fails.                                                                                                                                                                                                                                                          |
| Startup context (Claude Code)                                  | **Measured.** System prompt, built-in tools and MCP tool definitions, taken from the request Claude Code actually sent (bytes ÷ 4 ≈ tokens). Needs Claude Code 2.1.300 or newer and at least one Claude Code session on this Mac. Before the first session, or if no recent session reported the size, kcal counts only files and marks the total "estimate only". |
| Instruction files, rules, skills, agent definitions            | **Estimated.** File size ÷ 4. Hooks are counted, not sized.                                                                                                                                                                                                                                                                                                        |
| Requests per window, cache hit rate                            | **Measured** from your session logs.                                                                                                                                                                                                                                                                                                                               |
| Tokens per 1% of the limit, share of the limit a setting costs | **Estimated** from your logs, shown with a `~`. Shows "No history yet" or "Collecting data" until there is enough history.                                                                                                                                                                                                                                         |
| Kiro credits per question                                      | **Measured** from Kiro session logs.                                                                                                                                                                                                                                                                                                                               |

The popover marks estimated values with `~` and lets you hover one to see how it was measured. When data is missing, kcal says so, and once a reset time passes it shows the window as reset until the next check.

Beyond reading, kcal can switch off a Claude, Codex or Kiro plugin, or a Codex or Kiro MCP server, for you under **Checks → Diagnose**. For Claude Code MCP servers it only shows how to turn them off in `/mcp`, because Claude rewrites `~/.claude.json` while running. It can also add a `paths:` line to a rule file's front matter, so the rule loads only for matching files, or move a rule into a skill. It shows the exact line it will change, backs the file up next to the original (`<name>.kcal-<UTC time>.bak`), and has an Undo button. Undo works only while the file is as kcal left it: if you or your agent edited it afterwards, even on another line, kcal refuses and shows the `cp` command to restore the backup yourself. It changes nothing until you confirm. (`src-tauri/src/coach/switches.rs`, `scope.rs`, `checks/rules_apply.rs`)

The Claude tab can stop old idle sessions after confirmation (macOS); unsent input is lost, and conversations continue with `claude --resume`.

Diagnose suggests turning something off only when your last 30 days of Claude Code history, at least 10 sessions, show it was never used. With less history it says it can't tell and suggests nothing. kcal can't see how often you use a Codex or Kiro plugin or MCP server, so it never suggests turning those off; you can still turn them off yourself. Plugins used in 1–3 projects get a "Turn on only where used" option, but only after at least 3 uses in those 30 days (and the 10 sessions). Each row shows the count, the sessions it was counted from, and when and where it was last used, all counted by kcal from your Claude session logs. The 30 days, 10 sessions and 3 uses are settings.

## For agents

Turn on **Status command for agents** in Settings, then an agent can read the limits kcal last computed from a shell (no GUI starts):

- macOS: `/Applications/kcal.app/Contents/MacOS/kcal status` (JSON) or `... status --line` (one line). Windows (PowerShell): `& "$env:LOCALAPPDATA\kcal\kcal.exe" status | Write-Output` for the default per-user install (Settings shows your exact path). Keep the `| Write-Output`: kcal.exe is a GUI app, so without a pipe PowerShell does not wait for it and the output and exit code are lost. cmd does not wait either.
- If it is off the command prints one line and exits 2; `measuredAt` in the output shows how old a value is.
- **Pick where to delegate:** `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15` prints one line whose first word is the answer (`claude`, `kiro`, or `none`), then the numbers behind it. Add `--json` for the chosen agent and the excluded agents with reasons. It reads only the same snapshot (no limit API, no other CLI). It compares weekly use against time elapsed (Kiro: monthly), skips agents with fewer than `--min-left` credits left, a 5-hour window at or above `--max-5h`, a failed check, or a value older than `--max-age` minutes (default 30), and answers `none` when two or more candidates all lead by more than `--max-lead` points. Exit codes as for `status`: 2 off, 3 no snapshot, 4 unreadable, 64 bad argument. Details: [0036](docs/decisions/0036-status-command.md).
- **A short `kcal` command (optional, yours to run and undo).** kcal never edits your PATH. macOS: `ln -s "/Applications/kcal.app/Contents/MacOS/kcal" ~/.local/bin/kcal` (undo: `rm ~/.local/bin/kcal`; `~/.local/bin` must be on your PATH). Windows (PowerShell): add `function kcal { & "$env:LOCALAPPDATA\kcal\kcal.exe" @args | Write-Output }` to `$PROFILE` (undo: delete that line). The pipe is needed for the reason above.
- One line to paste into an agent rules file (`AGENTS.md`, `CLAUDE.md`): ``Before delegating, run `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15`; the first word is where to send it.`` Choose the thresholds yourself; kcal does not fix them.
- Claude Code statusLine: `{"statusLine": {"type": "command", "command": "/Applications/kcal.app/Contents/MacOS/kcal status --line"}}` in `~/.claude/settings.json`.

## Privacy and what it reads

There is no telemetry, no analytics, and no kcal server. In short:

- Your Claude Code login token goes only to `api.anthropic.com` (Codex: `chatgpt.com`, only if enabled), to ask for your limit. It is not stored or refreshed. By default this check runs every 5 minutes while the app is running.
- The update check asks `github.com` for the latest release's `latest.json` at launch and every 24 hours by default. The request carries no kcal-specific identifier (GitHub sees your IP address and the updater's generic user agent). A new version is downloaded automatically by default, or only when you click Install if you switch Update mode to Manual.
- Session logs, agent config and project files are read on your computer; kcal keeps sizes, names and counts, not message text.
- To discover claude.ai connectors and show manual off steps, kcal runs `claude mcp list` from your home folder at most once per startup-context remeasure interval (10 minutes by default). Claude Code may contact connector services and start configured MCP servers for health checks. kcal uses its HTTP timeout setting and never writes connector settings.
- The one other upload is the Claude handoff button, only when you press it: one instruction file goes to Anthropic through your own Claude Code.
- kcal writes its own settings folder and, only when you confirm, config edits with `.bak` backups and Undo.

The full table of what kcal reads, sends and writes, with the source file and function for each row, the network schedule, and a grep to check it yourself: [docs/privacy.md](docs/privacy.md).

## Requirements

- macOS. Built as a universal binary (arm64 and x86_64). The app's declared minimum is macOS 10.13 (Tauri's default).
- [Claude Code](https://code.claude.com) signed in with a Claude Pro or Max account (limits exist only for subscription plans). With an API key, Bedrock or Vertex you still get startup context, but no limit.
- Codex CLI, Kiro CLI and Antigravity CLI (`agy`, signed in) are optional. kcal shows only the agents you enable in Settings, and enables the ones it finds on first run.
- A custom `CLAUDE_CONFIG_DIR` or `CODEX_HOME` is read from the environment or from Settings > Agent folders. On macOS, set it in Settings: an app opened from Finder does not receive your shell variables.
- Windows x64: unsigned NSIS installer; see [Windows](#windows-x64) for installation and limitations.

### Not yet tested

- Hardware and macOS: I developed and ran it on macOS 27 on Apple Silicon only. I have not run it on an Intel Mac, and I have not tested anything older than the dev Mac, including the declared minimum.
- Keychain prompt: on the one Mac I tried, macOS did not ask, because Claude Code stored the login item with the same `/usr/bin/security` tool kcal uses. I have not confirmed this on a clean Mac.
- Gatekeeper: I saw on one Mac on 2026-11-11 that `curl` does not set the quarantine flag. I have not confirmed it on a clean Mac, and macOS may change it.

## FAQ

**Is it safe to run an unsigned app?**
It is as safe as the source you can read: this repository, built by [`release.yml`](.github/workflows/release.yml) on GitHub. Unsigned means Apple has not vetted it and I can't prove authorship with a certificate. If you'd rather not trust that, read the [privacy table](docs/privacy.md), grep the source, or build it yourself.

**Does it send my data anywhere?**
Your sessions, prompts and config contents are not uploaded by kcal. The only network calls are the usage endpoints, the update check on GitHub, and the Claude handoff button if you press it. See [the privacy table](docs/privacy.md).

**Why does it need my token?**
Your limit left lives behind the same usage endpoint Claude Code uses, and that endpoint needs your login. kcal reads the token from the macOS Keychain or the Windows credentials file, uses it for that one request, and never refreshes or saves it. If the login read or the usage request fails (for example you deny the Keychain prompt), kcal shows no limit for Claude.

**Is the startup number exact?**
Not always. System prompt, built-in tools and MCP tool definitions are measured from the request Claude Code sent (Claude Code 2.1.300 or newer). Instruction files, rules, skills and agent definitions are file size, so the total is partly an estimate. Tokens are bytes ÷ 4, not a real tokenizer. kcal puts `~` in front of the total when any startup item is estimated, and the tooltip says which kind it is.

**Does it work without Codex or Kiro?**
Yes. Claude Code alone is enough. The other tabs only appear for agents you enable.

**How heavy is it?**
It's a Tauri app (Rust + the system WebView: WebKit on macOS, WebView2 on Windows), not Electron. One run, release build, no agents set up, idle for 5 minutes on an Apple M5 Mac: the main process used 0.02 s of CPU time; its memory footprint was 24 MB, plus about 40 MB for the WebKit processes that draw the popover (their CPU time is not in the 0.02 s). Activity Monitor's RSS counts shared pages and showed about 91 MB for the main process alone. With agents set up it also checks your limits on a timer; that case is not measured yet.

**Does it start at login?**
Open **Settings → Start at login** and turn it on. It is OFF by default; the switch reads the OS registration and turning it off removes it. On macOS the current app path is saved, so turn it off before moving or deleting the app, then turn it on again after moving.
Fallback: on macOS use **System Settings → General → Login Items → Open at Login → +** and pick kcal.app; on Windows use [the Startup folder](#windows-x64). Remove manual entries separately to avoid duplicate starts.

**What about Windows and Linux?**
Windows x64: see [installation and limitations](#windows-x64). Linux: experimental, see [Linux](#linux-experimental).

**How do I uninstall?**

For Windows, see [Remove](#windows-x64). On macOS:

```sh
rm -rf /Applications/kcal.app "$HOME/Applications/kcal.app" \
  "$HOME/Library/Application Support/io.github.haedalwang.kcal" \
  "$HOME/Library/WebKit/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/kcal" "$HOME/Library/WebKit/kcal"
```

This does not remove the `*.kcal-<time>.bak` backups kcal made next to your agent config, or skills it created. Use Undo in kcal first if you want those changes reverted, including a `<project>/.claude/settings.local.json` kcal created.

## Contributing

Dev setup, commands, project layout and design decisions are in [CONTRIBUTING.md](CONTRIBUTING.md). Decision records are in [`docs/decisions/`](docs/decisions/) (Korean).

## License

[MIT](LICENSE)

Claude, OpenAI Codex and Kiro names and marks belong to Anthropic, OpenAI and Amazon. kcal shows them only to label whose usage you are looking at and is not affiliated with them. The mark outlines come from [CodexBar](https://github.com/steipete/CodexBar) (MIT).
