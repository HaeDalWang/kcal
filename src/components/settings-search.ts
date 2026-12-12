import { TUNING_KEYS } from "@/components/tuning-form";
import { controlId } from "@/components/settings-row";
import { t } from "@/lib/i18n";

export const PAGES = ["general", "menubar", "agents", "command", "update", "tuning"] as const;
export type Page = (typeof PAGES)[number];

export type SearchEntry = {
  /** `row-<rowId>`가 스크롤 대상. */
  rowId: string;
  /** 초점을 줄 요소 id. */
  focusId: string;
  page: Page;
  label: string;
  description: string;
};

/** 설정 창의 모든 행(이름·한 줄 설명). 화면 언어가 바뀌면 다시 만든다. */
export function searchEntries(isMac: boolean): SearchEntry[] {
  const w = t.settings.window;
  const row = (page: Page, rowId: string, label: string, description: string): SearchEntry => ({
    rowId,
    focusId: controlId(rowId),
    page,
    label,
    description,
  });
  const fields = TUNING_KEYS.filter((key) => isMac || key !== "keychainTimeoutSecs").map(
    (key): SearchEntry => {
      const field = t.tuning.fields[key];
      return {
        rowId: `tuning-${key}`,
        focusId: `tuning-${key}`,
        page: "tuning",
        label: field.label,
        description: field.hint ?? "",
      };
    },
  );
  return [
    row("general", "language", t.lang.title, w.languageDesc),
    row("general", "autostart", t.settings.autostart, w.autostartDesc),
    row("menubar", "trayIcon", t.settings.trayIcon, w.menubar.chooseDesc),
    row("menubar", "barOrder", w.menubar.order, w.menubar.orderDesc),
    row("agents", "agents", t.settings.agents, w.agentsNote),
    row("agents", "claudeDir", t.settings.configDirs.claude, w.configDirDesc),
    row("agents", "codexDir", t.settings.configDirs.codex, w.configDirDesc),
    row("command", "statusCommand", t.settings.statusCommand, w.statusCommandDesc),
    row("update", "updateMode", t.update.mode, t.update.modeHint.manual),
    row("update", "updateVersion", t.update.version, w.versionDesc),
    {
      rowId: "tuning-protectedFolders",
      focusId: "tuning-protectedFolders",
      page: "tuning",
      label: t.sessions.protectedFolders,
      description: t.sessions.protectedHint,
    },
    ...fields,
  ];
}

/** 이름·한 줄 설명에 `query`(공백 앞뒤 제외, 대소문자 무시)가 들어 있는 행. */
export function matchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return entries.filter((entry) =>
    `${entry.label}\n${entry.description}`.toLowerCase().includes(needle),
  );
}
