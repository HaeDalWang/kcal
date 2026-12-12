import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { mockIPC } from "@tauri-apps/api/mocks";
import { beforeEach, describe, expect, it } from "vitest";

import { SettingsWindow } from "@/components/settings-window";
import { fieldsInMessage, parseField, toDisplay, TUNING_KEYS } from "@/components/tuning-form";
import { setLanguage } from "@/lib/i18n";
import { en } from "@/lib/i18n-en";
import { ko } from "@/lib/i18n-ko";
import { AGENTS, type Agent, type Settings, type Tuning, type TuningKey } from "@/lib/ipc";
import usage from "@/test/fixtures/ipc/usage-snapshot.json";
import { DEFAULT_TUNING, TUNING_SPEC } from "@/test/tuning";

function settingsWith(tuning: Tuning = DEFAULT_TUNING, enabledAgents: Agent[] = [...AGENTS]) {
  return {
    enabledAgents,
    trayIcon: "bars",
    updateMode: "manual",
    tuning,
    tuningSpec: TUNING_SPEC,
    reason: null,
    language: "auto",
    resolvedLanguage: "ko",
    claudeConfigDir: "",
    codexHome: "",
    statusCommand: false,
  } satisfies Settings;
}

function spec(key: TuningKey) {
  const found = TUNING_SPEC.find((f) => f.key === key);
  if (!found) throw new Error(`no spec for ${key}`);
  return found;
}

type Calls = { cmd: string; args: unknown }[];
type SetArgs = { enabledAgents: Agent[]; tuning?: Tuning; trayIcon?: Settings["trayIcon"] };

/** 설정 창이 부르는 command를 흉내 낸다. `extra`가 undefined가 아닌 값을 돌려주면 그것이 답이다. */
function mockWindow(
  initial: Settings = settingsWith(),
  extra?: (cmd: string, args: unknown) => unknown,
): Calls {
  const calls: Calls = [];
  let state = initial;
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args });
      const answer = extra?.(cmd, args);
      if (answer !== undefined) return answer;
      switch (cmd) {
        case "get_settings":
          return state;
        case "set_settings": {
          const typed = args as SetArgs;
          state = {
            ...state,
            enabledAgents: typed.enabledAgents,
            ...(typed.tuning && { tuning: typed.tuning }),
            ...(typed.trayIcon && { trayIcon: typed.trayIcon }),
          };
          return state;
        }
        case "get_usage":
          return {
            agents: usage.agents.filter(
              (a, i, all) => all.findIndex((b) => b.agent === a.agent) === i,
            ),
          };
        case "get_autostart":
        case "get_autostart_path_warning":
          return false;
        default:
          return undefined;
      }
    },
    { shouldMockEvents: true },
  );
  return calls;
}

const saves = (calls: Calls) => calls.filter((c) => c.cmd === "set_settings").map((c) => c.args);

/** 창을 그리고 분류 하나로 간다(이름은 지금 언어의 사이드바 글자). */
async function openPage(name?: string) {
  const view = render(<SettingsWindow />);
  const nav = await screen.findByRole("navigation", { name: /설정 분류|Settings categories/ });
  if (name) fireEvent.click(within(nav).getByRole("button", { name }));
  return view;
}

const input = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const saveButton = () => screen.getByRole("button", { name: "저장" });

beforeEach(() => setLanguage("ko"));

describe("settings window shell", () => {
  it("lists the six categories with search, and one dashboard button at the bottom", async () => {
    const calls = mockWindow();
    await openPage();
    const nav = screen.getByRole("navigation", { name: "설정 분류" });
    expect(
      within(nav)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual([
      "일반",
      "메뉴바",
      "에이전트",
      "에이전트용 명령",
      "업데이트",
      "조절 값",
      "대시보드 열기",
    ]);
    expect(screen.getByRole("searchbox", { name: "설정 검색" })).toBeTruthy();
    fireEvent.click(within(nav).getByRole("button", { name: "대시보드 열기" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.cmd === "open_dashboard").map((c) => c.args)).toEqual([{}]),
    );
  });

  it("states the scope on each page header: immediate, or save required for tuning", async () => {
    mockWindow();
    await openPage("메뉴바");
    expect(screen.getByText(/바꾸면 바로 적용돼요/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "조절 값" }));
    expect(screen.getByText(/아래 저장을 눌러야 적용돼요/)).toBeTruthy();
  });

  it("gives every settings row on every page a one-line description", async () => {
    mockWindow();
    const { container } = await openPage();
    const nav = screen.getByRole("navigation", { name: "설정 분류" });
    for (const name of ["일반", "메뉴바", "에이전트", "에이전트용 명령", "업데이트", "조절 값"]) {
      fireEvent.click(within(nav).getByRole("button", { name }));
      const rows = container.querySelectorAll('[id^="row-"]');
      expect(rows.length, name).toBeGreaterThan(0);
      for (const row of rows) {
        const text = row.querySelector("[data-setting-desc]")?.textContent ?? "";
        expect(text.trim(), `${name}: ${row.id}`).not.toBe("");
      }
    }
  });

  it("has a hint for every tuning field in both languages", () => {
    for (const [name, messages] of [
      ["ko", ko],
      ["en", en],
    ] as const) {
      for (const key of TUNING_KEYS) {
        expect(messages.tuning.fields[key].hint, `${name} ${key}`).toBeTruthy();
      }
    }
  });
});

describe("settings search", () => {
  it("finds a tuning field, goes to its page and focuses the input", async () => {
    mockWindow();
    await openPage();
    fireEvent.change(screen.getByRole("searchbox", { name: "설정 검색" }), {
      target: { value: "Kiro 간격" },
    });
    fireEvent.click(await screen.findByRole("button", { name: /Kiro 간격.*조절 값/ }));
    await waitFor(() => expect(document.activeElement).toBe(input(/^Kiro 간격/)));
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
  });

  it("matches the one-line description and opens the advanced fold for an advanced field", async () => {
    mockWindow();
    await openPage();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "범위로 보여요" } });
    fireEvent.click(await screen.findByRole("button", { name: /범위 표시 R²/ }));
    await waitFor(() => expect(document.activeElement).toBe(input(/^범위 표시 R²/)));
    expect((screen.getByText(/^고급/).closest("details") as HTMLDetailsElement).open).toBe(true);
  });

  it("focuses the bar order row, which has no single control", async () => {
    mockWindow();
    await openPage();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "막대 순서" } });
    fireEvent.click(await screen.findByRole("button", { name: /막대 순서/ }));
    await waitFor(() => expect(document.activeElement?.id).toBe("row-barOrder"));
  });

  it("says nothing matched on an empty result", async () => {
    mockWindow();
    await openPage();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzzqq" } });
    expect(await screen.findByText("일치하는 설정이 없어요")).toBeTruthy();
  });
});

describe("menu bar page", () => {
  it("draws one bar per enabled agent from the current usage", async () => {
    mockWindow(settingsWith(DEFAULT_TUNING, ["claude", "codex"]));
    await openPage("메뉴바");
    await waitFor(() => expect(screen.getAllByTestId("tray-bar").length).toBeGreaterThan(0));
    // 미리보기 두 개 + 카드 막대(모드 카드 중 "막대"만 막대를 그린다) = 켠 에이전트 수의 배수.
    expect(screen.getAllByTestId("tray-bar").length % 2).toBe(0);
    expect(screen.getAllByText(/% 남음$/).length).toBe(2);
  });

  it("renders three mode cards as a radio group and saves the picked mode at once", async () => {
    const calls = mockWindow();
    await openPage("메뉴바");
    const group = await screen.findByRole("radiogroup", { name: "메뉴바 아이콘" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => (r as HTMLInputElement).value),
    ).toEqual(["bars", "percent", "icon"]);
    expect((within(group).getByRole("radio", { name: "막대" }) as HTMLInputElement).checked).toBe(
      true,
    );
    fireEvent.click(within(group).getByRole("radio", { name: "남은 % 숫자" }));
    await waitFor(() =>
      expect(saves(calls)).toEqual([{ enabledAgents: [...AGENTS], trayIcon: "percent" }]),
    );
    await waitFor(() =>
      expect(
        (within(group).getByRole("radio", { name: "남은 % 숫자" }) as HTMLInputElement).checked,
      ).toBe(true),
    );
    fireEvent.click(within(group).getByRole("radio", { name: "아이콘만" }));
    await waitFor(() =>
      expect(saves(calls)[1]).toEqual({ enabledAgents: [...AGENTS], trayIcon: "icon" }),
    );
  });

  it("keeps the saved mode and reports a failed save", async () => {
    mockWindow(settingsWith(), (cmd) =>
      cmd === "set_settings"
        ? Promise.reject({ kind: "internal", message: "저장 실패" })
        : undefined,
    );
    await openPage("메뉴바");
    const group = await screen.findByRole("radiogroup", { name: "메뉴바 아이콘" });
    fireEvent.click(within(group).getByRole("radio", { name: "남은 % 숫자" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "저장 실패");
    expect((within(group).getByRole("radio", { name: "막대" }) as HTMLInputElement).checked).toBe(
      true,
    );
  });
});

describe("general page", () => {
  it("reads OFF from the OS without enabling autostart", async () => {
    const calls = mockWindow();
    await openPage("일반");
    const control = await screen.findByRole("switch", { name: "로그인 시 시작" });
    expect(control.getAttribute("aria-checked")).toBe("false");
    await waitFor(() => expect(control.hasAttribute("data-disabled")).toBe(false));
    expect(calls.map((c) => c.cmd)).toContain("get_autostart");
    expect(calls.map((c) => c.cmd)).not.toContain("set_autostart");
  });

  it("sets autostart and displays the OS readback rather than the requested state", async () => {
    let readback = false;
    const calls = mockWindow(settingsWith(), (cmd) =>
      cmd === "set_autostart" ? readback : undefined,
    );
    await openPage("일반");
    const control = await screen.findByRole("switch", { name: "로그인 시 시작" });
    await waitFor(() => expect(control.hasAttribute("data-disabled")).toBe(false));
    fireEvent.click(control);
    await waitFor(() => expect(control.hasAttribute("data-disabled")).toBe(false));
    expect(control.getAttribute("aria-checked")).toBe("false");
    readback = true;
    fireEvent.click(control);
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
    expect(calls.filter((c) => c.cmd === "set_autostart").map((c) => c.args)).toEqual([
      { enabled: true },
      { enabled: true },
    ]);
  });

  it("shows autostart errors and keeps the last OS state", async () => {
    mockWindow(settingsWith(), (cmd) => {
      if (cmd === "get_autostart") return true;
      if (cmd === "set_autostart")
        return Promise.reject({ kind: "internal", message: "자동 시작을 변경하지 못했어요." });
    });
    await openPage("일반");
    const control = await screen.findByRole("switch", { name: "로그인 시 시작" });
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
    fireEvent.click(control);
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "자동 시작을 변경하지 못했어요.",
    );
    expect(control.getAttribute("aria-checked")).toBe("true");
  });

  it("keeps autostart disabled and shows an initial OS read error", async () => {
    mockWindow(settingsWith(), (cmd) =>
      cmd === "get_autostart"
        ? Promise.reject({ kind: "internal", message: "자동 시작 상태를 읽지 못했어요." })
        : undefined,
    );
    await openPage("일반");
    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "자동 시작 상태를 읽지 못했어요.",
    );
    expect(
      screen.getByRole("switch", { name: "로그인 시 시작" }).hasAttribute("data-disabled"),
    ).toBe(true);
  });

  it("offers the saved-path hint behind (i) only when Rust reports a non-Applications path", async () => {
    mockWindow(settingsWith(), (cmd) => (cmd === "get_autostart_path_warning" ? true : undefined));
    await openPage("일반");
    const info = await screen.findByRole("button", { name: "자세히" });
    expect(info.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(/경로가 저장돼요/)).toBeNull();
    fireEvent.click(info);
    expect(info.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/경로가 저장돼요/)).toBeTruthy();
    fireEvent.click(info);
    expect(screen.queryByText(/경로가 저장돼요/)).toBeNull();
  });
});

describe("agents page", () => {
  it("disables the last enabled agent so it cannot be turned off", async () => {
    mockWindow(settingsWith(DEFAULT_TUNING, ["kiro"]));
    await openPage("에이전트");
    const kiro = await screen.findByRole("checkbox", { name: "Kiro" });
    expect(kiro.getAttribute("aria-checked")).toBe("true");
    expect(kiro.hasAttribute("data-disabled")).toBe(true);
    expect(screen.getByRole("checkbox", { name: "Claude" }).hasAttribute("data-disabled")).toBe(
      false,
    );
    expect(screen.getByText(/최소 1개는 켜 두세요/)).toBeTruthy();
  });

  it("saves the remaining agents when one is turned off", async () => {
    const calls = mockWindow();
    await openPage("에이전트");
    fireEvent.click(await screen.findByRole("checkbox", { name: "Kiro" }));
    await waitFor(() =>
      expect(saves(calls)).toEqual([{ enabledAgents: ["claude", "codex", "antigravity"] }]),
    );
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Kiro" }).getAttribute("aria-checked")).toBe(
        "false",
      ),
    );
  });

  it("saves the folder on blur and shows the Rust rejection without saving", async () => {
    const calls: { claude: string; codex: string }[] = [];
    mockWindow(settingsWith(), (cmd, args) => {
      if (cmd !== "set_config_dirs") return undefined;
      const typed = args as { claude: string; codex: string };
      calls.push(typed);
      if (typed.claude === "/nope") return Promise.reject("CLAUDE_CONFIG_DIR: no such folder");
      return { ...settingsWith(), claudeConfigDir: typed.claude, codexHome: typed.codex };
    });
    await openPage("에이전트");
    const claude = await screen.findByLabelText(/CLAUDE_CONFIG_DIR/);
    fireEvent.change(claude, { target: { value: "/nope" } });
    fireEvent.blur(claude);
    await screen.findByRole("alert");
    fireEvent.change(claude, { target: { value: "/ok" } });
    fireEvent.blur(claude);
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toEqual({ claude: "/ok", codex: "" });
  });
});

describe("tuning page", () => {
  const tuningPage = async (calls = mockWindow()) => {
    await openPage("조절 값");
    await screen.findByRole("button", { name: "저장" });
    return calls;
  };

  it("is not collapsed: fields and the save bar are visible at once", async () => {
    await tuningPage();
    expect(input(/^Kiro 간격/)).toBeTruthy();
    expect(saveButton().hasAttribute("disabled")).toBe(true);
    expect((screen.getByText(/^고급/).closest("details") as HTMLDetailsElement).open).toBe(false);
  });

  it("renders login warning days and saves zero to turn warnings off", async () => {
    const calls = await tuningPage();
    const control = input(/로그인 만료 미리 알림/);
    expect(control.value).toBe("3");
    fireEvent.change(control, { target: { value: "0" } });
    fireEvent.click(saveButton());
    await waitFor(() => expect((saves(calls)[0] as SetArgs).tuning?.loginWarnDays).toBe(0));
  });

  it("converts between display units and stored units both ways", () => {
    expect(toDisplay("apiIntervalSecs", 300)).toBe("5");
    expect(parseField("5", spec("apiIntervalSecs"))).toEqual({ value: 300 });
    expect(toDisplay("claudeLogTailBytes", 65536)).toBe("64");
    expect(parseField("64", spec("claudeLogTailBytes"))).toEqual({ value: 65536 });
    expect(parseField("0.7", spec("advanced.holdoutTrain"))).toEqual({ value: 0.7 });
    expect(parseField("1.5", spec("apiIntervalSecs"))).toEqual({ error: "정수로 입력하세요." });
    expect(parseField("", spec("lowPercent"))).toEqual({ error: "숫자를 입력하세요." });
  });

  it("finds every Rust tuning field named in a range error, in both languages", () => {
    const keys = TUNING_SPEC.map((s) => s.key);
    const joined = keys.join(", ");
    expect(fieldsInMessage(`Some values are out of range: ${joined}`)).toEqual(keys);
    expect(fieldsInMessage(`tuning 값이 범위를 벗어났어요: ${joined}`)).toEqual(keys);
    expect(fieldsInMessage("toString constructor: __proto__")).toEqual([]);
  });

  it("enables save only after a change and stores minutes as seconds", async () => {
    const calls = await tuningPage();
    fireEvent.change(input(/^Kiro 간격/), { target: { value: "15" } });
    expect(saveButton().hasAttribute("disabled")).toBe(false);
    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(saves(calls)).toEqual([
        { enabledAgents: [...AGENTS], tuning: { ...DEFAULT_TUNING, kiroIntervalSecs: 900 } },
      ]),
    );
  });

  it("rejects values outside the range without saving and marks that field", async () => {
    const calls = await tuningPage();
    fireEvent.change(input(/^경고색 기준/), { target: { value: "100" } });
    fireEvent.click(saveButton());
    expect(saves(calls)).toEqual([]);
    expect(input(/^경고색 기준/).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("1–99% 안이어야 해요.")).toBeTruthy();
    expect(input(/^Kiro 간격/).hasAttribute("aria-invalid")).toBe(false);
  });

  it("shows a server invalid_input on every field it names and opens the advanced fold", async () => {
    const message = "tuning 값이 범위를 벗어났어요: advanced.goodR2, advanced.rangeR2";
    await tuningPage(
      mockWindow(settingsWith(), (cmd) =>
        cmd === "set_settings" ? Promise.reject({ kind: "invalid_input", message }) : undefined,
      ),
    );
    fireEvent.change(input(/^숫자 표시 R²/), { target: { value: "0.2" } });
    fireEvent.click(saveButton());
    expect(await screen.findByText(message)).toBeTruthy();
    expect(input(/^숫자 표시 R²/).getAttribute("aria-invalid")).toBe("true");
    expect(input(/^범위 표시 R²/).getAttribute("aria-invalid")).toBe("true");
    expect((screen.getByText(/^고급/).closest("details") as HTMLDetailsElement).open).toBe(true);
  });

  it("fills defaults with the reset button and saves the default tuning", async () => {
    const changed: Tuning = { ...DEFAULT_TUNING, apiIntervalSecs: 120, lowPercent: 35 };
    const calls = mockWindow(settingsWith(changed));
    await tuningPage(calls);
    expect(input(/^Claude·Codex 간격/).value).toBe("2");
    fireEvent.click(screen.getByRole("button", { name: "기본값으로" }));
    expect(input(/^Claude·Codex 간격/).value).toBe("5");
    fireEvent.click(saveButton());
    await waitFor(() => expect(saves(calls)).toHaveLength(1));
    expect((saves(calls)[0] as SetArgs).tuning).toEqual(DEFAULT_TUNING);
  });
});
