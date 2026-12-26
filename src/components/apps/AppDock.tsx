"use client";

import { useEffect, useRef, useState } from "react";
import { Grid2X2, Search } from "lucide-react";
import { APPS } from "@/config/apps";
import { appState, openApp } from "@/lib/appState";
import { useCursorState } from "@/components/cursor/CursorProvider";

export function AppDock() {
  const [isOpen, setIsOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const cursorHandlers = useCursorState("button");

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={dockRef} className="apps-launcher">
      {isOpen && (
        <div className="apps-launcher-menu">
          <div className="app-row" style={{ marginBottom: "0.6rem", justifyContent: "space-between" }}>
            <span className="app-section-title">Personal OS Apps</span>
            <button
              type="button"
              className="app-btn"
              onClick={() => {
                setIsOpen(false);
                appState.open("palette");
              }}
            >
              <Search className="h-3 w-3 inline mr-1" />
              Search
            </button>
          </div>
          <div className="apps-launcher-grid">
            {APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                className="apps-launcher-item"
                onClick={() => {
                  setIsOpen(false);
                  openApp(app.id);
                }}
              >
                <span aria-hidden="true">{app.icon}</span>
                <span>
                  <strong>{app.label}</strong>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        {...cursorHandlers}
        className="apps-launcher-btn"
        data-open={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Personal OS Apps (Ctrl+K for search)"
        aria-label="Open personal OS apps"
        aria-expanded={isOpen}
      >
        <Grid2X2 className="h-5 w-5" />
      </button>
    </div>
  );
}
