import { useSyncExternalStore } from "react";
import type { AppId } from "@/config/apps";

export type ActiveApp = AppId | "palette" | null;

/** Fired on `window` with an `ActiveApp` detail to open an app or the palette. */
export const OPEN_APP_EVENT = "portfolio:open-app";
/** Fired on `window` to open the Personal OS terminal from other widgets. */
export const OPEN_TERMINAL_EVENT = "portfolio:open-terminal";

let activeApp: ActiveApp = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const appState = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot(): ActiveApp {
    return activeApp;
  },
  getServerSnapshot(): ActiveApp {
    return null;
  },
  open(app: ActiveApp) {
    if (!app || activeApp === app) return;
    activeApp = app;
    emit();
  },
  close() {
    if (activeApp === null) return;
    activeApp = null;
    emit();
  },
  toggle(app: Exclude<ActiveApp, null>) {
    activeApp = activeApp === app ? null : app;
    emit();
  },
};

export function useActiveApp(): ActiveApp {
  return useSyncExternalStore(
    appState.subscribe,
    appState.getSnapshot,
    appState.getServerSnapshot
  );
}

/** Open an app from anywhere (widgets, terminal, palette). */
export function openApp(app: Exclude<ActiveApp, null>) {
  if (typeof window === "undefined") return;
  appState.open(app);
  window.dispatchEvent(new CustomEvent(OPEN_APP_EVENT, { detail: app }));
}

export function openTerminal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_TERMINAL_EVENT));
}
