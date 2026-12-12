import { useState } from "react";

import { SettingRow } from "@/components/settings-row";
import { CAPTION_CLASS, GROUP_CLASS } from "@/components/tuning-form";
import { t } from "@/lib/i18n";
import { errorMessage, setConfigDirs, type Settings } from "@/lib/ipc";

type ConfigDirsSectionProps = {
  settings: Settings;
  onSaved: (settings: Settings) => void;
};

const INPUT_CLASS =
  "h-6 w-full min-w-0 rounded-md border border-input bg-background px-1.5 font-mono text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50";

/** Claude Code·Codex 폴더 재지정(0035). 칸을 떠나거나 Enter를 누르면 Rust가 검증해 저장한다. 틀리면 이유를 보이고 저장하지 않는다. */
export function ConfigDirsSection({ settings, onSaved }: ConfigDirsSectionProps) {
  const [claude, setClaude] = useState(settings.claudeConfigDir);
  const [codex, setCodex] = useState(settings.codexHome);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    if (claude === settings.claudeConfigDir && codex === settings.codexHome) return;
    setIsSaving(true);
    setConfigDirs(claude, codex).then(
      (saved) => {
        setIsSaving(false);
        setError(null);
        onSaved(saved);
      },
      (reason: unknown) => {
        setIsSaving(false);
        setError(errorMessage(reason));
      },
    );
  };

  const field = (
    rowId: string,
    label: string,
    value: string,
    set: (value: string) => void,
    placeholder: string,
  ) => (
    <SettingRow
      rowId={rowId}
      label={label}
      description={t.settings.window.configDirDesc}
      detail={t.settings.configDirs.hint}
      isStacked
    >
      {(a11y) => (
        <input
          {...a11y}
          value={value}
          disabled={isSaving}
          placeholder={placeholder}
          spellCheck={false}
          onChange={(event) => set(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className={INPUT_CLASS}
        />
      )}
    </SettingRow>
  );

  return (
    <fieldset className="flex flex-col">
      <legend className={CAPTION_CLASS}>{t.settings.configDirs.title}</legend>
      <div className={GROUP_CLASS}>
        {field("claudeDir", t.settings.configDirs.claude, claude, setClaude, "~/.claude")}
        {field("codexDir", t.settings.configDirs.codex, codex, setCodex, "~/.codex")}
      </div>
      {error && (
        <p role="alert" className="mt-1 px-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
