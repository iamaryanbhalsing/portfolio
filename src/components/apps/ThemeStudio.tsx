"use client";

import { useState } from "react";
import { AppPanel } from "./AppPanel";
import {
  useTheme,
  THEMES,
  ACCENTS,
  type Theme,
  type Accent,
} from "@/components/ui/ThemeProvider";
import { useSakura, setSakuraEnabled } from "@/lib/sakuraState";
import { useMeshEnabled, setMeshEnabled } from "@/lib/meshState";
import { useDoomsdayEnabled, setDoomsdayEnabled } from "@/lib/doomsdayState";
import { useCursorContext } from "@/components/cursor/CursorProvider";
import { CURSOR_THEMES, type CursorThemeKey } from "@/components/cursor/CursorThemes";

export function ThemeStudio({ onClose }: { onClose: () => void }) {
  const { theme, setTheme, accent, setAccent, customHue, setCustomHue, mounted } = useTheme();
  const sakura = useSakura();
  const mesh = useMeshEnabled();
  const doomsday = useDoomsdayEnabled();
  const { cursorTheme, setCursorTheme } = useCursorContext();
  const [copied, setCopied] = useState<"link" | "css" | null>(null);

  const copy = async (value: string, key: "link" | "css") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  const shareLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("theme", theme);
    url.searchParams.set("accent", accent);
    if (customHue !== null) url.searchParams.set("hue", String(customHue));
    else url.searchParams.delete("hue");
    if (doomsday) url.searchParams.set("doomsday", "on");
    else url.searchParams.delete("doomsday");
    void copy(url.toString(), "link");
  };

  const copyCss = () => {
    const h = customHue ?? 199;
    const secondary = (h + 100) % 360;
    const snippet = `:root {\n  --brand: hsl(${h} 90% 60%);\n  --brandSecondary: hsl(${secondary} 70% 55%);\n}`;
    void copy(snippet, "css");
  };

  return (
    <AppPanel title="Theme Studio" icon="🎨" onClose={onClose}>
      <p className="app-muted" style={{ margin: 0 }}>
        Personalize the palette and ambience. Choices are saved locally and can be shared by link.
      </p>

      <div className="app-field">
        <span className="app-section-title">Theme</span>
        <div className="app-chip-grid">
          {THEMES.map((item) => (
            <button
              key={item.key}
              type="button"
              className="app-chip"
              data-active={mounted && theme === item.key}
              onClick={() => setTheme(item.key as Theme)}
            >
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="app-field">
        <span className="app-section-title">Accent</span>
        <div className="app-chip-grid">
          {ACCENTS.map((item) => (
            <button
              key={item.key}
              type="button"
              className="app-chip"
              data-active={mounted && accent === item.key && customHue === null}
              onClick={() => {
                setAccent(item.key as Accent);
                setCustomHue(null);
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: "inline-block",
                  width: "0.55rem",
                  height: "0.55rem",
                  borderRadius: "50%",
                  background: item.color,
                  marginRight: "0.35rem",
                }}
              />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="app-field">
        <div className="app-row" style={{ justifyContent: "space-between" }}>
          <span className="app-section-title">Custom hue</span>
          <button
            type="button"
            className="app-btn"
            disabled={customHue === null}
            onClick={() => setCustomHue(null)}
          >
            Reset
          </button>
        </div>
        <input
          className="app-slider"
          type="range"
          min={0}
          max={359}
          value={customHue ?? 199}
          onChange={(event) => setCustomHue(Number(event.target.value))}
          aria-label="Custom accent hue"
        />
        <div className="app-row" style={{ justifyContent: "space-between" }}>
          <span className="app-muted">Drag to override the accent color</span>
          <span className="app-label" style={{ color: "var(--brand)" }}>
            {customHue !== null ? `${customHue}°` : "Preset"}
          </span>
        </div>
      </div>

      <div className="app-field">
        <span className="app-section-title">Ambience</span>
        <div className="app-toggle-row">
          <div>
            <div className="app-label">Sakura rain 🌸</div>
            <div className="app-muted">Falling petals in the background</div>
          </div>
          <button
            type="button"
            className="app-switch"
            data-on={sakura}
            onClick={() => setSakuraEnabled(!sakura)}
            aria-label="Toggle Sakura rain"
            aria-pressed={sakura}
          />
        </div>
        <div className="app-toggle-row">
          <div>
            <div className="app-label">Animated mesh ⚡</div>
            <div className="app-muted">Audio-reactive node network</div>
          </div>
          <button
            type="button"
            className="app-switch"
            data-on={mesh}
            onClick={() => setMeshEnabled(!mesh)}
            aria-label="Toggle animated mesh"
            aria-pressed={mesh}
          />
        </div>
        <div className="app-toggle-row">
          <div>
            <div className="app-label">Doomsday 🌑</div>
            <div className="app-muted">Dark 3D light, dense dust &amp; floating fragments</div>
          </div>
          <button
            type="button"
            className="app-switch"
            data-on={doomsday}
            onClick={() => setDoomsdayEnabled(!doomsday)}
            aria-label="Toggle Doomsday background"
            aria-pressed={doomsday}
          />
        </div>
      </div>

      <div className="app-field">
        <span className="app-section-title">Cursor theme</span>
        <div className="app-chip-grid">
          {(Object.keys(CURSOR_THEMES) as CursorThemeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className="app-chip"
              data-active={cursorTheme === key}
              onClick={() => setCursorTheme(key)}
            >
              <span aria-hidden="true">{CURSOR_THEMES[key].icon}</span> {CURSOR_THEMES[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="app-row">
        <button type="button" className="app-btn app-btn-primary" onClick={shareLink}>
          {copied === "link" ? "Link copied ✓" : "Copy share link"}
        </button>
        <button type="button" className="app-btn" onClick={copyCss}>
          {copied === "css" ? "CSS copied ✓" : "Copy CSS"}
        </button>
      </div>
    </AppPanel>
  );
}
