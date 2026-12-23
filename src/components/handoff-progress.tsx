// Claude에게 맡긴 동안의 진행(0040): 단계 3개(보냄 → 생각 → 쓰는 중), 실제로 쓴 양, 지난 시간. 모르는 %는 보이지 않는다.
// 두 패널(안내문 줄이기·규칙 옮기기)이 같이 쓴다. 1초 타이머는 이 칸이 떠 있는 동안만 돈다.
import { Check, Circle, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { progressAmountText, progressElapsedText } from "@/lib/check-copy";
import { t } from "@/lib/i18n";
import { onHandoffProgress, type HandoffPhase, type HandoffProgress } from "@/lib/ipc";

const PHASES: readonly HandoffPhase[] = ["sending", "thinking", "writing"];
const ICON = "size-3 shrink-0";

/** `kind`는 쓴 양을 글자로 셀지 규칙으로 셀지. */
export function HandoffProgressSteps({
  id,
  kind,
  timeoutSecs,
}: {
  id: string;
  kind: "handoff" | "rules";
  timeoutSecs: number;
}) {
  const [progress, setProgress] = useState<HandoffProgress | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const statusRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let isCancelled = false;
    let unlisten: (() => void) | undefined;
    onHandoffProgress((next) => {
      if (next.id === id) setProgress(next);
    }).then(
      (stop) => (isCancelled ? stop() : (unlisten = stop)),
      // 진행을 못 받아도 결과는 command 응답으로 온다. 단계는 "보내는 중"에 머문다.
      (reason: unknown) => console.error("handoff progress listen failed", reason),
    );
    return () => {
      isCancelled = true;
      unlisten?.();
    };
  }, [id]);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const copy = t.checks.progress;
  const current = PHASES.indexOf(progress?.phase ?? "sending");
  const labels = [
    { active: copy.sending, done: copy.sent },
    { active: copy.thinking, done: copy.thought },
    // 마지막 단계는 끝나면 결과가 이 칸을 대신한다.
    { active: kind === "rules" ? copy.writingRules : copy.writing, done: "" },
  ];
  const amount =
    progress?.phase === "writing" && progress.done > 0
      ? progressAmountText(kind, progress.done, progress.total)
      : null;
  const announced = labels[current].active;

  // 알림 영역은 비워 둔 채 그린 뒤 채운다. 단계 문구만 넣어 단계가 바뀔 때만 읽힌다(초·글자 수 없음).
  useEffect(() => {
    if (statusRef.current) statusRef.current.textContent = announced;
  }, [announced]);

  return (
    <div className="flex flex-col gap-0.5 text-[11px] tabular-nums">
      <p ref={statusRef} role="status" className="sr-only" />
      <ul className="flex flex-col gap-0.5">
        {labels.map((label, i) => (
          <li
            key={label.active}
            className={`flex items-start gap-1.5 ${i > current ? "text-muted-foreground" : ""}`}
          >
            <span aria-hidden className="flex h-[1.5em] items-center">
              {i < current ? (
                <Check className={`${ICON} text-muted-foreground`} />
              ) : i === current ? (
                <LoaderCircle className={`${ICON} animate-spin motion-reduce:animate-none`} />
              ) : (
                <Circle className={ICON} />
              )}
            </span>
            <span>
              {i < current ? label.done : label.active}
              {i === current && amount && ` · ${amount}`}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground">{progressElapsedText(elapsed, timeoutSecs)}</p>
    </div>
  );
}
