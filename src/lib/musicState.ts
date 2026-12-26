import { useSyncExternalStore } from "react";
import { defaultTrack } from "@/config/music";

/**
 * Tiny external store for the music player so other widgets (like the
 * Living Now status panel) can subscribe without prop drilling.
 */
export interface MusicSnapshot {
  isPlaying: boolean;
  title: string;
  artist: string;
  bpm: number;
}

/** Fired on `window` to open the music player and start playback. */
export const OPEN_MUSIC_EVENT = "portfolio:open-music";
/** Fired on `window` to pause playback from the command palette. */
export const PAUSE_MUSIC_EVENT = "portfolio:pause-music";

let snapshot: MusicSnapshot = {
  isPlaying: false,
  title: defaultTrack.title,
  artist: defaultTrack.artist,
  bpm: defaultTrack.bpm,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const musicState = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot() {
    return snapshot;
  },
  update(partial: Partial<MusicSnapshot>) {
    const next = { ...snapshot, ...partial };
    if (
      next.isPlaying === snapshot.isPlaying &&
      next.title === snapshot.title &&
      next.artist === snapshot.artist &&
      next.bpm === snapshot.bpm
    ) {
      return;
    }
    snapshot = next;
    emit();
  },
};

export function useMusicState(): MusicSnapshot {
  return useSyncExternalStore(
    musicState.subscribe,
    musicState.getSnapshot,
    musicState.getSnapshot
  );
}
