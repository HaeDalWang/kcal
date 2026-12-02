// 앱 업데이트 command·event 래퍼(docs/decisions/0032). Rust `updater.rs`와 짝을 이룬다. `ipc.ts`가 다시 내보낸다.
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

/** Rust `updater::Phase`. 새 버전 없음 → 찾음 → 받는 중 → 설치함(다음 실행에 적용). */
export type UpdatePhase = "idle" | "available" | "downloading" | "ready";

/** Rust `updater::UpdateStatus`. `checkedAt`은 마지막으로 조회에 성공한 시각(RFC 3339), 조회 전이면 null. */
export type UpdateStatus = {
  phase: UpdatePhase;
  /** `idle`이 아닐 때 새 버전("0.2.0"). */
  version: string | null;
  checkedAt: string | null;
};

/** Rust `updater::UPDATE_STATUS_EVENT`. */
export const UPDATE_STATUS_EVENT = "update-status";

export function getUpdateStatus(): Promise<UpdateStatus> {
  return invoke<UpdateStatus>("get_update_status");
}

/** 지금 조회한다. 실패해도 오류 없이 지금 상태를 돌려준다(`checkedAt`이 그대로일 뿐). */
export function checkUpdate(): Promise<UpdateStatus> {
  return invoke<UpdateStatus>("check_update");
}

/** `available`일 때 받아 설치한다. 실패하면 `AppError`. */
export function installUpdate(): Promise<UpdateStatus> {
  return invoke<UpdateStatus>("install_update");
}

/** `ready`일 때 새 버전으로 다시 시작한다. */
export function restartForUpdate(): Promise<void> {
  return invoke<void>("restart_for_update");
}

export function onUpdateStatus(handler: (status: UpdateStatus) => void): Promise<UnlistenFn> {
  return listen<UpdateStatus>(UPDATE_STATUS_EVENT, (event) => handler(event.payload));
}
