import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { emit } from "@tauri-apps/api/event";
import { mockIPC } from "@tauri-apps/api/mocks";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "@/App";
import { SettingsWindow } from "@/components/settings-window";
import { statusLine } from "@/components/update-section";
import { setLanguage } from "@/lib/i18n";
import { UPDATE_STATUS_EVENT, type Settings, type UpdateStatus } from "@/lib/ipc";
import settings from "@/test/fixtures/ipc/settings.json";
import usage from "@/test/fixtures/ipc/usage-snapshot.json";

const CHECKED_AT = "2026-11-05T05:03:00Z";
const IDLE: UpdateStatus = { phase: "idle", version: null, checkedAt: CHECKED_AT };
const AVAILABLE: UpdateStatus = { phase: "available", version: "0.2.0", checkedAt: CHECKED_AT };
const READY: UpdateStatus = { ...AVAILABLE, phase: "ready" };
const HANGUL = /[\uAC00-\uD7A3]/;

const current: Settings = { ...(settings as Settings), updateMode: "manual" };

type Calls = { cmd: string; args: unknown }[];

/** 업데이트 command를 흉내 낸다. `status`는 `get_update_status`와 `check_update`의 답. */
function mock(
  status: UpdateStatus,
  install: UpdateStatus = READY,
  overrides: Partial<Settings> = {},
): Calls {
  const calls: Calls = [];
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args });
      switch (cmd) {
        case "get_settings":
          return { ...current, ...overrides };
        case "plugin:app|version":
          return "0.1.6";
        case "get_update_status":
        case "check_update":
          return status;
        case "install_update":
          return install;
        case "set_settings":
          return { ...current, ...(args as object) };
        case "get_usage":
          return {
            agents: usage.agents.filter(
              (a, i, all) => all.findIndex((b) => b.agent === a.agent) === i,
            ),
          };
        case "get_checks":
        case "get_switches":
          return [];
        default:
          return null;
      }
    },
    { shouldMockEvents: true },
  );
  return calls;
}

/** 설정 창을 열고 "업데이트" 분류로 간다. */
async function renderUpdatePage() {
  render(<SettingsWindow />);
  fireEvent.click(await screen.findByRole("button", { name: "업데이트" }));
}

const names = (calls: Calls) => calls.map((call) => call.cmd);

describe("statusLine", () => {
  it("says what the next step is for each phase and keeps failures off the screen", () => {
    expect(statusLine(null)).toBeNull();
    expect(statusLine({ phase: "idle", version: null, checkedAt: null })).toBe(
      "아직 확인하지 못했어요.",
    );
    expect(statusLine(IDLE)).toMatch(/^최신 버전이에요 · 마지막 확인 11월 \d+일 \d\d:\d\d$/);
    expect(statusLine(AVAILABLE)).toBe("v0.2.0 있음");
    expect(statusLine({ ...AVAILABLE, phase: "downloading" })).toBe("v0.2.0 받는 중…");
    expect(statusLine(READY)).toBe("v0.2.0 설치함");
  });
});

describe("settings window update page", () => {
  it("defaults to manual, saves the picked mode and shows the current version", async () => {
    const calls = mock(IDLE);
    await renderUpdatePage();
    const control = (await screen.findByRole("combobox", {
      name: "업데이트 방식",
    })) as HTMLSelectElement;
    expect(control.value).toBe("manual");
    expect(
      within(control)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["수동", "자동"]);
    expect(screen.getByText("새 버전이 있으면 알려 드려요. 눌러야 설치해요.")).toBeTruthy();
    expect(await screen.findByText("0.1.6", { selector: "span.tabular-nums" })).toBeTruthy();

    fireEvent.change(control, { target: { value: "auto" } });
    await waitFor(() => expect(names(calls)).toContain("set_settings"));
    const save = calls.find((call) => call.cmd === "set_settings");
    expect(save?.args).toEqual({ enabledAgents: current.enabledAgents, updateMode: "auto" });
  });

  it("shows a failed check as a grey hint, not an alert, and clears it on the next try", async () => {
    let fail = true;
    mockIPC(
      (cmd) => {
        if (cmd === "get_settings") return current;
        if (cmd === "get_update_status") return IDLE;
        if (cmd === "check_update")
          return fail
            ? Promise.reject({ kind: "invalid_input", message: "확인하지 못했어요." })
            : IDLE;
        return null;
      },
      { shouldMockEvents: true },
    );
    await renderUpdatePage();
    await screen.findByText(/^최신 버전이에요/);
    fireEvent.click(screen.getByRole("button", { name: "지금 확인" }));
    expect(await screen.findByText("확인하지 못했어요.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    fail = false;
    fireEvent.click(await screen.findByRole("button", { name: "지금 확인" }));
    await waitFor(() => expect(screen.queryByText("확인하지 못했어요.")).toBeNull());
  });

  it("checks now and shows only the last checked time, never an error", async () => {
    const calls = mock(IDLE);
    await renderUpdatePage();
    await screen.findByText(/^최신 버전이에요/);
    fireEvent.click(screen.getByRole("button", { name: "지금 확인" }));
    await waitFor(() => expect(names(calls)).toContain("check_update"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      (await screen.findByRole("button", { name: "지금 확인" })).hasAttribute("disabled"),
    ).toBe(false);
  });

  it("installs an available version, then offers restart", async () => {
    const calls = mock(AVAILABLE);
    await renderUpdatePage();
    expect(await screen.findByText("v0.2.0 있음")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "설치" }));
    expect(await screen.findByText("v0.2.0 설치함")).toBeTruthy();
    expect(names(calls)).toContain("install_update");
    fireEvent.click(screen.getByRole("button", { name: "지금 재시작" }));
    await waitFor(() => expect(names(calls)).toContain("restart_for_update"));
  });

  it("shows an install failure and keeps the install button", async () => {
    mockIPC(
      (cmd) => {
        if (cmd === "get_settings") return current;
        if (cmd === "get_update_status") return AVAILABLE;
        if (cmd === "install_update")
          return Promise.reject({ kind: "invalid_input", message: "설치 실패" });
        return null;
      },
      { shouldMockEvents: true },
    );
    await renderUpdatePage();
    await screen.findByText("v0.2.0 있음");
    fireEvent.click(screen.getByRole("button", { name: "설치" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "설치 실패");
    expect(screen.getByRole("button", { name: "설치" })).toBeTruthy();
  });

  it("follows update-status events without polling", async () => {
    mock(IDLE);
    await renderUpdatePage();
    await screen.findByText(/^최신 버전이에요/);
    await act(() => emit(UPDATE_STATUS_EVENT, AVAILABLE));
    expect(await screen.findByText("v0.2.0 있음")).toBeTruthy();
    await act(() => emit(UPDATE_STATUS_EVENT, { ...AVAILABLE, phase: "downloading" }));
    expect(await screen.findByText("v0.2.0 받는 중…")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "설치" })).toBeNull();
  });

  it("has no Korean text in the English update section", async () => {
    mock(AVAILABLE, READY, { language: "en", resolvedLanguage: "en" });
    setLanguage("en");
    render(<SettingsWindow />);
    fireEvent.click(await screen.findByRole("button", { name: "Updates" }));
    await screen.findByText("v0.2.0 available");
    // 언어 선택의 "한국어"는 영어 화면에서도 그대로다(0021). 업데이트 칸만 본다.
    await screen.findByRole("combobox", { name: "Update mode" });
    const text = screen.getByRole("main").textContent ?? "";
    expect(text).toContain("Check now");
    expect(text).toContain("Manual");
    expect(text).not.toMatch(HANGUL);
  });
});

describe("popover update line", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });
  const menu = () => screen.getByRole("navigation", { name: "메뉴" });

  it("is hidden when there is no new version", async () => {
    const calls = mock(IDLE);
    render(<App />);
    await screen.findByRole("tablist");
    await waitFor(() => expect(names(calls)).toContain("get_update_status"));
    expect(within(menu()).queryByRole("button", { name: /있음|설치함|받는 중/ })).toBeNull();
  });

  it("shows one install line for an available version and installs on click", async () => {
    const calls = mock(AVAILABLE);
    render(<App />);
    fireEvent.click(await within(menu()).findByRole("button", { name: "v0.2.0 있음 · 설치" }));
    await waitFor(() => expect(names(calls)).toContain("install_update"));
    expect(
      await within(menu()).findByRole("button", { name: "v0.2.0 설치함 · 지금 재시작" }),
    ).toBeTruthy();
  });

  it("disables the line while downloading and restarts when ready", async () => {
    const calls = mock({ ...AVAILABLE, phase: "downloading" });
    render(<App />);
    const line = await within(menu()).findByRole("button", { name: "v0.2.0 받는 중…" });
    expect(line.hasAttribute("disabled")).toBe(true);
    await act(() => emit(UPDATE_STATUS_EVENT, READY));
    fireEvent.click(
      await within(menu()).findByRole("button", { name: "v0.2.0 설치함 · 지금 재시작" }),
    );
    await waitFor(() => expect(names(calls)).toContain("restart_for_update"));
  });
});
