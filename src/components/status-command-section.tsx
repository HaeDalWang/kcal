import { Switch } from "@base-ui/react/switch";
import { useEffect, useState } from "react";

import { CopyCommand } from "@/components/coach-view";
import { SettingRow } from "@/components/settings-row";
import { GROUP_CLASS, ROW_CLASS } from "@/components/tuning-form";
import { t } from "@/lib/i18n";
import { errorMessage, getStatusCommandLine, setStatusCommand, type Settings } from "@/lib/ipc";

type StatusCommandSectionProps = {
  isOn: boolean;
  onSaved: (settings: Settings) => void;
};

/** 설정 화면의 "에이전트용 조회 명령" 칸(0036): 켬/끔 스위치, 켜져 있으면 실행 파일 전체 경로가 든 명령과 복사 버튼. */
export function StatusCommandSection({ isOn, onSaved }: StatusCommandSectionProps) {
  const [command, setCommand] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOn) return;
    let isActive = true;
    getStatusCommandLine().then(
      (line) => {
        if (isActive) setCommand(line);
      },
      (reason: unknown) => {
        if (isActive) setError(errorMessage(reason));
      },
    );
    return () => {
      isActive = false;
    };
  }, [isOn]);

  const toggle = (checked: boolean) => {
    setIsSaving(true);
    setError(null);
    setStatusCommand(checked).then(
      (saved) => {
        setIsSaving(false);
        onSaved(saved);
      },
      (reason: unknown) => {
        setIsSaving(false);
        setError(errorMessage(reason));
      },
    );
  };

  return (
    <div className="flex flex-col">
      <div className={GROUP_CLASS}>
        <SettingRow
          rowId="statusCommand"
          label={t.settings.statusCommand}
          description={t.settings.window.statusCommandDesc}
          detail={t.settings.statusCommandHint}
        >
          {(a11y) => (
            <Switch.Root
              {...a11y}
              checked={isOn}
              disabled={isSaving}
              onCheckedChange={toggle}
              className="inline-flex h-5 w-8 shrink-0 items-center rounded-full bg-input p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50"
            >
              <Switch.Thumb className="size-4 rounded-full bg-background transition-transform data-checked:translate-x-3 motion-reduce:transition-none" />
            </Switch.Root>
          )}
        </SettingRow>
        {isOn && command && (
          <div className={`${ROW_CLASS} text-sm`}>
            <div className="min-w-0 flex-1">
              <CopyCommand command={command} label={t.settings.statusCommandCopy} wrap />
            </div>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 px-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
