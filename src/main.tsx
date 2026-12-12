import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/App";
import { Dashboard } from "@/components/dashboard";
import { SettingsWindow } from "@/components/settings-window";
import { currentWindowLabel, DASHBOARD_WINDOW, SETTINGS_WINDOW } from "@/lib/ipc";
import { followSystemTheme } from "@/lib/theme";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root 요소가 없습니다.");

followSystemTheme();

// 같은 진입점을 세 창이 쓴다. 대시보드 창(docs/decisions/0010)은 Rust `open_dashboard`, 설정 창(0038)은 `open_settings`가 만든다.
const label = currentWindowLabel();
const screen =
  label === DASHBOARD_WINDOW ? (
    <Dashboard />
  ) : label === SETTINGS_WINDOW ? (
    <SettingsWindow />
  ) : (
    <App />
  );

createRoot(root).render(<StrictMode>{screen}</StrictMode>);
