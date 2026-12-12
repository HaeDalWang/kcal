import { useState } from "react";

import { StateText } from "@/components/state-text";
import { SettingRow } from "@/components/settings-row";
import { GROUP_CLASS } from "@/components/tuning-form";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import {
  checkUpdate,
  errorMessage,
  installUpdate,
  restartForUpdate,
  type UpdateMode,
  type UpdateStatus,
} from "@/lib/ipc";
import { useUpdateStatus } from "@/lib/use-update-status";

/** 새 버전 상태를 한 줄로. 조회 전이면 안내, 최신이면 마지막 확인 시각만. "지금 확인" 실패는 따로 회색 한 줄로 보인다. */
export function statusLine(status: UpdateStatus | null): string | null {
  if (!status) return null;
  const { phase, version, checkedAt } = status;
  if (phase === "available" && version) return t.update.available(version);
  if (phase === "downloading" && version) return t.update.downloading(version);
  if (phase === "ready" && version) return t.update.ready(version);
  if (!checkedAt) return t.update.neverChecked;
  return t.update.upToDate(t.update.time(new Date(checkedAt).getTime()));
}

type UpdateSectionProps = {
  version: string | null;
  mode: UpdateMode;
  isSaving: boolean;
  onPickMode: (mode: UpdateMode) => void;
};

const SELECT_CLASS =
  "h-6 rounded-md border border-input bg-background px-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50";

/** 설정 화면의 업데이트 칸: 방식(자동/수동), 현재 버전 + 지금 확인, 새 버전이 있으면 설치·재시작. */
export function UpdateSection({ version, mode, isSaving, onPickMode }: UpdateSectionProps) {
  const [status, setStatus] = useUpdateStatus();
  const [busy, setBusy] = useState<"check" | "install" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // "지금 확인" 실패는 고장이 아니라 다시 해 볼 일이라 회색 Info로 둔다(docs/design.md 4절, 2026-12-08 사용자 결정).
  const [checkFailure, setCheckFailure] = useState<string | null>(null);

  const run = (kind: "check" | "install", action: () => Promise<UpdateStatus>) => {
    setBusy(kind);
    setError(null);
    setCheckFailure(null);
    action()
      .then((next) => next && setStatus(next))
      .catch((reason: unknown) =>
        (kind === "check" ? setCheckFailure : setError)(errorMessage(reason)),
      )
      .finally(() => setBusy(null));
  };

  const line = statusLine(status);
  const isDownloading = status?.phase === "downloading";

  return (
    <div className="flex flex-col">
      <div className={GROUP_CLASS}>
        <SettingRow rowId="updateMode" label={t.update.mode} description={t.update.modeHint[mode]}>
          {(a11y) => (
            <select
              {...a11y}
              value={mode}
              disabled={isSaving}
              onChange={(event) => onPickMode(event.target.value as UpdateMode)}
              className={SELECT_CLASS}
            >
              {(["manual", "auto"] as const).map((choice) => (
                <option key={choice} value={choice}>
                  {t.update.modeOptions[choice]}
                </option>
              ))}
            </select>
          )}
        </SettingRow>
        <SettingRow
          rowId="updateVersion"
          label={
            <>
              {t.update.version}
              {version && (
                <span className="ml-1.5 text-muted-foreground tabular-nums">{version}</span>
              )}
            </>
          }
          description={<span aria-live="polite">{line ?? t.settings.window.versionDesc}</span>}
        >
          {() => (
            <span className="flex items-center gap-1.5">
              {status?.phase === "available" && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={busy !== null}
                  onClick={() => run("install", installUpdate)}
                >
                  {busy === "install" ? t.update.installing : t.update.install}
                </Button>
              )}
              {status?.phase === "ready" && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    restartForUpdate().catch((reason: unknown) => setError(errorMessage(reason)))
                  }
                >
                  {t.update.restart}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={busy !== null || isDownloading}
                onClick={() => run("check", checkUpdate)}
              >
                {busy === "check" ? t.update.checking : t.update.check}
              </Button>
            </span>
          )}
        </SettingRow>
      </div>
      {checkFailure && (
        <StateText kind="setup" className="mt-1 px-1.5">
          {checkFailure}
        </StateText>
      )}
      {error && (
        <p role="alert" className="mt-1 px-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
