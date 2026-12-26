"use client";

import { createContext, useContext, useState, useEffect, useSyncExternalStore, ReactNode } from "react";

type Theme = "dark" | "ocean" | "forest" | "sunset" | "purple";
type Accent = "sky" | "emerald" | "amber" | "rose" | "violet";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
  customHue: number | null;
  setCustomHue: (hue: number | null) => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  accent: "sky",
  setAccent: () => {},
  customHue: null,
  setCustomHue: () => {},
  mounted: false,
});

function applyCustomHue(hue: number | null) {
  const root = document.documentElement;
  const properties = [
    "--brand",
    "--brand-soft",
    "--brand-dark",
    "--brandSecondary",
    "--ring",
  ];

  if (hue === null) {
    properties.forEach((prop) => root.style.removeProperty(prop));
    return;
  }

  const h = ((Math.round(hue) % 360) + 360) % 360;
  root.style.setProperty("--brand", `hsl(${h} 90% 60%)`);
  root.style.setProperty("--brand-soft", `hsl(${h} 85% 50%)`);
  root.style.setProperty("--brand-dark", `hsl(${h} 80% 38%)`);
  root.style.setProperty("--brandSecondary", `hsl(${(h + 100) % 360} 70% 55%)`);
  root.style.setProperty("--ring", `hsl(${h} 90% 60%)`);
}

function getInitialPreferences() {
  const fallback = { theme: "dark" as Theme, accent: "sky" as Accent, customHue: null as number | null };
  if (typeof window === "undefined") return fallback;

  const params = new URLSearchParams(window.location.search);
  const urlTheme = params.get("theme") as Theme | null;
  const urlAccent = params.get("accent") as Accent | null;
  const urlHue = params.get("hue");
  let storedTheme: string | null = null;
  let storedAccent: string | null = null;
  let storedHue: string | null = null;
  try {
    storedTheme = localStorage.getItem("portfolio-theme");
    storedAccent = localStorage.getItem("portfolio-accent");
    storedHue = localStorage.getItem("portfolio-hue");
  } catch {
    // Storage may be blocked; URL params still work.
  }

  const validTheme = [urlTheme, storedTheme].find((t) =>
    THEMES.some((item) => item.key === t)
  ) as Theme | undefined;
  const validAccent = [urlAccent, storedAccent].find((a) =>
    ACCENTS.some((item) => item.key === a)
  ) as Accent | undefined;
  const hueValue = [urlHue, storedHue].find(
    (value) => value !== null && value.trim() !== "" && !Number.isNaN(Number(value))
  );

  return {
    theme: validTheme ?? fallback.theme,
    accent: validAccent ?? fallback.accent,
    customHue: hueValue ? Number(hueValue) : null,
  };
}

const subscribeNoop = () => () => {};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(getInitialPreferences);
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [accent, setAccent] = useState<Accent>(initial.accent);
  const [customHue, setCustomHue] = useState<number | null>(initial.customHue);
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("portfolio-theme", theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-accent", accent);
    localStorage.setItem("portfolio-accent", accent);
  }, [accent, mounted]);

  useEffect(() => {
    if (!mounted) return;
    applyCustomHue(customHue);
    if (customHue === null) localStorage.removeItem("portfolio-hue");
    else localStorage.setItem("portfolio-hue", String(customHue));
  }, [customHue, mounted]);

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, accent, setAccent, customHue, setCustomHue, mounted }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

const THEMES: { key: Theme; label: string; icon: string }[] = [
  { key: "dark", label: "Midnight", icon: "🌙" },
  { key: "ocean", label: "Ocean", icon: "🌊" },
  { key: "forest", label: "Forest", icon: "🌿" },
  { key: "sunset", label: "Sunset", icon: "🌅" },
  { key: "purple", label: "Purple", icon: "🔮" },
];

const ACCENTS: { key: Accent; label: string; color: string }[] = [
  { key: "sky", label: "Sky", color: "#38BDF8" },
  { key: "emerald", label: "Emerald", color: "#34D399" },
  { key: "amber", label: "Amber", color: "#FBBF24" },
  { key: "rose", label: "Rose", color: "#FB7185" },
  { key: "violet", label: "Violet", color: "#A855F7" },
];

export function ThemeToggle() {
  const { theme, setTheme, mounted } = useTheme();

  const cycleTheme = () => {
    const idx = THEMES.findIndex((t) => t.key === theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setTheme(next.key);
  };

  const current = THEMES.find((t) => t.key === theme);

  return (
    <button
      onClick={cycleTheme}
      className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium border border-border/60 bg-surface/80 text-muted-foreground hover:text-foreground hover:border-brand/30 transition-all duration-200"
      title={mounted ? `Theme: ${current?.label}` : "Theme"}
      aria-label={mounted ? `Theme: ${current?.label}` : "Theme"}
    >
      {mounted ? (
        <>
          <span className="leading-none">{current?.icon}</span>
          <span className="hidden lg:inline">{current?.label}</span>
        </>
      ) : (
        <span className="leading-none">{"\u2600\uFE0F"}</span>
      )}
    </button>
  );
}

export { THEMES, ACCENTS };
export type { Theme, Accent };
