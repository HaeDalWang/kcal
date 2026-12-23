# Install, update and uninstall kcal

[README](../README.md) · [한국어](install.ko.md)

## Requirements

- macOS. Built as a universal binary (arm64 and x86_64). The app's declared minimum is macOS 10.13 (Tauri's default).
- [Claude Code](https://code.claude.com) signed in with a Claude Pro or Max account (limits exist only for subscription plans). With an API key, Bedrock or Vertex you still get startup context, but no limit.
- Codex CLI, Kiro CLI and Antigravity CLI (`agy`, signed in) are optional. kcal shows only the agents you enable in Settings, and enables the ones it finds on first run.
- A custom `CLAUDE_CONFIG_DIR` or `CODEX_HOME` is read from the environment or from Settings > Agent folders. On macOS, set it in Settings: an app opened from Finder does not receive your shell variables.
- Windows x64: unsigned NSIS installer; see [Windows](#windows-x64) for installation and limitations.

## macOS

On macOS, one line:

```sh
curl -fsSL https://raw.githubusercontent.com/HaeDalWang/kcal/main/install.sh | sh
```

The script downloads the latest release, checks its SHA-256, installs `kcal.app` to `/Applications` (or `~/Applications` if that isn't writable, no sudo), and opens it. Run it again to update, or use the in-app updater below. Read [`install.sh`](../install.sh) first if you like; it is short.

**What you will see.** kcal has no Dock icon and no window. The first launch opens the popover once under its menu bar icon; after that, click the icon. If you don't see it, your menu bar may be full or behind the notch: quit another menu bar app. kcal turns on the agents it finds (Claude Code, Codex, Kiro, Antigravity); if it finds none, it turns on Claude only. It only reads until you confirm a change.

## Updates

In Settings, _Update mode_ is _Automatic_ by default: kcal downloads and installs a new version by itself and applies it after a restart ("Restart now" in the popover or Settings). Switch to _Manual_ and the popover menu only shows "vX available · Install"; nothing is installed until you click. A mode already saved by an earlier version stays as it is. kcal asks GitHub for the latest release's `latest.json` at launch and then every 24 hours (Settings → Tuning → "Check for updates every"); **Check now** does it on demand. A download is installed only if its signature matches the key built into the app. Releases before the updater existed have no updater: install once with the line above. Whether the updater can replace this unsigned macOS app on a clean Mac is not verified yet; if an update fails, the installed version stays and you can run the line above again ([decision 0032](decisions/0032-auto-update.md)).

## Keychain prompt and sign-in

The first limit check reads your Claude Code login from the macOS Keychain ([what is sent](privacy.md)). If macOS asks, the prompt names `security`, not kcal: click Allow. Whether it asks on a clean Mac is listed under [Not yet tested](#not-yet-tested). If you aren't signed in to Claude Code, the popover tells you to run `claude` and sign in, and shows no Claude limit. Startup context doesn't need the sign-in, but before your first Claude Code session it is an estimate only.

## Why the app is unsigned

**kcal is not signed or notarized by Apple.** There is no Apple Developer account behind it, so the app is ad-hoc signed only (signed without a developer certificate). What that means:

- The one-line install downloads with `curl`, which does not set the quarantine flag. The script also removes that flag from `kcal.app` itself (the `xattr -dr com.apple.quarantine` line in [`install.sh`](../install.sh)). That is why macOS shows no Gatekeeper prompt: no flag is set, not because Apple checked the app. macOS may change the `curl` behavior; see [Not yet tested](#not-yet-tested) and [decision 0020](decisions/0020-unsigned-macos-release.md) (English summary at the top).
- If you download `kcal-macos-universal.dmg` from [Releases](https://github.com/HaeDalWang/kcal/releases/latest) in a browser, macOS blocks the first launch. Try to open it once, then go to **System Settings → Privacy & Security → Open Anyway**. Use the same step if a prompt ever appears after the script install.
- The SHA-256 check catches corrupted downloads. It does not prove who built the file. If that matters to you, [build from source](../CONTRIBUTING.md).
- The fix for all of this is a paid Apple Developer ID and notarization, which kcal does not have.

## Start at login

Open **Settings → Start at login** and turn it on. It is OFF by default; the switch reads the OS registration and turning it off removes it. On macOS the current app path is saved, so turn it off before moving or deleting the app, then turn it on again after moving.
Fallback: on macOS use **System Settings → General → Login Items → Open at Login → +** and pick kcal.app; on Windows use [the Startup folder](#windows-x64). Remove manual entries separately to avoid duplicate starts.

## Windows (x64)

Download [kcal-windows-x64-setup.exe](https://github.com/HaeDalWang/kcal/releases/latest/download/kcal-windows-x64-setup.exe) from the latest release and run it. The installer is **unsigned**. If SmartScreen shows **Windows protected your PC**, choose **More info → Run anyway**. Your organization's policy may block this option.

- **What it reads:** Claude login from `%USERPROFILE%\.claude\.credentials.json` (no Keychain); Codex login from `%USERPROFILE%\.codex\auth.json`; session logs and config under `%USERPROFILE%\.claude`, `%USERPROFILE%\.codex`, `%USERPROFILE%\.kiro`, plus `%USERPROFILE%\.claude.json` and `%USERPROFILE%\.agents\skills`. It also reads project instruction/config files; see [the privacy table](privacy.md). Kiro limits use your installed `kiro-cli`. If present, the optional fallback log is `%USERPROFILE%\.local\share\agent-usage-audit\data\claude-ratelimits.jsonl`.
- **Settings:** `%APPDATA%\io.github.haedalwang.kcal\settings.json`. kcal's other saved data is in the same folder. `%USERPROFILE%` is your home folder; `%APPDATA%` is Windows' roaming application-data folder. Paste either path in File Explorer's address bar.
- **Tray:** open the hidden-icons overflow (**^**) on the taskbar, then drag kcal's icon onto the visible tray to pin it. Click it to open the popover.
- **Start at login:** Open **Settings → Start at login** and turn the switch on (OFF by default). Turn it off to remove the registration. Fallback: press **Win+R**, enter `shell:startup`, and add a shortcut to the installed app; remove that shortcut to stop it.
- **Remove:** turn off **Settings → Start at login**, quit kcal, then **Settings → Apps → Installed apps → kcal → Uninstall**. To remove saved data too, delete the settings folder above; remove any startup shortcut. Confirmed agent edits and their backups stay beside the original files; use Undo before uninstalling if wanted.

A development build ran on one Windows 11 PC (tray, tooltip, popover). The released NSIS install/uninstall flow, light mode and positioning across monitors with different scaling have **not been tested**.

## Linux (experimental)

Build from source (`pnpm tauri:build`; needs the [Tauri Linux libraries](https://v2.tauri.app/start/prerequisites/#linux)). Linux has no tray click events, so there is no popover: use the tray menu's **Open dashboard**. GNOME needs an AppIndicator extension to show the tray icon. No installer or auto-update yet, and I have not run it on a real Linux desktop (CI only compiles and tests it).

## Uninstall

For Windows, see [Remove](#windows-x64). On macOS:

```sh
rm -rf /Applications/kcal.app "$HOME/Applications/kcal.app" \
  "$HOME/Library/Application Support/io.github.haedalwang.kcal" \
  "$HOME/Library/WebKit/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/io.github.haedalwang.kcal" \
  "$HOME/Library/Caches/kcal" "$HOME/Library/WebKit/kcal"
```

This does not remove the `*.kcal-<time>.bak` backups kcal made next to your agent config, or skills it created. Use Undo in kcal first if you want those changes reverted, including a `<project>/.claude/settings.local.json` kcal created.

## Not yet tested

- Hardware and macOS: I developed and ran it on macOS 27 on Apple Silicon only. I have not run it on an Intel Mac, and I have not tested anything older than the dev Mac, including the declared minimum.
- Keychain prompt: on the one Mac I tried, macOS did not ask, because Claude Code stored the login item with the same `/usr/bin/security` tool kcal uses. I have not confirmed this on a clean Mac.
- Gatekeeper: I saw on one Mac on 2026-11-11 that `curl` does not set the quarantine flag. I have not confirmed it on a clean Mac, and macOS may change it.
