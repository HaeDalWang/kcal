<p align="right"><a href="README.ko.md">한국어</a></p>

<p align="center"><img src="docs/assets/icon-512.png" alt="" width="112"></p>

<h1 align="center">kcal</h1>

<p align="center"><b>See in your menu bar what your agent loads before you type, and how much usage limit is left.</b><br/>Claude Code · Codex · Kiro · Antigravity / macOS · Windows<br/>Everything runs locally, and your config changes only after you confirm.</p>

<a id="install"></a>

```sh
curl -fsSL https://raw.githubusercontent.com/HaeDalWang/kcal/main/install.sh | sh
```

<a id="windows-x64"></a>Windows x64: download and run [kcal-windows-x64-setup.exe](https://github.com/HaeDalWang/kcal/releases/latest/download/kcal-windows-x64-setup.exe). The line above is for macOS.

**What you will see.** kcal has no Dock icon and no window. The first launch opens the popover once under its menu bar icon; after that, click the icon.

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/limits-dark.webp">
        <img src="docs/assets/features/limits-light.webp" width="100%" alt="The kcal menu bar popover showing how much of the 5-hour and weekly limit is left, with the reset times">
      </picture>
      <br><b>Limit left</b>: The 5-hour, weekly and monthly limits of Claude, Codex and Kiro, with reset times, right in the menu bar.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/context-dark.webp">
        <img src="docs/assets/features/context-light.webp" width="100%" alt="The startup context list: system prompt and tools, instruction files, skills and MCP servers, each with a token count">
      </picture>
      <br><b>Startup context</b>: What takes how many tokens before your first message, item by item, for Claude Code, Codex and Kiro.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/diagnose-dark.webp">
        <img src="docs/assets/features/diagnose-light.webp" width="100%" alt="Diagnose turning a plugin off: the changed line is shown, the change is confirmed, then Undo puts it back">
      </picture>
      <br><b>Diagnose: turn off and undo</b>: Turn off plugins you don't use. kcal shows the line it will change, backs the file up, and lets you undo.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/optimize-dark.webp">
        <img src="docs/assets/features/optimize-light.webp" width="100%" alt="Optimize fixing a setting: Fix, the exact line that will change, a confirmation, then the done message">
      </picture>
      <br><b>Optimize</b>: Cards point at Claude Code, Codex and Kiro settings worth changing. For Claude Code, kcal can apply a fix after you confirm the exact line.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/burn-dark.webp">
        <img src="docs/assets/features/burn-light.webp" width="100%" alt="The weekly summary comparing the last 7 days with the 7 before: input per request, automated runs and share by model">
      </picture>
      <br><b>Why the limit burned</b>: The last 7 days against the 7 before, including the share of automated runs and of each model.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/usage-dark.webp">
        <img src="docs/assets/features/usage-light.webp" width="100%" alt="The dashboard Usage tab: a day picked from the last week, with its usage rings and hourly request chart">
      </picture>
      <br><b>Daily usage</b>: Pick a day and an agent to see how much you used and which hours were busy.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/sessions-dark.webp">
        <img src="docs/assets/features/sessions-light.webp" width="100%" alt="The Claude tab's running sessions, with a button to stop the idle ones and a confirmation before stopping">
      </picture>
      <br><b>Stop idle sessions</b>: End Claude sessions idle for more than 24 hours (the default) at once, after you confirm (macOS).
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/features/menubar-dark.webp">
        <img src="docs/assets/features/menubar-light.webp" width="100%" alt="The Menu bar page in Settings: switching the icon between bars, remaining percent and icon only changes the preview">
      </picture>
      <br><b>Menu bar icon</b>: Show bars per agent, the lowest remaining percentage, or only the flame, with a live preview.
    </td>
  </tr>
</table>

<p align="center"><sub>Demo data. kcal shows numbers from your own sessions. Antigravity supports less than the others: limit left (via your <code>agy</code> CLI), daily request counts, the hourly chart, and its startup rules, skills and MCP servers; no token counts or checks yet.</sub></p>

[CodexBar](https://github.com/steipete/CodexBar) shows usage limits for many AI coding providers and [ccusage](https://github.com/ccusage/ccusage) reads token usage from local logs; kcal puts the limit left and the startup context in one popover and suggests what to switch off.

## Unsigned builds

The macOS app is **not signed or notarized by Apple**, and the Windows installer is **unsigned**. What that means, and what to do if macOS or SmartScreen blocks it: [install guide](docs/install.md#why-the-app-is-unsigned).

## Privacy and what it reads

There is no telemetry, no analytics, and no kcal server.

- Your Claude Code login token goes only to `api.anthropic.com` (Codex: `chatgpt.com`, only if enabled), to ask for your limit. It is not stored or refreshed. By default this check runs every 5 minutes while the app is running. Kiro and Antigravity limits come from running your own `kiro-cli` and `agy`.
- The update check asks `github.com` for the latest release at launch and every 24 hours by default. A new version is downloaded automatically unless you set Update mode to Manual.
- To discover claude.ai connectors, kcal runs `claude mcp list` at most once per startup-context remeasure interval (10 minutes by default). Claude Code may contact connector services and start configured MCP servers.
- The one other upload is the Claude handoff button, only when you press it: one instruction file goes to Anthropic through your own Claude Code.
- Session logs, agent config and project files are read on your computer; kcal keeps sizes, names and counts, not message text.
- kcal writes its own settings folder and, only when you confirm, config edits with `.bak` backups and Undo.

Everything kcal reads, sends and writes, with the source for each row: [docs/privacy.md](docs/privacy.md).

## Requirements

- macOS or Windows x64.
- [Claude Code](https://code.claude.com) signed in with a Claude Pro or Max account. With an API key, Bedrock or Vertex you get the startup context, but no limit.
- Codex CLI, Kiro CLI and Antigravity CLI (`agy`, signed in) are optional.
- What I have and have not tested: [Not yet tested](docs/install.md#not-yet-tested).

## FAQ

**Is it safe to run an unsigned app?**
It is as safe as the source you can read: this repository, built by [`release.yml`](.github/workflows/release.yml) on GitHub. Apple has not vetted it and I can't prove authorship with a certificate. If you'd rather not trust that, grep the source or build it yourself.

**Does it send my data anywhere?**
kcal does not upload your sessions, prompts or config contents. The exception is the Claude handoff button, which sends one instruction file when you press it. See [the privacy table](docs/privacy.md).

**Why does it need my token?**
Your limit left lives behind the same usage endpoint Claude Code uses, and that endpoint needs your login. kcal reads the token, uses it for that one request, and never refreshes or saves it.

**Does it work without Codex or Kiro?**
Yes. Claude Code alone is enough. The other tabs only appear for agents you enable.

**How do I update or uninstall?**
See [Updates](docs/install.md#updates) and [Uninstall](docs/install.md#uninstall).

## Docs

- [Install, updates, Windows, Linux, uninstall](docs/install.md)
- [What kcal measures and how](docs/measurement.md)
- <a id="for-agents"></a>[Commands for agents (`kcal status`, `kcal pick`)](docs/agent-commands.md)
- [Privacy: what kcal reads, sends and writes](docs/privacy.md)

## Contributing

Dev setup, commands, project layout and design decisions are in [CONTRIBUTING.md](CONTRIBUTING.md). Decision records are in [`docs/decisions/`](docs/decisions/) (Korean).

## License

[MIT](LICENSE)

Claude, OpenAI Codex and Kiro names and marks belong to Anthropic, OpenAI and Amazon. kcal shows them only to label whose usage you are looking at and is not affiliated with them. The mark outlines come from [CodexBar](https://github.com/steipete/CodexBar) (MIT). kcal is not affiliated with Anthropic, OpenAI, AWS or Google.
