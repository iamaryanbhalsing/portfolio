"use client";

import { useEffect, useRef, useState } from "react";
import { AppPanel } from "./AppPanel";
import {
  SoundscapeEngine,
  DEFAULT_SOUNDSCAPE,
  type LayerId,
  type SoundscapeSettings,
} from "@/lib/soundscape";

const STORAGE_KEY = "portfolio:soundscape";

const LAYERS: { id: LayerId; icon: string; label: string; description: string }[] = [
  { id: "rain", icon: "🌧️", label: "Rain", description: "Filtered soft noise" },
  { id: "pulse", icon: "🥁", label: "Lo-fi pulse", description: "78 BPM kick & hat" },
  { id: "keys", icon: "⌨️", label: "Key clicks", description: "Subtle typing feedback" },
];

function loadSettings(): SoundscapeSettings {
  const fallback = DEFAULT_SOUNDSCAPE;
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SoundscapeSettings>;
    return {
      enabled: { ...fallback.enabled, ...parsed.enabled },
      volume: { ...fallback.volume, ...parsed.volume },
      master: typeof parsed.master === "number" ? parsed.master : fallback.master,
    };
  } catch {
    return fallback;
  }
}

export function SoundscapeMixer({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState<SoundscapeSettings>(loadSettings);
  const engineRef = useRef<SoundscapeEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SoundscapeEngine();
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.apply(settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Preference simply won't persist.
    }
  }, [settings]);

  const toggleLayer = (layer: LayerId) => {
    setSettings((prev) => ({
      ...prev,
      enabled: { ...prev.enabled, [layer]: !prev.enabled[layer] },
    }));
  };

  const setLayerVolume = (layer: LayerId, value: number) => {
    setSettings((prev) => ({
      ...prev,
      volume: { ...prev.volume, [layer]: value },
    }));
  };

  const stopAll = () => {
    setSettings((prev) => ({
      ...prev,
      enabled: { rain: false, pulse: false, keys: false },
    }));
  };

  const anyEnabled = Object.values(settings.enabled).some(Boolean);

  return (
    <AppPanel title="Soundscape Mixer" icon="🎚️" onClose={onClose}>
      <p className="app-muted" style={{ margin: 0 }}>
        Layer ambient sounds on top of the music player. Layers stop when this window closes.
      </p>

      <div className="app-field">
        <div className="app-row" style={{ justifyContent: "space-between" }}>
          <span className="app-section-title">Master volume</span>
          <span className="app-label" style={{ color: "var(--brand)" }}>
            {Math.round(settings.master * 100)}%
          </span>
        </div>
        <input
          className="app-slider"
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.master * 100)}
          onChange={(event) =>
            setSettings((prev) => ({ ...prev, master: Number(event.target.value) / 100 }))
          }
          aria-label="Master volume"
        />
      </div>

      {LAYERS.map((layer) => (
        <div key={layer.id} className="app-toggle-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
          <div className="app-row" style={{ justifyContent: "space-between" }}>
            <div>
              <div className="app-label">
                <span aria-hidden="true">{layer.icon}</span> {layer.label}
              </div>
              <div className="app-muted">{layer.description}</div>
            </div>
            <button
              type="button"
              className="app-switch"
              data-on={settings.enabled[layer.id]}
              onClick={() => toggleLayer(layer.id)}
              aria-label={`Toggle ${layer.label}`}
              aria-pressed={settings.enabled[layer.id]}
            />
          </div>
          <input
            className="app-slider"
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.volume[layer.id] * 100)}
            onChange={(event) => setLayerVolume(layer.id, Number(event.target.value) / 100)}
            aria-label={`${layer.label} volume`}
          />
        </div>
      ))}

      <button type="button" className="app-btn" onClick={stopAll} disabled={!anyEnabled}>
        Stop all layers
      </button>
    </AppPanel>
  );
}
