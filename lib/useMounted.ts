"use client";

import { useSyncExternalStore } from "react";

/** false on the server and during hydration, true afterwards. Use it for anything that depends on the current time. */
export function useMounted(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}
