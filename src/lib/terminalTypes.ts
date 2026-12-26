import type { ProjectCategory } from "@/config/projects";
import type { AppId } from "@/config/apps";

export type TerminalLineType =
  | "input"
  | "output"
  | "error"
  | "system"
  | "success"
  | "info"
  | "ascii"
  | "widget";

export type TerminalWidget =
  | { kind: "projects"; initialFilter?: ProjectCategory | "all" }
  | { kind: "skills"; initialCategory?: string }
  | { kind: "hire" }
  | { kind: "hack" };

export interface TerminalLine {
  id: string;
  type: TerminalLineType;
  content: string;
  widget?: TerminalWidget;
}

export type TerminalEffect =
  | { kind: "theme"; value: string }
  | { kind: "accent"; value: string }
  | { kind: "navigate"; target: string }
  | { kind: "openApp"; app: AppId | "palette" }
  | { kind: "close" };

export type CommandResult =
  | TerminalLine[]
  | { lines?: TerminalLine[]; effect?: TerminalEffect };

export interface WidgetActions {
  navigate: (target: string) => void;
  close: () => void;
}
