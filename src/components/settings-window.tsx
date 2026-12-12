import {
  Bot,
  LayoutDashboard,
  PanelTop,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { MenuBarPage } from "@/components/settings-menubar";
import {
  AgentsPage,
  CommandPage,
  GeneralPage,
  UpdatePage,
  type PageProps,
} from "@/components/settings-pages";
import { PageHeader } from "@/components/settings-row";
import {
  matchEntries,
  PAGES,
  searchEntries,
  type Page,
  type SearchEntry,
} from "@/components/settings-search";
import { StateText } from "@/components/state-text";
import { TuningForm } from "@/components/tuning-form";
import { Button } from "@/components/ui/button";
import type { LanguageChoice } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import {
  errorMessage,
  openDashboard,
  setSettings as saveSettings,
  type Agent,
  type Tuning,
  type TrayIcon,
  type UpdateMode,
} from "@/lib/ipc";
import { useSettings } from "@/lib/use-settings";

const IS_MAC = navigator.userAgent.includes("Mac");

const ICONS: Record<Page, LucideIcon> = {
  general: Settings2,
  menubar: PanelTop,
  agents: Bot,
  command: Terminal,
  update: RefreshCw,
  tuning: SlidersHorizontal,
};

/** 검색 결과로 이동한 뒤: 그 행으로 스크롤하고 초점을 준다(접힌 `<details>` 안이면 연다). */
function reveal(entry: SearchEntry): void {
  const target = document.getElementById(entry.focusId);
  const row = document.getElementById(`row-${entry.rowId}`) ?? target;
  for (let at = target?.closest("details"); at; at = at.parentElement?.closest("details")) {
    at.open = true;
  }
  row?.scrollIntoView?.({ block: "nearest" });
  (target ?? row)?.focus();
}

/** 설정 창(docs/decisions/0038): 왼쪽 검색 + 분류 6개, 오른쪽 페이지. 일반·메뉴바·에이전트·명령·업데이트는 바로 저장,
 * 조절 값은 "저장"을 눌러야 한다. 끈 에이전트는 조회하지 않고, 마지막 하나는 끌 수 없다. */
export function SettingsWindow({
  initialPage = "general",
  initialQuery = "",
}: {
  /** 개발용 미리보기가 첫 화면을 고른다. */
  initialPage?: Page;
  initialQuery?: string;
}) {
  const { settings, setSettings, error: loadError } = useSettings();
  const [page, setPage] = useState<Page>(initialPage);
  const [query, setQuery] = useState(initialQuery);
  // 검색 결과를 누르면 대상을 ref에 두고 `revealKey`로 다시 그리게 한다(effect 안에서 state를 바꾸지 않는다).
  const pending = useRef<SearchEntry | null>(null);
  const [revealKey, setRevealKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 검색 결과를 눌러 페이지가 바뀐 뒤(그려진 다음) 그 행으로 간다.
  useEffect(() => {
    if (!pending.current || !settings) return;
    reveal(pending.current);
    pending.current = null;
  }, [revealKey, page, settings]);

  if (loadError) {
    return (
      <StateText kind="error" className="p-3">
        {loadError}
      </StateText>
    );
  }
  if (!settings) return <StateText kind="loading" className="p-3" />;

  // 저장은 한 번에 하나만(토글과 tuning 저장이 서로의 값을 덮어쓰지 않게).
  const save = (
    agents: Agent[],
    tuning?: Tuning,
    language?: LanguageChoice,
    trayIcon?: TrayIcon,
    updateMode?: UpdateMode,
  ) => {
    setIsSaving(true);
    return saveSettings(agents, tuning, language, trayIcon, updateMode).then(
      (saved) => {
        setIsSaving(false);
        setSettings(saved);
      },
      (reason: unknown) => {
        setIsSaving(false);
        throw reason;
      },
    );
  };
  const report = (saving: Promise<void>) =>
    saving.then(
      () => setError(null),
      (reason: unknown) => setError(errorMessage(reason)),
    );
  const pageProps: PageProps = {
    settings,
    isSaving,
    onSaved: setSettings,
    saveWith: ({ agents, language, updateMode }) =>
      void report(
        save(agents ?? settings.enabledAgents, undefined, language, undefined, updateMode),
      ),
  };

  const copy = t.settings.window;
  const header = (
    <PageHeader
      name={copy.pages[page].name}
      summary={copy.pages[page].summary}
      scope={page === "tuning" ? copy.needsSave : copy.immediate}
    />
  );
  const results = matchEntries(searchEntries(IS_MAC), query);
  const go = (entry: SearchEntry) => {
    setPage(entry.page);
    setQuery("");
    pending.current = entry;
    setRevealKey((key) => key + 1);
  };

  return (
    <div className="flex h-screen break-keep select-none">
      <nav
        aria-label={copy.navLabel}
        className="flex w-44 shrink-0 flex-col gap-0.5 border-r bg-muted/30 p-2"
      >
        <div className="relative mb-1.5">
          <Search
            className="pointer-events-none absolute top-1/2 left-1.5 size-3 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                setQuery("");
              }
            }}
            className="h-6 w-full rounded-md border border-input bg-background pr-1.5 pl-5 text-xs outline-none select-text placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring"
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          {query.trim() ? (
            results.length > 0 ? (
              <ul aria-label={copy.searchLabel} className="flex flex-col gap-0.5">
                {results.map((entry) => (
                  <li key={entry.rowId}>
                    <button
                      type="button"
                      onClick={() => go(entry)}
                      className="flex w-full flex-col items-start rounded-md px-2 py-1 text-left hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="text-sm">{entry.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {copy.pages[entry.page].name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="px-2 py-1 text-xs text-muted-foreground">
                {copy.noMatch}
              </p>
            )
          ) : (
            PAGES.map((id) => {
              const Icon = ICONS[id];
              const isOn = id === page;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isOn ? "page" : undefined}
                  onClick={() => setPage(id)}
                  className={`flex h-7 shrink-0 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none ${isOn ? "bg-accent font-medium" : ""}`}
                >
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  {copy.pages[id].name}
                </button>
              );
            })
          )}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void openDashboard()}>
          <LayoutDashboard aria-hidden />
          {copy.openDashboard}
        </Button>
      </nav>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {page === "tuning" ? (
          <TuningForm
            settings={settings}
            isSaving={isSaving}
            onSave={(tuning) => save(settings.enabledAgents, tuning)}
            header={header}
          />
        ) : (
          <div className="flex-1 overflow-y-auto p-5">
            {header}
            {page === "general" && <GeneralPage {...pageProps} />}
            {page === "menubar" && (
              <MenuBarPage
                settings={settings}
                isSaving={isSaving}
                onPick={(mode) =>
                  void report(save(settings.enabledAgents, undefined, undefined, mode))
                }
              />
            )}
            {page === "agents" && <AgentsPage {...pageProps} />}
            {page === "command" && <CommandPage {...pageProps} />}
            {page === "update" && <UpdatePage {...pageProps} />}
            {error && (
              <p role="alert" className="mt-3 px-1.5 text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
