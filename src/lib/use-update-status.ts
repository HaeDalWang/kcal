import { useEffect, useState } from "react";

import { getUpdateStatus, onUpdateStatus, type UpdateStatus } from "@/lib/ipc";

/** 업데이트 상태. 한 번 읽고 `update-status` event로 갱신한다(polling 없음). 못 읽으면 null(줄을 숨긴다). */
export function useUpdateStatus(): [UpdateStatus | null, (next: UpdateStatus) => void] {
  const [status, setStatus] = useState<UpdateStatus | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const unlisteners: (() => void)[] = [];
    const apply = (next: UpdateStatus | null) => {
      // 테스트 mock처럼 빈 응답이면 아직 상태가 없는 것으로 둔다.
      if (!isCancelled && next) setStatus(next);
    };
    onUpdateStatus(apply).then(
      (stop) => (isCancelled ? stop() : unlisteners.push(stop)),
      () => {},
    );
    getUpdateStatus().then(apply, () => {});
    return () => {
      isCancelled = true;
      unlisteners.forEach((stop) => stop());
    };
  }, []);

  return [status, setStatus];
}
