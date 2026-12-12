import { BatteryFull, Wifi } from "lucide-react";

import { rowDomId, controlId } from "@/components/settings-row";
import { minRemaining, useUsageSnapshot } from "@/components/usage-popover";
import { CAPTION_CLASS, GROUP_CLASS, ROW_CLASS } from "@/components/tuning-form";
import { AGENT_COLOR, AGENT_LABEL } from "@/lib/agents";
import { t } from "@/lib/i18n";
import { AGENTS, type Agent, type AgentUsage, type Settings, type TrayIcon } from "@/lib/ipc";

const IS_MAC = navigator.userAgent.includes("Mac");
const MODES = ["bars", "percent", "icon"] as const;
/** 메뉴바 아이콘 높이(pt). Rust `tray/icon.rs` SPEC과 같은 비율(24×18). */
const GLYPH_HEIGHT = 18;
const BAR_GAP = 2;
const BAR_MAX = 3;

type Bar = { agent: Agent; remaining: number | null };

/** 켠 에이전트의 가장 급한 창 남은 %(Rust `tray::bars`와 같은 순서·값). 값이 하나도 없으면 막대 대신 불꽃. */
export function barsFor(settings: Settings, agents: AgentUsage[], now: number): Bar[] {
  return AGENTS.filter((agent) => settings.enabledAgents.includes(agent)).flatMap((agent) => {
    const usage = agents.find((u) => u.agent === agent);
    return usage ? [{ agent, remaining: minRemaining(usage, now) }] : [];
  });
}

/** 막대 두께: 다 들어가도록 줄인다(최대 3, 최소 1). */
export function barThickness(count: number): number {
  const room = Math.floor((GLYPH_HEIGHT - Math.max(0, count - 1) * BAR_GAP) / Math.max(1, count));
  return Math.max(1, Math.min(BAR_MAX, room));
}

/** `docs/assets/tray.svg` 불꽃(심박선 뚫림). 한 색. */
function Flame({ className }: { className?: string }) {
  return (
    <svg viewBox="62 64 388 388" className={className} aria-hidden>
      <defs>
        <mask id="kcal-flame-cut">
          <rect x="0" y="0" width="512" height="512" fill="#fff" />
          <polyline
            points="96,334 196,334 222,286 254,386 282,300 300,334 416,334"
            fill="none"
            stroke="#000"
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path
        mask="url(#kcal-flame-cut)"
        fill="currentColor"
        d="M256 70 C 300 146, 388 196, 388 314 C 388 392, 328 446, 256 446 C 184 446, 124 392, 124 314 C 124 244, 168 204, 196 154 C 204 204, 224 230, 248 240 C 240 184, 236 126, 256 70 Z"
      />
    </svg>
  );
}

/** 메뉴바 아이콘 하나. macOS는 단색(template, 트랙 알파 약 35%), 그 밖은 에이전트 색 + 회색 트랙. */
export function TrayGlyph({ mode, bars }: { mode: TrayIcon; bars: Bar[] }) {
  const known = bars.filter((bar) => bar.remaining !== null);
  if (mode === "bars" && known.length > 0) {
    const height = barThickness(bars.length);
    return (
      <span
        className="flex w-6 flex-col justify-center px-px"
        style={{ height: GLYPH_HEIGHT, gap: BAR_GAP }}
      >
        {bars.map((bar) => (
          <span
            key={bar.agent}
            data-testid="tray-bar"
            className={IS_MAC ? "bg-current/35" : "bg-neutral-500"}
            style={{ height }}
          >
            <span
              className={IS_MAC ? "block h-full bg-current" : "block h-full"}
              style={{
                width: `${bar.remaining ?? 0}%`,
                ...(IS_MAC ? {} : { backgroundColor: AGENT_COLOR[bar.agent] }),
              }}
            />
          </span>
        ))}
      </span>
    );
  }
  const lowest =
    known.length > 0 ? Math.round(Math.min(...known.map((b) => b.remaining ?? 100))) : null;
  return (
    <span className="flex items-center gap-0.5" style={{ height: GLYPH_HEIGHT }}>
      <Flame className="size-4" />
      {mode === "percent" && lowest !== null && (
        <span className="text-[13px] font-medium tabular-nums">{lowest}%</span>
      )}
    </span>
  );
}

/** 가짜 메뉴바 한 줄(밝음·어두움). `isLarge`면 아이콘에 얇은 링. */
function MenuBar({
  mode,
  bars,
  isDark,
  isLarge,
  label,
}: {
  mode: TrayIcon;
  bars: Bar[];
  isDark: boolean;
  isLarge?: boolean;
  label?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex items-center justify-end gap-3 rounded-md px-3 ${isLarge ? "h-7" : "h-6"} ${isDark ? "bg-neutral-800 text-white" : "bg-neutral-100 text-black"}`}
    >
      <span className={`rounded px-1 py-0.5 ${isLarge ? "ring-1 ring-primary/60" : ""}`}>
        <TrayGlyph mode={mode} bars={bars} />
      </span>
      <Wifi className="size-3.5" aria-hidden />
      <BatteryFull className="size-4" aria-hidden />
    </div>
  );
}

type MenuBarPageProps = {
  settings: Settings;
  isSaving: boolean;
  onPick: (mode: TrayIcon) => void;
};

/** 설정 창 "메뉴바" 페이지: 미리보기(지금 값), 모드 카드, 막대 순서. */
export function MenuBarPage({ settings, isSaving, onPick }: MenuBarPageProps) {
  const { snapshot, now } = useUsageSnapshot();
  const text = t.settings.window.menubar;
  const bars = barsFor(settings, snapshot?.agents ?? [], now);
  const hasValue = bars.some((bar) => bar.remaining !== null);
  const mode = settings.trayIcon;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <p className={CAPTION_CLASS}>{text.preview}</p>
        <div className="grid grid-cols-2 gap-2">
          <MenuBar mode={mode} bars={bars} isDark={false} isLarge label={text.light} />
          <MenuBar mode={mode} bars={bars} isDark isLarge label={text.dark} />
        </div>
        {!hasValue && <p className="px-1.5 text-xs text-muted-foreground">{text.noUsage}</p>}
      </div>
      <fieldset
        id={rowDomId("trayIcon")}
        data-setting-row="trayIcon"
        className="flex scroll-mt-2 flex-col"
      >
        <legend className={CAPTION_CLASS}>{text.choose}</legend>
        <p data-setting-desc className="mb-1.5 px-1.5 text-xs text-muted-foreground">
          {text.chooseDesc}
        </p>
        <div role="radiogroup" aria-label={text.choose} className="grid grid-cols-3 gap-2">
          {MODES.map((choice) => {
            const isOn = choice === mode;
            return (
              <label
                key={choice}
                className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border p-2 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring ${isOn ? "border-primary bg-muted/50" : "border-border"}`}
              >
                <MenuBar mode={choice} bars={bars} isDark={false} />
                <span className="flex items-center gap-1.5 text-sm">
                  <input
                    type="radio"
                    name="trayIcon"
                    id={isOn ? controlId("trayIcon") : undefined}
                    value={choice}
                    aria-label={t.settings.trayIconOptions[choice]}
                    checked={isOn}
                    disabled={isSaving}
                    onChange={() => onPick(choice)}
                    className="size-3.5 accent-primary outline-none"
                  />
                  {t.settings.trayIconOptions[choice]}
                </span>
                <span className="text-xs text-muted-foreground">{text.modes[choice].desc}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div
        id={rowDomId("barOrder")}
        data-setting-row="barOrder"
        tabIndex={-1}
        className="flex scroll-mt-2 flex-col"
      >
        <p className={CAPTION_CLASS}>{text.order}</p>
        <p data-setting-desc className="mb-1.5 px-1.5 text-xs text-muted-foreground">
          {text.orderDesc}
        </p>
        <div className={GROUP_CLASS}>
          {bars.map((bar, i) => (
            <div key={bar.agent} className={`${ROW_CLASS} text-sm`}>
              <span className="w-4 text-xs text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex-1">{AGENT_LABEL[bar.agent]}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {bar.remaining === null
                  ? text.noValue
                  : text.left(String(Math.round(bar.remaining)))}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-1 px-1.5 text-xs text-muted-foreground">{text.orderNote}</p>
      </div>
    </div>
  );
}
