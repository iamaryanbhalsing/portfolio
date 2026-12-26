import { useSyncExternalStore } from "react";

/** Toggle for the animated background mesh, shared with Theme Studio. */
const STORAGE_KEY = "portfolio:mesh-animation";
const DEFAULT_ENABLED = true;

let enabled = DEFAULT_ENABLED;
let initialized = false;
const listeners = new Set<() => void>();

function readPreference(): boolean {
  if (typeof window === "undefined") return DEFAULT_ENABLED;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return DEFAULT_ENABLED;
  }
}

function ensureInitialized() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  enabled = readPreference();
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function setMeshEnabled(next: boolean) {
  ensureInitialized();
  if (enabled === next) return;
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Preference won't persist, but the current session still updates.
  }
  emit();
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

export function useMeshEnabled(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_ENABLED);
}
