import { useSyncExternalStore } from "react";

/** Toggle for the optional Doomsday background, shared with Theme Studio. */
const STORAGE_KEY = "portfolio:doomsday";
const DEFAULT_ENABLED = false;

let enabled = DEFAULT_ENABLED;
let initialized = false;
const listeners = new Set<() => void>();

function readPreference(): boolean {
  if (typeof window === "undefined") return DEFAULT_ENABLED;
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("doomsday") ?? params.get("room");
    if (param === "on") return true;
    if (param === "off") return false;
    return window.localStorage.getItem(STORAGE_KEY) === "on";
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

export function setDoomsdayEnabled(next: boolean) {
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

export function useDoomsdayEnabled(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_ENABLED);
}
