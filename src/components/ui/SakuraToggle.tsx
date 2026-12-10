"use client";

import { Flower2 } from "lucide-react";
import { toggleSakura, useSakura } from "@/lib/sakuraState";

export function SakuraToggle() {
  const enabled = useSakura();

  return (
    <button
      type="button"
      onClick={toggleSakura}
      aria-pressed={enabled}
      title={enabled ? "Turn sakura rain off" : "Turn sakura rain on"}
      aria-label={enabled ? "Turn sakura rain off" : "Turn sakura rain on"}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs font-medium transition-all duration-200 sm:px-2.5 ${
        enabled
          ? "border-pink-400/40 bg-pink-400/10 text-pink-300 shadow-sm shadow-pink-500/20"
          : "border-border/60 bg-surface/80 text-muted-foreground hover:border-pink-400/30 hover:text-foreground"
      }`}
    >
      <Flower2 className={`h-3.5 w-3.5 ${enabled ? "text-pink-300" : ""}`} />
      <span className="hidden lg:inline">Sakura</span>
    </button>
  );
}
