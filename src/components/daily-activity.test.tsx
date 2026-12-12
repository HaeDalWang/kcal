import { render, screen, within } from "@testing-library/react";
import { mockIPC } from "@tauri-apps/api/mocks";
import { expect, it } from "vitest";
import { DailyActivity } from "@/components/daily-activity";
import { ActivityRings } from "@/components/activity-rings";
import type { Agent, MetricsSnapshot, Settings } from "@/lib/ipc";
import settingsFixture from "@/test/fixtures/ipc/settings.json";
import { setLanguage } from "@/lib/i18n";

const day = new Date(2026, 10, 6);
const models = [
  { model: "model-a", tokens: 30 },
  { model: "model-b", tokens: 10 },
];
function serve(agents: Agent[], withModels = true, only?: Agent) {
  const metrics: MetricsSnapshot = {
    computedAt: day.toISOString(),
    agents: agents.map((agent) => ({
      agent,
      recentRequests: 2,
      cacheHitRatio: null,
      barUnit: agent === "kiro" ? "credits" : "percent",
      bars: [],
      hourly: [
        {
          startsAt: new Date(2026, 10, 6, 10).toISOString(),
          requests: 2,
          used: 4,
          models: withModels ? models : [],
        },
      ],
    })),
  };
  mockIPC((cmd) => (cmd === "get_metrics" ? metrics : null), { shouldMockEvents: true });
  return render(
    <DailyActivity
      days={[day]}
      selected={0}
      onSelect={() => {}}
      usages={undefined}
      only={only}
      settings={
        {
          ...settingsFixture,
          enabledAgents: agents,
          tuning: { ...settingsFixture.tuning, kiroDailyCredits: 10 },
        } as Settings
      }
    />,
  );
}

it("single agent with two models renders two segments in large and 40px rings and estimated model rows", async () => {
  const { container } = serve(["claude"]);
  const list = await screen.findByRole("list", {
    name: "시간대별 입력 토큰 비중으로 나눈 추정 몫",
  });
  expect(within(list).getByText("model-a")).toBeTruthy();
  expect(within(list).getByText("3%p · 추정")).toBeTruthy();
  expect(within(list).getByText("1%p · 추정")).toBeTruthy();
  for (const size of ["104", "40"]) {
    const arcs = container.querySelectorAll(`svg[width="${size}"] circle[pathLength]`);
    expect(arcs).toHaveLength(2);
    expect(arcs[0].getAttribute("stroke-dasharray")).toBe(`${(3 / 14) * 100 - 0.8} 100`);
    expect(arcs[1].getAttribute("stroke-dashoffset")).toBe(`${(-3 / 14) * 100}`);
  }
});

it("two agents retain the existing solid ring render and hide model estimates", async () => {
  const { container } = serve(["claude", "codex"]);
  expect(await screen.findAllByText("4", { selector: "span.text-lg" })).toHaveLength(2);
  expect(screen.queryByText("model-a")).toBeNull();
  const actual = container.querySelector('svg[width="104"]');
  const expected = render(
    <ActivityRings
      rings={[
        { agent: "claude", fraction: 4 / 14 },
        { agent: "codex", fraction: 4 / 14 },
      ]}
      size={104}
      stroke={10}
      gap={3}
      label="same"
    />,
  );
  expect(actual?.innerHTML.replace(/<title>.*?<\/title>/, "")).toBe(
    expected.container.querySelector("svg")?.innerHTML.replace(/<title>.*?<\/title>/, ""),
  );
});

it("Kiro keeps solid rings without models", async () => {
  setLanguage("en");
  const first = serve(["kiro"], false);
  await screen.findByText("4", { selector: "span.text-lg" });
  expect(first.container.querySelectorAll('svg[width="104"] circle[pathLength]')).toHaveLength(1);
  expect(screen.queryByText("model-a")).toBeNull();
  first.unmount();
});

it("Kiro with models shows estimated credit rows in English", async () => {
  setLanguage("en");
  const { container } = serve(["kiro"]);
  expect(await screen.findByText("3 credits · Estimated")).toBeTruthy();
  expect(screen.getByText("1 credits · Estimated")).toBeTruthy();
  expect(container.querySelectorAll('svg[width="104"] circle[pathLength]')).toHaveLength(2);
});

it("selecting one tab with two enabled agents keeps the solid ring", async () => {
  const { container } = serve(["claude", "codex"], true, "claude");
  await screen.findByText("4", { selector: "span.text-lg" });
  expect(container.querySelectorAll('svg[width="104"] circle[pathLength]')).toHaveLength(1);
  expect(screen.queryByText("model-a")).toBeNull();
});

it("Antigravity counts requests against its daily request share", async () => {
  setLanguage("ko");
  serve(["antigravity"], false);
  expect(await screen.findByText("요청(단계)")).toBeTruthy();
  expect(screen.getByText("하루 몫 100번")).toBeTruthy();
});

it("Antigravity draws no ring card when metrics have no entry for it (no record file)", async () => {
  setLanguage("ko");
  mockIPC((cmd) => (cmd === "get_metrics" ? { computedAt: day.toISOString(), agents: [] } : null), {
    shouldMockEvents: true,
  });
  const { container } = render(
    <DailyActivity
      days={[day]}
      selected={0}
      onSelect={() => {}}
      usages={undefined}
      settings={{ ...settingsFixture, enabledAgents: ["antigravity"] } as Settings}
    />,
  );
  await new Promise((r) => setTimeout(r, 50));
  expect(container.querySelector("svg")).toBeNull();
  expect(screen.queryByText("기록 없음")).toBeNull();
});
