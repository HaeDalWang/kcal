import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { mockIPC } from "@tauri-apps/api/mocks";
import { describe, expect, it, vi } from "vitest";

import { StatusCommandSection } from "@/components/status-command-section";
import type { Settings } from "@/lib/ipc";

const COMMAND = "/Applications/kcal.app/Contents/MacOS/kcal status";

describe("StatusCommandSection", () => {
  it("is off by default: shows no command and saves true when switched on", async () => {
    const calls: unknown[] = [];
    const saved = { statusCommand: true } as Settings;
    mockIPC((cmd, args) => {
      calls.push([cmd, args]);
      if (cmd === "set_status_command") return saved;
    });
    const onSaved = vi.fn();
    render(<StatusCommandSection isOn={false} onSaved={onSaved} />);
    const control = screen.getByRole("switch", { name: "에이전트용 조회 명령" });
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByText(COMMAND)).toBeNull();
    expect(calls).toEqual([]);
    fireEvent.click(control);
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
    expect(calls).toEqual([["set_status_command", { enabled: true }]]);
  });

  it("when on, shows the full command with a copy button", async () => {
    mockIPC((cmd) => (cmd === "get_status_command_line" ? COMMAND : undefined));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<StatusCommandSection isOn onSaved={() => {}} />);
    expect(await screen.findByText(COMMAND)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "명령 복사" }));
    expect(writeText).toHaveBeenCalledWith(COMMAND);
  });

  it("reports a failed save and keeps the switch state", async () => {
    mockIPC((cmd) =>
      cmd === "set_status_command"
        ? Promise.reject({ kind: "internal", message: "저장 실패" })
        : undefined,
    );
    render(<StatusCommandSection isOn={false} onSaved={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "에이전트용 조회 명령" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "저장 실패");
    expect(
      screen.getByRole("switch", { name: "에이전트용 조회 명령" }).getAttribute("aria-checked"),
    ).toBe("false");
  });
});
