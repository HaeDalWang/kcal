import { act, render, screen } from "@testing-library/react";
import { emit } from "@tauri-apps/api/event";
import { mockIPC } from "@tauri-apps/api/mocks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HandoffProgressSteps } from "@/components/handoff-progress";
import { setLanguage } from "@/lib/i18n";
import type { HandoffProgress } from "@/lib/ipc";

const event = (over: Partial<HandoffProgress>): HandoffProgress => ({
  id: "card",
  phase: "writing",
  done: 1240,
  total: 3800,
  ...over,
});
/** 구독 등록이 끝난 뒤 이벤트를 보낸다. */
const send = (over: Partial<HandoffProgress> = {}) =>
  act(async () => {
    await emit("handoff-progress", event(over));
  });
const steps = () => screen.getAllByRole("listitem").map((li) => li.textContent);

describe("HandoffProgressSteps (0040)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockIPC(() => undefined, { shouldMockEvents: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    setLanguage("ko");
  });

  it("shows three steps, the written amount only while writing, and announces the step only", async () => {
    render(<HandoffProgressSteps id="card" kind="handoff" timeoutSecs={300} />);
    await act(async () => {});
    expect(steps()).toEqual(["안내문 보내는 중", "생각하는 중", "고쳐 쓰는 중"]);
    expect(screen.getByRole("status").textContent).toBe("안내문 보내는 중");

    await send({ phase: "thinking", done: 0 });
    expect(steps()).toEqual(["안내문 보냄", "생각하는 중", "고쳐 쓰는 중"]);

    await send({ done: 0 });
    expect(steps()).toEqual(["안내문 보냄", "생각 끝", "고쳐 쓰는 중"]);

    await send();
    expect(steps()[2]).toBe("고쳐 쓰는 중 · 1,240자 (원본 3,800자)");
    expect(screen.getByRole("status").textContent).toBe("고쳐 쓰는 중");

    await send({ id: "other", done: 9 });
    expect(steps()[2]).toBe("고쳐 쓰는 중 · 1,240자 (원본 3,800자)");
  });

  it("counts rules as n of total, in English too", async () => {
    setLanguage("en");
    render(<HandoffProgressSteps id="card" kind="rules" timeoutSecs={300} />);
    await act(async () => {});
    await send({ done: 2, total: 3 });
    expect(steps()[2]).toBe("Writing a suggestion for each rule · 2 of 3");
    expect(screen.getByText("0 s elapsed · can take up to 5 minutes")).toBeTruthy();
  });

  it("counts elapsed time once a second and clears the timer when the panel goes away", async () => {
    const { unmount } = render(<HandoffProgressSteps id="card" kind="handoff" timeoutSecs={300} />);
    await act(async () => {
      vi.advanceTimersByTime(9_000);
    });
    expect(screen.getByText("9초 지남 · 길면 5분까지 걸려요")).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(63_000);
    });
    expect(screen.getByText("1분 12초 지남 · 길면 5분까지 걸려요")).toBeTruthy();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
