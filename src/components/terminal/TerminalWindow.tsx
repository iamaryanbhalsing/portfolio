"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTerminal } from "@/hooks/useTerminal";
import { useTheme } from "@/components/ui/ThemeProvider";
import { TerminalOutput } from "./TerminalOutput";
import { TerminalInput } from "./TerminalInput";
import type { TerminalLine } from "@/lib/terminalTypes";

const BOOT_MESSAGES: { type: TerminalLine["type"]; text: string }[] = [
  { type: "system", text: "AryanOS 2.0 — personal shell" },
  { type: "output", text: "Mounting /dev/portfolio ................ ok" },
  { type: "output", text: "Loading modules: projects · skills · themes · hire" },
  { type: "success", text: "Availability ........................... open" },
  { type: "info", text: "All systems nominal. Type 'help' or run 'now'." },
];

export function TerminalWindow({ onClose }: { onClose: () => void }) {
  const { theme, setTheme, accent, setAccent } = useTheme();
  const [booted, setBooted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const navigate = useCallback(
    (target: string) => {
      onClose();
      window.setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 120);
    },
    [onClose]
  );

  const {
    lines,
    processCommand,
    addLines,
    navigateHistory,
    currentHistoryCommand,
    inputRef,
  } = useTerminal({
    theme,
    accent,
    setTheme,
    setAccent,
    onNavigate: navigate,
    onClose,
  });

  const actions = useMemo(
    () => ({ navigate, close: onClose }),
    [navigate, onClose]
  );

  useEffect(() => {
    const timers = BOOT_MESSAGES.map((message, index) =>
      window.setTimeout(() => {
        addLines([
          {
            id: `boot-${index}`,
            type: message.type,
            content: message.text,
          },
        ]);
        if (index === BOOT_MESSAGES.length - 1) setBooted(true);
      }, 160 + index * 170)
    );

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [addLines]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const frame = requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [lines, booted]);

  return (
    <div className="terminal-overlay" onClick={onClose}>
      <div
        className="terminal-window"
        role="dialog"
        aria-modal="true"
        aria-label="AryanOS personal terminal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="terminal-chrome">
          <div className="terminal-dots">
            <button
              type="button"
              className="terminal-dot terminal-dot-red"
              onClick={onClose}
              aria-label="Close terminal"
            />
            <span className="terminal-dot terminal-dot-yellow" />
            <span className="terminal-dot terminal-dot-green" />
          </div>
          <div className="terminal-title">visitor@portfolio: ~ — personal-os</div>
          <div className="terminal-dots invisible">
            <span className="terminal-dot" />
            <span className="terminal-dot" />
            <span className="terminal-dot" />
          </div>
        </div>

        <div className="terminal-body" ref={containerRef}>
          <TerminalOutput lines={lines} actions={actions} />

          {!booted && (
            <div className="terminal-line system">
              <span className="terminal-text typing-animation">
                starting personal-os...
              </span>
            </div>
          )}

          {booted && (
            <TerminalInput
              ref={inputRef}
              onSubmit={processCommand}
              onHistoryUp={() => navigateHistory("up")}
              onHistoryDown={() => navigateHistory("down")}
              historyValue={currentHistoryCommand}
            />
          )}
        </div>
      </div>
    </div>
  );
}
