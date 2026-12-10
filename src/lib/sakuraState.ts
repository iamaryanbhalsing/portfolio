import { useSyncExternalStore } from "react";

/**
 * Tiny external store for the sakura rain ambiance so the navbar toggle and
 * the background canvas stay in sync. The preference persists locally.
 */
const STORAGE_KEY = "portfolio:sakura-rain";
const DEFAULT_ENABLED = false;

let enabled = DEFAULT_ENABLED;
let initialized = false;
const listeners = new Set<() => void>();

function readPreference(): boolean {
  if (typeof window === "undefined") return DEFAULT_ENABLED;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    // Ignore storage failures (private mode, blocked storage, etc.).
  }
  return DEFAULT_ENABLED;
}

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  enabled = readPreference();
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function setSakuraEnabled(next: boolean) {
  ensureInitialized();
  if (enabled === next) return;
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Preference simply won't persist; the session still works.
  }
  emit();
}

export function toggleSakura() {
  ensureInitialized();
  setSakuraEnabled(!enabled);
}

function subscribe(listener: () => void) {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  ensureInitialized();
  return enabled;
}

function getServerSnapshot() {
  return DEFAULT_ENABLED;
}

export function useSakura(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
