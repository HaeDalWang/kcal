// 개발용 미리보기: 설정 창(docs/decisions/0038)을 IPC fixture로 브라우저에 그린다(src/test/preview/settings.html).
// `?page=general|menubar|agents|command|update|tuning`(기본 general), `&lang=en|ko`, `&theme=dark|light`(기본은 OS를 따른다),
// `&q=검색어`(검색 결과 화면), `&agents=claude,codex`(켠 에이전트), `&mode=bars|percent|icon`(메뉴바 아이콘), `&demo=1`(녹화용: 데모 사용량과 커서). 앱 번들에는 들어가지 않는다.
import { mockIPC } from "@tauri-apps/api/mocks";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { SettingsWindow } from "@/components/settings-window";
import { PAGES, type Page } from "@/components/settings-search";
import type { Settings } from "@/lib/ipc";
import { followSystemTheme } from "@/lib/theme";
import usage from "@/test/fixtures/ipc/usage-snapshot.json";
import { installCursor } from "@/test/preview/demo-cursor";
import { tourFixtures } from "@/test/preview/demo-tour";
import { previewSettings } from "@/test/preview/fresh";
import "@/index.css";

const query = new URLSearchParams(location.search);
const picked = query.get("page");
const page: Page = PAGES.find((p) => p === picked) ?? "general";
const mode = query.get("mode");
const isDemo = query.get("demo") === "1";
const demoUsage = isDemo ? tourFixtures(Date.now()).usage : null;
let settings: Settings = {
  ...previewSettings(query),
  ...(mode === "bars" || mode === "percent" || mode === "icon" ? { trayIcon: mode } : {}),
};
const updateStatus = {
  phase: "idle",
  version: null,
  checkedAt: new Date(Date.now() - 3_600_000).toISOString(),
};

mockIPC(
  (cmd, args) => {
    switch (cmd) {
      case "get_settings":
        return settings;
      case "set_settings": {
        const typed = args as {
          enabledAgents: Settings["enabledAgents"];
          trayIcon?: Settings["trayIcon"];
        };
        settings = {
          ...settings,
          enabledAgents: typed.enabledAgents,
          ...(typed.trayIcon && { trayIcon: typed.trayIcon }),
        };
        return settings;
      }
      case "get_usage":
        return (
          demoUsage ?? {
            agents: usage.agents.filter(
              (a, i, all) => all.findIndex((b) => b.agent === a.agent) === i,
            ),
          }
        );
      case "get_autostart":
        return true;
      case "get_autostart_path_warning":
        return false;
      case "plugin:app|version":
        return "0.1.8";
      case "get_update_status":
      case "check_update":
        return updateStatus;
      case "get_status_command_line":
        return "/Applications/kcal.app/Contents/MacOS/kcal status";
      default:
        return null;
    }
  },
  { shouldMockEvents: true },
);

const theme = query.get("theme");
if (theme === "dark" || theme === "light") {
  document.documentElement.classList.toggle("dark", theme === "dark");
} else {
  followSystemTheme();
}
if (isDemo) installCursor();
const root = document.getElementById("root");
if (!root) throw new Error("#root 요소가 없습니다.");
createRoot(root).render(
  <StrictMode>
    <div className="h-[600px] w-[720px] overflow-hidden border bg-background text-foreground">
      <SettingsWindow initialPage={page} initialQuery={query.get("q") ?? ""} />
    </div>
  </StrictMode>,
);
