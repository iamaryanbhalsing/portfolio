"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

interface AppPanelProps {
  title: string;
  icon: string;
  onClose: () => void;
  children: ReactNode;
}

export function AppPanel({ title, icon, onClose, children }: AppPanelProps) {
  return (
    <div
      className="app-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="app-window"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="app-window-header">
          <div className="app-window-title">
            <span aria-hidden="true">{icon}</span>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="app-window-close"
            onClick={onClose}
            aria-label={`Close ${title}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="app-window-body">{children}</div>
      </div>
    </div>
  );
}
