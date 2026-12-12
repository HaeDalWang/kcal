import { Switch } from "@base-ui/react/switch";
import { useEffect, useState } from "react";

import { ConfigDirsSection } from "@/components/config-dirs-section";
import { SettingRow, rowDomId, controlId } from "@/components/settings-row";
import { StatusCommandSection } from "@/components/status-command-section";
import { CAPTION_CLASS, GROUP_CLASS, ROW_CLASS } from "@/components/tuning-form";
import { UpdateSection } from "@/components/update-section";
import { Checkbox } from "@/components/ui/checkbox";
import { AGENT_LABEL } from "@/lib/agents";
import { LANGUAGE_CHOICES, t, type LanguageChoice } from "@/lib/i18n";
import {
  AGENTS,
  errorMessage,
  getAppVersion,
  getAutostart,
  getAutostartPathWarning,
  setAutostart,
  type Agent,
  type Settings,
  type UpdateMode,
} from "@/lib/ipc";

/** 페이지가 쓰는 저장 도구(창이 한 번에 하나만 저장하게 모은다). */
export type PageProps = {
  settings: Settings;
  isSaving: boolean;
  onSaved: (settings: Settings) => void;
  /** 에이전트 목록 + 바로 저장하는 값 하나. 실패는 창이 오류 줄로 보인다. */
  saveWith: (patch: {
    agents?: Agent[];
    language?: LanguageChoice;
    updateMode?: UpdateMode;
  }) => void;
};

const SELECT_CLASS =
  "h-6 rounded-md border border-input bg-background px-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50";

/** 일반: 언어, 로그인 시 시작. */
export function GeneralPage({ settings, isSaving, saveWith }: PageProps) {
  const [autostart, setAutostartState] = useState<boolean | null>(null);
  const [isAutostartSaving, setIsAutostartSaving] = useState(false);
  const [autostartError, setAutostartError] = useState<string | null>(null);
  const [hasPathWarning, setHasPathWarning] = useState(false);

  useEffect(() => {
    let isActive = true;
    getAutostart().then(
      (state) => isActive && setAutostartState(state),
      (reason: unknown) => isActive && setAutostartError(errorMessage(reason)),
    );
    getAutostartPathWarning().then(
      (warning) => isActive && setHasPathWarning(warning),
      (reason: unknown) => isActive && setAutostartError(errorMessage(reason)),
    );
    return () => {
      isActive = false;
    };
  }, []);

  const toggleAutostart = (checked: boolean) => {
    setIsAutostartSaving(true);
    setAutostartError(null);
    setAutostart(checked).then(
      (state) => {
        setAutostartState(state);
        setIsAutostartSaving(false);
      },
      (reason: unknown) => {
        setAutostartError(errorMessage(reason));
        setIsAutostartSaving(false);
      },
    );
  };

  return (
    <div className={GROUP_CLASS}>
      <SettingRow
        rowId="language"
        label={t.lang.title}
        description={settings.reason ?? t.settings.window.languageDesc}
      >
        {(a11y) => (
          <select
            {...a11y}
            value={settings.language}
            disabled={isSaving}
            onChange={(event) => saveWith({ language: event.target.value as LanguageChoice })}
            className={SELECT_CLASS}
          >
            {LANGUAGE_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {t.lang[choice]}
              </option>
            ))}
          </select>
        )}
      </SettingRow>
      <SettingRow
        rowId="autostart"
        label={t.settings.autostart}
        description={t.settings.window.autostartDesc}
        detail={hasPathWarning ? t.settings.autostartPathHint : undefined}
        extra={
          autostartError && (
            <p role="alert" className="text-xs text-destructive">
              {autostartError}
            </p>
          )
        }
      >
        {(a11y) => (
          <Switch.Root
            {...a11y}
            checked={autostart === true}
            disabled={autostart === null || isAutostartSaving}
            onCheckedChange={toggleAutostart}
            className="inline-flex h-5 w-8 shrink-0 items-center rounded-full bg-input p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50"
          >
            <Switch.Thumb className="size-4 rounded-full bg-background transition-transform data-checked:translate-x-3 motion-reduce:transition-none" />
          </Switch.Root>
        )}
      </SettingRow>
    </div>
  );
}

/** 에이전트: 표시할 에이전트(마지막 하나는 끌 수 없다) + 에이전트 폴더. */
export function AgentsPage({ settings, isSaving, onSaved, saveWith }: PageProps) {
  const enabled = settings.enabledAgents;
  const isLastOne = enabled.length === 1;
  const toggle = (agent: Agent, checked: boolean) =>
    saveWith({ agents: AGENTS.filter((a) => (a === agent ? checked : enabled.includes(a))) });
  return (
    <div className="flex flex-col gap-4">
      <fieldset
        id={rowDomId("agents")}
        data-setting-row="agents"
        className="flex scroll-mt-2 flex-col"
      >
        <legend className={CAPTION_CLASS}>{t.settings.agents}</legend>
        <div className={GROUP_CLASS}>
          {AGENTS.map((agent, i) => {
            const isChecked = enabled.includes(agent);
            return (
              <label key={agent} className={`${ROW_CLASS} text-sm`}>
                <span className="flex-1">{AGENT_LABEL[agent]}</span>
                <Checkbox
                  id={i === 0 ? controlId("agents") : undefined}
                  checked={isChecked}
                  disabled={isSaving || (isChecked && isLastOne)}
                  onCheckedChange={(checked) => toggle(agent, checked)}
                />
              </label>
            );
          })}
        </div>
        <p data-setting-desc className="mt-1 px-1.5 text-xs text-muted-foreground">
          {t.settings.window.agentsNote}
          {isLastOne && ` ${t.settings.minOne}`}
        </p>
      </fieldset>
      <ConfigDirsSection settings={settings} onSaved={onSaved} />
    </div>
  );
}

/** 에이전트용 명령. */
export function CommandPage({ settings, onSaved }: PageProps) {
  return <StatusCommandSection isOn={settings.statusCommand} onSaved={onSaved} />;
}

/** 업데이트: 방식, 현재 버전·지금 확인. */
export function UpdatePage({ settings, isSaving, saveWith }: PageProps) {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    getAppVersion().then(
      (v) => setVersion(typeof v === "string" && v ? v : null),
      () => setVersion(null),
    );
  }, []);
  return (
    <UpdateSection
      version={version}
      mode={settings.updateMode}
      isSaving={isSaving}
      onPickMode={(updateMode) => saveWith({ updateMode })}
    />
  );
}
