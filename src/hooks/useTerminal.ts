"use client";

import { useState, useCallback, useRef } from "react";
import {
  PROJECT_CATEGORIES,
  projects,
  type ProjectCategory,
} from "@/config/projects";
import { skillCategories } from "@/config/skills";
import { certifications } from "@/config/certifications";
import { personalOS } from "@/config/personalOs";
import { openApp, type ActiveApp } from "@/lib/appState";
import {
  ACCENTS,
  THEMES,
  type Accent,
  type Theme,
} from "@/components/ui/ThemeProvider";
import type {
  CommandResult,
  TerminalEffect,
  TerminalLine,
  TerminalWidget,
} from "@/lib/terminalTypes";

interface CommandContext {
  theme: Theme;
  accent: Accent;
}

type CommandHandler = (args: string[], context: CommandContext) => CommandResult;

interface CommandDefinition {
  handler: CommandHandler;
  description: string;
  usage: string;
  aliases?: string[];
}

export type { TerminalLine };

const commands: Record<string, CommandDefinition> = {};
let lineId = 0;

function line(
  type: TerminalLine["type"],
  content: string,
  widget?: TerminalWidget
): TerminalLine {
  lineId += 1;
  return {
    id: `terminal-line-${lineId}`,
    type,
    content,
    ...(widget ? { widget } : {}),
  };
}

function registerCommand(name: string, def: CommandDefinition) {
  commands[name] = def;
  def.aliases?.forEach((alias) => {
    commands[alias] = def;
  });
}

const SECTIONS = [
  "hero",
  "projects",
  "skills",
  "skills-radar",
  "experience",
  "certifications",
  "testimonials",
  "github",
  "about",
  "contact",
];

const PROJECT_FILTER_ALIASES: Record<string, ProjectCategory | "all"> = {
  all: "all",
  ai: "ai",
  ml: "ai",
  "ai/ml": "ai",
  machine: "ai",
  security: "security",
  sec: "security",
  fullstack: "fullstack",
  "full-stack": "fullstack",
  web: "fullstack",
  cloud: "cloud",
};

const SKILL_CATEGORY_ALIASES: Record<string, string> = {
  all: "all",
  languages: "Languages",
  language: "Languages",
  lang: "Languages",
  frameworks: "Frameworks & Libraries",
  framework: "Frameworks & Libraries",
  libraries: "Frameworks & Libraries",
  security: "Security & OSINT",
  sec: "Security & OSINT",
  osint: "Security & OSINT",
  tools: "Tools & Platforms",
  tool: "Tools & Platforms",
  platforms: "Tools & Platforms",
};

const THEME_ALIASES: Record<string, Theme> = {
  dark: "dark",
  midnight: "dark",
  ocean: "ocean",
  blue: "ocean",
  forest: "forest",
  green: "forest",
  sunset: "sunset",
  orange: "sunset",
  warm: "sunset",
  purple: "purple",
  violet: "purple",
};

const ACCENT_ALIASES: Record<string, Accent> = {
  sky: "sky",
  blue: "sky",
  emerald: "emerald",
  green: "emerald",
  amber: "amber",
  yellow: "amber",
  rose: "rose",
  red: "rose",
  violet: "violet",
  purple: "violet",
};

const HELP_GROUPS: { title: string; commands: string[] }[] = [
  {
    title: "core",
    commands: ["help", "whoami", "about", "now", "contact", "hire", "theme", "accent", "open", "clear"],
  },
  {
    title: "portfolio",
    commands: ["projects", "skills", "experience", "education", "certifications", "github"],
  },
  {
    title: "apps",
    commands: ["apps", "cyberlab", "studio", "mixer", "offer"],
  },
  {
    title: "fun",
    commands: ["neofetch", "banner", "joke", "hack", "sudo", "echo"],
  },
];

function resolveProjectFilter(query: string): ProjectCategory | "all" | null {
  const q = query.toLowerCase();
  if (PROJECT_FILTER_ALIASES[q]) return PROJECT_FILTER_ALIASES[q];
  const category = PROJECT_CATEGORIES.find(
    (item) => item.key === q || item.label.toLowerCase() === q
  );
  return category ? category.key : null;
}

function findProject(query: string) {
  const q = query.trim().toLowerCase();
  const exact = projects.find((project) => project.id.toLowerCase() === q);
  if (exact) return exact;
  return (
    projects.find(
      (project) =>
        project.title.toLowerCase().includes(q) || project.id.toLowerCase().includes(q)
    ) ?? null
  );
}

function resolveSkillCategory(query: string): string | null {
  const q = query.toLowerCase();
  if (SKILL_CATEGORY_ALIASES[q]) return SKILL_CATEGORY_ALIASES[q];
  return (
    skillCategories.find(
      (category) =>
        category.title.toLowerCase() === q || category.title.toLowerCase().startsWith(q)
    )?.title ?? null
  );
}

function resolveTheme(query: string): Theme | null {
  const q = query.toLowerCase();
  if (THEME_ALIASES[q]) return THEME_ALIASES[q];
  return THEMES.find((theme) => theme.label.toLowerCase() === q)?.key ?? null;
}

function resolveAccent(query: string): Accent | null {
  const q = query.toLowerCase();
  if (ACCENT_ALIASES[q]) return ACCENT_ALIASES[q];
  return ACCENTS.find((accent) => accent.label.toLowerCase() === q)?.key ?? null;
}

function themeList(current: Theme): TerminalLine[] {
  return THEMES.map((theme) =>
    line(
      theme.key === current ? "success" : "output",
      `  ${theme.key === current ? "●" : "○"} ${theme.key.padEnd(10)} ${theme.label} ${theme.icon}`
    )
  );
}

// === HELP ===
registerCommand("help", {
  description: "Display available commands",
  usage: "help [command]",
  handler: (args) => {
    if (args[0]) {
      const key = args[0].toLowerCase();
      const command = commands[key];
      if (!command) {
        return [
          line("error", `No help available for '${args[0]}'.`),
          line("info", "Run 'help' to see every command."),
        ];
      }
      return [
        line("system", `Command: ${key}`),
        line("output", `  ${command.description}`),
        line("info", `  Usage: ${command.usage}`),
        ...(command.aliases?.length
          ? [line("info", `  Aliases: ${command.aliases.join(", ")}`)]
          : []),
      ];
    }

    return [
      line("system", "Available commands:"),
      line("output", ""),
      ...HELP_GROUPS.flatMap((group) => [
        line("info", `# ${group.title}`),
        ...group.commands
          .filter((name) => commands[name])
          .map((name) =>
            line(
              "output",
              `  ${commands[name].usage.padEnd(36)} ${commands[name].description}`
            )
          ),
        line("output", ""),
      ]),
      line("info", "  Tip: 'help <command>' for details. Try 'now' or 'hire'."),
      line("output", ""),
    ];
  },
});

// === WHOAMI ===
registerCommand("whoami", {
  description: "Display information about the site owner",
  usage: "whoami",
  handler: () => [
    line("system", "=== VISITOR INFO ==="),
    line("output", ""),
    line("success", "  Aryan Bhalsing"),
    line("output", "  Full-Stack Developer & AI Enthusiast"),
    line("output", "  CS Student at MIT Academy of Engineering, Pune"),
    line("output", ""),
    line("info", "  Building secure systems through code & ethical hacking."),
    line("output", `  Personal OS v${personalOS.version} · since 2019`),
    line("output", ""),
  ],
});

// === ABOUT ===
registerCommand("about", {
  description: "About me — biography and interests",
  usage: "about",
  handler: () => [
    line("system", "=== ABOUT ME ==="),
    line("output", ""),
    line("output", "I'm a passionate CS student who loves building"),
    line("output", "things that live at the intersection of security,"),
    line("output", "AI, and full-stack development."),
    line("output", ""),
    line("output", "  > 30+ repositories on GitHub"),
    line("output", "  > Developer Program Member"),
    line("output", "  > Target: 365 Projects in 365 Days"),
    line("output", ""),
    line("info", "  Try 'skills' or 'projects' to explore."),
    line("output", ""),
  ],
});

// === NOW ===
registerCommand("now", {
  description: "What I'm currently building and learning",
  usage: "now",
  handler: () => [
    line("system", `=== NOW · updated ${personalOS.lastUpdated} ===`),
    line("output", ""),
    line("info", "  BUILDING"),
    ...personalOS.now.building.flatMap((item) => [
      line("success", `    ▸ ${item.name}`),
      line("output", `      ${item.detail}`),
    ]),
    line("output", ""),
    line("info", "  LEARNING"),
    ...personalOS.now.learning.flatMap((item) => [
      line("success", `    ▸ ${item.name}`),
      line("output", `      ${item.detail}`),
    ]),
    line("output", ""),
    line("info", "  CURRENT STACK"),
    line("output", `    ${personalOS.now.stack.join(" · ")}`),
    line("output", ""),
    line("info", "  Run 'hire' to see availability, or 'projects' for recent work."),
    line("output", ""),
  ],
});

// === SKILLS ===
registerCommand("skills", {
  description: "Interactive skill tree with proficiency bars",
  usage: "skills [languages|frameworks|security|tools|all]",
  handler: (args) => {
    if (!args[0]) {
      return [
        line("system", "=== SKILL TREE ==="),
        line("output", ""),
        line("widget", "", { kind: "skills", initialCategory: "all" }),
      ];
    }

    const category = resolveSkillCategory(args[0]);
    if (!category) {
      return [
        line("error", `Unknown skill category: ${args[0]}`),
        line("info", "Try: skills [languages|frameworks|security|tools|all]"),
      ];
    }

    return [
      line("system", `=== SKILLS · ${category.toUpperCase()} ===`),
      line("output", ""),
      line("widget", "", { kind: "skills", initialCategory: category }),
    ];
  },
});

// === PROJECTS ===
registerCommand("projects", {
  description: "Interactive project list with category filters",
  usage: "projects [all|ai|security|fullstack|cloud|<project>]",
  handler: (args) => {
    if (!args[0]) {
      return [
        line("system", "=== PROJECTS ==="),
        line("output", ""),
        line("widget", "", { kind: "projects", initialFilter: "all" }),
      ];
    }

    const query = args.join(" ");
    const filter = resolveProjectFilter(query);
    if (filter) {
      return [
        line("system", `=== PROJECTS · ${filter.toUpperCase()} ===`),
        line("output", ""),
        line("widget", "", { kind: "projects", initialFilter: filter }),
      ];
    }

    const project = findProject(query);
    if (project) {
      return [
        line("system", `=== ${project.title.toUpperCase()} ===`),
        line("output", ""),
        line("output", `  ${project.longDescription}`),
        line("output", ""),
        line("info", `  Tech:      ${project.tags.map((tag) => tag.label).join(", ")}`),
        line("info", `  Category:  ${project.category}`),
        line("info", `  Highlight: ${project.highlight}`),
        ...(project.links.github
          ? [line("info", `  Code:      ${project.links.github}`)]
          : []),
        ...(project.links.live
          ? [line("info", `  Live:      ${project.links.live}`)]
          : []),
        line("output", ""),
        line("info", "  Run 'projects' to open the interactive list."),
        line("output", ""),
      ];
    }

    return [
      line("error", `Unknown project or filter: ${query}`),
      line("info", "Try: projects [all|ai|security|fullstack|cloud] or a project id."),
    ];
  },
});

// === EXPERIENCE ===
registerCommand("experience", {
  description: "Show work experience",
  usage: "experience",
  handler: () => [
    line("system", "=== EXPERIENCE ==="),
    line("output", ""),
    line("info", "  Looking for internship opportunities"),
    line("output", "  Actively seeking roles in:"),
    line("output", "    - Full-Stack Development"),
    line("output", "    - Cybersecurity / Ethical Hacking"),
    line("output", "    - AI/ML Engineering"),
    line("output", ""),
    line("info", "  30+ personal projects demonstrate hands-on experience"),
    line("output", "  across Python, JavaScript, AI/ML, and security tools."),
    line("output", ""),
  ],
});

// === EDUCATION ===
registerCommand("education", {
  description: "Show educational background",
  usage: "education",
  handler: () => [
    line("system", "=== EDUCATION ==="),
    line("output", ""),
    line("success", "  B.Tech Computer/IT Engineering"),
    line("output", "  MIT Academy of Engineering, Alandi, Pune"),
    line("output", "  2022 - Present"),
    line("output", ""),
    line("output", "  Focus Areas:"),
    line("output", "    - AI & Machine Learning"),
    line("output", "    - Cybersecurity"),
    line("output", "    - Cloud Computing"),
    line("output", ""),
  ],
});

// === CONTACT ===
registerCommand("contact", {
  description: "Show contact information",
  usage: "contact",
  handler: () => [
    line("system", "=== CONTACT ==="),
    line("output", ""),
    line("output", `  Email:    ${personalOS.email}`),
    line("output", "  GitHub:   github.com/iamaryanbhalsing"),
    line("output", "  LinkedIn: linkedin.com/in/iamaryanbhalsing"),
    line("output", "  LeetCode: leetcode.com/iamaryanbhalsing"),
    line("output", ""),
    line("success", "  Feel free to reach out! Open to internships."),
    line("info", "  Run 'hire' to check availability and send a message."),
    line("output", ""),
  ],
});

// === HIRE ===
registerCommand("hire", {
  description: "Check availability and open the contact form",
  usage: "hire",
  handler: () => [
    line("system", "=== HIRE ME ==="),
    line("output", ""),
    line("success", `  ● ${personalOS.availability.label}`),
    line("output", `  ${personalOS.availability.responseTime}`),
    line("output", ""),
    line("widget", "", { kind: "hire" }),
  ],
});

// === CERTIFICATIONS ===
registerCommand("certifications", {
  description: "Show professional certifications",
  usage: "certifications",
  handler: () => [
    line("system", "=== CERTIFICATIONS ==="),
    line("output", ""),
    ...certifications.map((certification) =>
      line(
        "output",
        `  ✓ ${certification.name} — ${certification.issuer} (${certification.date})`
      )
    ),
    line("output", ""),
  ],
});

// === THEME ===
registerCommand("theme", {
  description: "Switch the portfolio color theme",
  usage: "theme [midnight|ocean|forest|sunset|purple]",
  handler: (args, context) => {
    if (!args[0]) {
      return [
        line("system", "=== THEMES ==="),
        line("output", ""),
        ...themeList(context.theme),
        line("output", ""),
        line("info", "Usage: theme <name>   e.g. theme ocean"),
        line("output", ""),
      ];
    }

    const theme = resolveTheme(args[0]);
    if (!theme) {
      return [
        line("error", `Unknown theme: ${args[0]}`),
        line("info", "Try: theme [midnight|ocean|forest|sunset|purple]"),
      ];
    }

    const meta = THEMES.find((item) => item.key === theme);
    return {
      lines: [
        line("success", `Theme switched to ${meta?.label ?? theme} ${meta?.icon ?? ""}`),
      ],
      effect: { kind: "theme", value: theme },
    };
  },
});

// === ACCENT ===
registerCommand("accent", {
  description: "Switch the accent color",
  usage: "accent [sky|emerald|amber|rose|violet]",
  handler: (args, context) => {
    if (!args[0]) {
      return [
        line("system", "=== ACCENTS ==="),
        line("output", ""),
        ...ACCENTS.map((accent) =>
          line(
            accent.key === context.accent ? "success" : "output",
            `  ${accent.key === context.accent ? "●" : "○"} ${accent.key.padEnd(10)} ${accent.label}`
          )
        ),
        line("output", ""),
        line("info", "Usage: accent <name>   e.g. accent emerald"),
        line("output", ""),
      ];
    }

    const accent = resolveAccent(args[0]);
    if (!accent) {
      return [
        line("error", `Unknown accent: ${args[0]}`),
        line("info", "Try: accent [sky|emerald|amber|rose|violet]"),
      ];
    }

    const meta = ACCENTS.find((item) => item.key === accent);
    return {
      lines: [line("success", `Accent switched to ${meta?.label ?? accent}`)],
      effect: { kind: "accent", value: accent },
    };
  },
});

// === OPEN ===
registerCommand("open", {
  description: "Jump to a section of the portfolio",
  usage: "open [section]",
  aliases: ["goto", "go"],
  handler: (args) => {
    if (!args[0]) {
      return [
        line("system", "=== OPEN ==="),
        line("output", ""),
        line("info", "  Sections:"),
        line("output", `    ${SECTIONS.join(" · ")}`),
        line("output", ""),
        line("info", "Usage: open <section>   e.g. open projects"),
        line("output", ""),
      ];
    }

    const target = args[0].toLowerCase().replace(/^#/, "");
    if (!SECTIONS.includes(target)) {
      return [
        line("error", `Unknown section: ${target}`),
        line("info", `Try: ${SECTIONS.join(", ")}`),
      ];
    }

    return {
      lines: [line("success", `Opening #${target}...`)],
      effect: { kind: "navigate", target },
    };
  },
});

// === NEOFETCH ===
registerCommand("neofetch", {
  description: "Display system information",
  usage: "neofetch",
  handler: () => [
    line("ascii", `
    .---.        OS:       AryanOS ${personalOS.version}
   /     \\       Host:     ${typeof window !== "undefined" ? window.location.hostname : "portfolio.dev"}
   \\.@-@./       Kernel:   React 19 + Next.js 16
   /\`\\_/\`\\       Shell:    /bin/personal-os
  //  _  \\\\      Editor:   VS Code + AI
  | \\( ) /|      CPU:      Creative Developer @ 3.8GHz
 /  /\`   \\'\\    Memory:   ∞ MB / ∞ MB
 \\__/\\___/       Uptime:   Since 2019`),
  ],
});

// === BANNER ===
registerCommand("banner", {
  description: "Show welcome banner",
  usage: "banner",
  handler: () => [
    line("ascii", `
  ╔═══════════════════════════════════════════════╗
  ║                                               ║
  ║   ██████╗  █████╗ ██████╗ ██████╗             ║
  ║   ██╔══██╗██╔══██╗██╔══██╗██╔══██╗            ║
  ║   ██████╔╝███████║██████╔╝██████╔╝            ║
  ║   ██╔══██╗██╔══██║██╔═══╝ ██╔═══╝             ║
  ║   ██████╔╝██║  ██║██║     ██║                  ║
  ║   ╚═════╝ ╚═╝  ╚═╝╚═╝     ╚═╝                  ║
  ║                                               ║
  ║   AryanOS ${personalOS.version} — Personal Portfolio      ║
  ║   Type 'help' to explore · 'now' to see focus  ║
  ║                                               ║
  ╚═══════════════════════════════════════════════╝`),
  ],
});

// === HACK / MATRIX ===
registerCommand("hack", {
  description: "Run a completely legal matrix animation",
  usage: "hack | matrix",
  aliases: ["matrix"],
  handler: () => [
    line("system", "=== RUNNING hack.exe ==="),
    line("output", ""),
    line("widget", "", { kind: "hack" }),
    line("info", "  no systems were harmed. type 'clear' to clean up."),
    line("output", ""),
  ],
});

// === SUDO ===
registerCommand("sudo", {
  description: "Attempt elevated privileges",
  usage: "sudo [command]",
  handler: (args) => {
    if (args.join(" ") === "rm" || args.join(" ").includes("rm -rf")) {
      return [
        line("error", "Nice try! But this portfolio has root protection. ;)"),
        line("ascii", `
  ╔══════════════════════════════════╗
  ║    ACCESS DENIED                 ║
  ║    Nice one though!              ║
  ╚══════════════════════════════════╝`),
      ];
    }
    return [
      line(
        "error",
        "visitor is not in the sudoers file. This incident will be reported."
      ),
    ];
  },
});

// === GITHUB ===
registerCommand("github", {
  description: "Fetch GitHub profile info",
  usage: "github",
  handler: () => [
    line("system", "=== GITHUB PROFILE ==="),
    line("output", ""),
    line("success", "  iamaryanbhalsing"),
    line("output", "  Full-Stack Developer & AI Enthusiast"),
    line("output", "  Repos: 30+ | Followers: growing"),
    line("output", "  Developer Program Member"),
    line("info", `  URL: ${personalOS.github}`),
    line("output", ""),
  ],
});

// === JOKE ===
registerCommand("joke", {
  description: "Random developer joke",
  usage: "joke",
  handler: () => {
    const jokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs.",
      "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?'",
      "Why was the JavaScript developer sad? Because he didn't Node how to Express himself.",
      "What's a programmer's favorite hangout place? Foo Bar.",
      "Why do Java developers wear glasses? Because they can't C#.",
      "How many programmers does it take to change a light bulb? None — that's a hardware problem.",
      "What is a robot's favorite type of music? Heavy metal.",
      "Why do programmers hate nature? It has too many bugs.",
    ];
    const joke = jokes[Math.floor(Math.random() * jokes.length)];
    return [line("info", joke)];
  },
});

// === ECHO ===
registerCommand("echo", {
  description: "Print text back to the terminal",
  usage: "echo <text>",
  handler: (args) => [line("output", args.join(" "))],
});

// === INTERACTIVE APPS ===
function launchApp(
  name: string,
  app: Exclude<ActiveApp, null>,
  description: string,
  aliases?: string[]
) {
  registerCommand(name, {
    description,
    usage: name,
    aliases,
    handler: () => ({
      lines: [line("success", `Launching ${description.toLowerCase()}...`)],
      effect: { kind: "openApp", app },
    }),
  });
}

launchApp("apps", "palette", "Open the app launcher / command palette", ["palette", "launcher"]);
launchApp("cyberlab", "cyberlab", "Open Cyber Lab security tools", ["cyber", "crypto"]);
launchApp("studio", "studio", "Open Theme Studio", ["customize", "themes"]);
launchApp("mixer", "mixer", "Open the Soundscape Mixer", ["soundscape", "ambient"]);
launchApp("offer", "offer", "Open the Hire Me Offer Builder", ["brief", "proposal"]);

// === CLEAR (special — handled externally) ===
registerCommand("clear", {
  description: "Clear the terminal screen",
  usage: "clear",
  handler: () => [],
});

function parseInput(input: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;

  for (const char of input) {
    if (quote) {
      if (char === quote) {
        quote = null;
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
    } else if (char === " ") {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += char;
    }
  }

  if (current) tokens.push(current);
  return tokens;
}

export interface UseTerminalOptions {
  theme?: Theme;
  accent?: Accent;
  setTheme?: (theme: Theme) => void;
  setAccent?: (accent: Accent) => void;
  onNavigate?: (target: string) => void;
  onClose?: () => void;
}

export function useTerminal({
  theme = "dark",
  accent = "sky",
  setTheme,
  setAccent,
  onNavigate,
  onClose,
}: UseTerminalOptions = {}) {
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const addLines = useCallback((newLines: TerminalLine[]) => {
    setLines((prev) => {
      if (!newLines.length) return prev;
      const existing = new Set(prev.map((item) => item.id));
      const fresh = newLines.filter((item) => !existing.has(item.id));
      return fresh.length ? [...prev, ...fresh] : prev;
    });
  }, []);

  const clearLines = useCallback(() => {
    setLines([]);
  }, []);

  const applyEffect = useCallback(
    (effect: TerminalEffect) => {
      switch (effect.kind) {
        case "theme":
          setTheme?.(effect.value as Theme);
          break;
        case "accent":
          setAccent?.(effect.value as Accent);
          break;
        case "navigate":
          onNavigate?.(effect.target);
          break;
        case "openApp":
          openApp(effect.app as Exclude<ActiveApp, null>);
          onClose?.();
          break;
        case "close":
          onClose?.();
          break;
      }
    },
    [onClose, onNavigate, setAccent, setTheme]
  );

  const processCommand = useCallback(
    (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;

      const inputLine = line("input", trimmed);
      setLines((prev) => [...prev, inputLine]);
      setHistory((prev) => [...prev, trimmed]);
      setHistoryIndex(-1);

      const tokens = parseInput(trimmed);
      const command = tokens[0]?.toLowerCase();
      const args = tokens.slice(1);

      if (command === "clear") {
        clearLines();
        return;
      }

      if (!command || !commands[command]) {
        if (command) {
          setLines((prev) => [
            ...prev,
            line(
              "error",
              `personal-os: command not found: ${command}. Type 'help' for available commands.`
            ),
          ]);
        }
        return;
      }

      const result = commands[command].handler(args, { theme, accent });
      const output = Array.isArray(result) ? result : result.lines ?? [];

      if (output.length) {
        setLines((prev) => [...prev, ...output]);
      }
      if (!Array.isArray(result) && result.effect) {
        applyEffect(result.effect);
      }
    },
    [applyEffect, clearLines, theme, accent]
  );

  const navigateHistory = useCallback(
    (direction: "up" | "down") => {
      setHistoryIndex((prev) => {
        if (direction === "up") {
          return Math.min(prev + 1, history.length - 1);
        }
        return Math.max(prev - 1, -1);
      });
    },
    [history.length]
  );

  const currentHistoryCommand =
    historyIndex >= 0 ? history[history.length - 1 - historyIndex] : "";

  return {
    lines,
    processCommand,
    clearLines,
    addLines,
    navigateHistory,
    currentHistoryCommand,
    inputRef,
  };
}
