// Demo backend for applying an Optimize card in the tour (`demo.html?scene=tour`), the same idea as
// demo-diagnose.ts: preview, apply and Undo answer from memory, so the card really moves to "fixed".
// Invented paths only; nothing is read from the machine. Not part of the app bundle.
import type { InvokeArgs } from "@tauri-apps/api/core";
import { CHECK_TARGET_PREFIX, type AppliedSwitch, type CheckPreview } from "@/lib/ipc";
import { DASHBOARD_CHECKS } from "@/test/preview/checks-fixtures";

const BEFORE_HASH = "5d20a7c1e94b83f6";

/** Returns a handler for the check commands, or `undefined` for commands it does not own. */
export function optimizeBackend() {
  let log: AppliedSwitch[] = [];
  let fixed: string | null = null;
  const entry = (action: "apply" | "undo", id: string, file: string): AppliedSwitch => ({
    id: `demo-check-${action}`,
    at: new Date().toISOString(),
    action,
    target: `${CHECK_TARGET_PREFIX}${id}`,
    agent: "claude",
    name: "Thinking-depth line",
    file,
    backup: `${file}.kcal-20261115T093000000Z.bak`,
    enabled: action === "apply",
    tokens: null,
    afterHash: "b7e4019c6a2df358",
    undoCommand: `cp '${file}.kcal-20261115T093000000Z.bak' '${file}'`,
    undoOf: action === "undo" ? "demo-check-apply" : null,
  });
  return (cmd: string, payload: InvokeArgs | undefined): unknown => {
    const args = payload as Record<string, unknown> | undefined;
    const check = DASHBOARD_CHECKS.find((c) => c.id === (args?.id ?? fixed));
    switch (cmd) {
      case "get_checks":
        return fixed === null ? undefined : DASHBOARD_CHECKS.filter((c) => c.id !== fixed);
      case "get_coach_log":
        return log.length > 0 ? log : undefined;
      case "preview_check": {
        const option = check?.options.find((o) => o.id === args?.option);
        if (!check || !option) throw new Error("Unknown demo check.");
        return {
          id: check.id,
          option: option.id,
          file: check.file,
          changes: option.changes,
          beforeHash: BEFORE_HASH,
        } satisfies CheckPreview;
      }
      case "apply_check":
        if (!check) throw new Error("Unknown demo check.");
        fixed = check.id;
        log = [entry("apply", check.id, check.file)];
        return log[0];
      case "undo_switch": {
        if (args?.id !== "demo-check-apply" || !check) return undefined;
        log = [entry("undo", check.id, check.file), ...log];
        fixed = null;
        return log[0];
      }
      default:
        return undefined;
    }
  };
}
