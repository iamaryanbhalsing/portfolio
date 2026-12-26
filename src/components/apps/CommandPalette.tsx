"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { APPS } from "@/config/apps";
import { appState, openApp, openTerminal } from "@/lib/appState";
import { OPEN_MUSIC_EVENT, PAUSE_MUSIC_EVENT, useMusicState } from "@/lib/musicState";
import { setSakuraEnabled, useSakura } from "@/lib/sakuraState";

interface PaletteItem {
  id: string;
  group: "Apps" | "Sections" | "Quick actions";
  icon: string;
  label: string;
  description: string;
  keywords: string;
  onSelect: () => void;
}

const SECTIONS = [
  { id: "hero", label: "Home", icon: "🏠" },
  { id: "projects", label: "Projects", icon: "🚀" },
  { id: "skills", label: "Skills", icon: "⚡" },
  { id: "skills-radar", label: "Skill Radar", icon: "📊" },
  { id: "experience", label: "Experience", icon: "🧭" },
  { id: "certifications", label: "Certifications", icon: "📜" },
  { id: "testimonials", label: "Testimonials", icon: "💬" },
  { id: "github", label: "GitHub Activity", icon: "🐙" },
  { id: "about", label: "About", icon: "👤" },
  { id: "contact", label: "Contact", icon: "📨" },
];

export function CommandPalette() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const music = useMusicState();
  const sakuraEnabled = useSakura();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const appItems: PaletteItem[] = APPS.map((app) => ({
      id: `app-${app.id}`,
      group: "Apps",
      icon: app.icon,
      label: app.label,
      description: app.description,
      keywords: `${app.label} ${app.description} ${app.keywords.join(" ")}`,
      onSelect: () => openApp(app.id),
    }));

    const sectionItems: PaletteItem[] = SECTIONS.map((section) => ({
      id: `section-${section.id}`,
      group: "Sections",
      icon: section.icon,
      label: section.label,
      description: `Jump to #${section.id}`,
      keywords: `${section.label} ${section.id} go jump section`,
      onSelect: () => {
        appState.close();
        window.setTimeout(() => {
          document.getElementById(section.id)?.scrollIntoView({ behavior: "smooth" });
        }, 80);
      },
    }));

    const blogItem: PaletteItem = {
      id: "section-blog",
      group: "Sections",
      icon: "✍️",
      label: "Blog",
      description: "Open the writing archive",
      keywords: "blog posts writing articles",
      onSelect: () => {
        router.push("/blog");
      },
    };

    const actionItems: PaletteItem[] = [
      {
        id: "action-terminal",
        group: "Quick actions",
        icon: "💻",
        label: "Open Personal OS terminal",
        description: "Ctrl + `",
        keywords: "terminal shell personal os command",
        onSelect: () => {
          appState.close();
          openTerminal();
        },
      },
      {
        id: "action-music",
        group: "Quick actions",
        icon: music.isPlaying ? "⏸️" : "🎵",
        label: music.isPlaying ? "Pause music" : "Play music",
        description: "Toggle the music player",
        keywords: "music play pause song audio player",
        onSelect: () => {
          appState.close();
          window.dispatchEvent(
            new Event(music.isPlaying ? PAUSE_MUSIC_EVENT : OPEN_MUSIC_EVENT)
          );
        },
      },
      {
        id: "action-sakura",
        group: "Quick actions",
        icon: "🌸",
        label: sakuraEnabled ? "Turn off Sakura rain" : "Turn on Sakura rain",
        description: "Toggle falling petals",
        keywords: "sakura petals rain flowers ambience",
        onSelect: () => {
          appState.close();
          setSakuraEnabled(!sakuraEnabled);
        },
      },
    ];

    return [...appItems, ...sectionItems, blogItem, ...actionItems];
  }, [music.isPlaying, sakuraEnabled, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const terms = q.split(/\s+/);
    return items.filter((item) =>
      terms.every((term) => item.keywords.toLowerCase().includes(term))
    );
  }, [items, query]);

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    appState.close();
    item.onSelect();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelected((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      runItem(filtered[selected]);
    }
  };

  let lastGroup = "";

  return (
    <div
      className="palette-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) appState.close();
      }}
    >
      <div className="palette-window" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="palette-input-wrap">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search apps, sections, actions..."
            aria-label="Search apps, sections, and actions"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="palette-list">
          {filtered.length === 0 && (
            <div className="palette-empty">No matches for &ldquo;{query}&rdquo;</div>
          )}
          {filtered.map((item, index) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {showGroup && <div className="palette-group">{item.group}</div>}
                <button
                  type="button"
                  className="palette-item"
                  data-selected={index === selected}
                  onMouseEnter={() => setSelected(index)}
                  onClick={() => runItem(item)}
                >
                  <span className="palette-icon" aria-hidden="true">{item.icon}</span>
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="palette-footer">
          <span>↑↓ navigate · ↵ select</span>
          <span>
            <kbd>Ctrl</kbd> + <kbd>K</kbd> toggle
          </span>
        </div>
      </div>
    </div>
  );
}
