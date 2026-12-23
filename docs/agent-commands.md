# Commands for agents

[README](../README.md) · [한국어](agent-commands.ko.md)

Turn on **Status command for agents** in Settings, then an agent can read the limits kcal last computed from a shell (no GUI starts):

- macOS: `/Applications/kcal.app/Contents/MacOS/kcal status` (JSON) or `... status --line` (one line). Windows (PowerShell): `& "$env:LOCALAPPDATA\kcal\kcal.exe" status | Write-Output` for the default per-user install (Settings shows your exact path). Keep the `| Write-Output`: kcal.exe is a GUI app, so without a pipe PowerShell does not wait for it and the output and exit code are lost. cmd does not wait either.
- If it is off the command prints one line and exits 2; `measuredAt` in the output shows how old a value is.
- **Pick where to delegate:** `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15` prints one line whose first word is the answer (`claude`, `kiro`, or `none`), then the numbers behind it. Add `--json` for the chosen agent and the excluded agents with reasons. It reads only the same snapshot (no limit API, no other CLI). It compares weekly use against time elapsed (Kiro: monthly), skips agents with fewer than `--min-left` credits left, a 5-hour window at or above `--max-5h`, a failed check, or a value older than `--max-age` minutes (default 30), and answers `none` when two or more candidates all lead by more than `--max-lead` points. Exit codes as for `status`: 2 off, 3 no snapshot, 4 unreadable, 64 bad argument. Details: [0036](decisions/0036-status-command.md).
- **A short `kcal` command (optional, yours to run and undo).** kcal never edits your PATH. macOS: `ln -s "/Applications/kcal.app/Contents/MacOS/kcal" ~/.local/bin/kcal` (undo: `rm ~/.local/bin/kcal`; `~/.local/bin` must be on your PATH). Windows (PowerShell): add `function kcal { & "$env:LOCALAPPDATA\kcal\kcal.exe" @args | Write-Output }` to `$PROFILE` (undo: delete that line). The pipe is needed for the reason above.
- One line to paste into an agent rules file (`AGENTS.md`, `CLAUDE.md`): ``Before delegating, run `kcal pick --from claude,kiro --min-left kiro=500 --max-5h 90 --max-lead 15`; the first word is where to send it.`` Choose the thresholds yourself; kcal does not fix them.
- Claude Code statusLine: `{"statusLine": {"type": "command", "command": "/Applications/kcal.app/Contents/MacOS/kcal status --line"}}` in `~/.claude/settings.json`.
