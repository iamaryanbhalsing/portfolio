"use client";

import type { TerminalLine, WidgetActions } from "@/lib/terminalTypes";
import { ProjectsWidget } from "./widgets/ProjectsWidget";
import { SkillsWidget } from "./widgets/SkillsWidget";
import { HireWidget } from "./widgets/HireWidget";
import { HackWidget } from "./widgets/HackWidget";

function LineContent({ line, actions }: { line: TerminalLine; actions: WidgetActions }) {
  const classMap: Record<string, string> = {
    input: "terminal-input-line",
    output: "terminal-output",
    error: "terminal-error",
    system: "terminal-system",
    success: "terminal-success",
    info: "terminal-info",
    ascii: "terminal-ascii",
  };

  if (line.type === "input") {
    return (
      <div className="terminal-line">
        <span className="terminal-prompt">visitor@portfolio:~$</span>
        <span className="terminal-input-text">{line.content}</span>
      </div>
    );
  }

  if (line.type === "widget" && line.widget) {
    switch (line.widget.kind) {
      case "projects":
        return (
          <ProjectsWidget
            initialFilter={line.widget.initialFilter}
            actions={actions}
          />
        );
      case "skills":
        return (
          <SkillsWidget
            initialCategory={line.widget.initialCategory}
            actions={actions}
          />
        );
      case "hire":
        return <HireWidget actions={actions} />;
      case "hack":
        return <HackWidget />;
      default:
        return null;
    }
  }

  if (line.type === "ascii") {
    return (
      <pre className="terminal-ascii">
        <code>{line.content}</code>
      </pre>
    );
  }

  return (
    <div className={`terminal-line ${classMap[line.type] || ""}`}>
      <span>{line.content}</span>
    </div>
  );
}

export function TerminalOutput({
  lines,
  actions,
}: {
  lines: TerminalLine[];
  actions: WidgetActions;
}) {
  return (
    <div className="terminal-output-area">
      {lines.map((line) => (
        <LineContent key={line.id} line={line} actions={actions} />
      ))}
    </div>
  );
}
