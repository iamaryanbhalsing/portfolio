"use client";

import { useMemo, useState } from "react";
import {
  PROJECT_CATEGORIES,
  projects,
  type ProjectCategory,
} from "@/config/projects";
import type { WidgetActions } from "@/lib/terminalTypes";

interface ProjectsWidgetProps {
  initialFilter?: ProjectCategory | "all";
  actions: WidgetActions;
}

const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  ai: "AI / ML",
  security: "Security",
  fullstack: "Full-Stack",
  cloud: "Cloud",
};

export function ProjectsWidget({ initialFilter = "all", actions }: ProjectsWidgetProps) {
  const [filter, setFilter] = useState<ProjectCategory | "all">(initialFilter);
  const [expanded, setExpanded] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: projects.length };
    for (const project of projects) {
      result[project.category] = (result[project.category] ?? 0) + 1;
    }
    return result;
  }, []);

  const visible = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => p.category === filter)),
    [filter]
  );

  return (
    <div className="terminal-widget terminal-widget-projects">
      <div className="terminal-widget-head">
        <span className="terminal-widget-title">~/projects</span>
        <span className="terminal-widget-meta">
          {visible.length} repo{visible.length === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          className="terminal-widget-jump"
          onClick={() => actions.navigate("projects")}
        >
          open section →
        </button>
      </div>

      <div className="terminal-chip-row" role="group" aria-label="Filter projects">
        {PROJECT_CATEGORIES.map((category) => (
          <button
            key={category.key}
            type="button"
            className={`terminal-chip ${filter === category.key ? "is-active" : ""}`}
            aria-pressed={filter === category.key}
            onClick={() => {
              setFilter(category.key);
              setExpanded(null);
            }}
          >
            {category.label}
            <span className="terminal-chip-count">{counts[category.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="terminal-project-list">
        {visible.length === 0 && (
          <p className="terminal-empty">
            no projects in this category yet. try <button type="button" className="terminal-widget-jump" onClick={() => setFilter("all")}>all</button>.
          </p>
        )}
        {visible.map((project) => {
          const isOpen = expanded === project.id;
          return (
            <div key={project.id} className="terminal-project">
              <button
                type="button"
                className="terminal-project-summary"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : project.id)}
              >
                <span className="terminal-project-caret">{isOpen ? "▾" : "▸"}</span>
                <span className="terminal-project-name">{project.id}</span>
                {project.flagship && <span className="terminal-project-star">★ featured</span>}
                <span className="terminal-project-tag">
                  {CATEGORY_LABELS[project.category]}
                </span>
              </button>

              {isOpen && (
                <div className="terminal-project-detail">
                  <p className="terminal-project-desc">{project.longDescription}</p>
                  <div className="terminal-project-tags">
                    {project.tags.map((tag) => (
                      <span key={tag.label} className="terminal-project-tag-pill">
                        {tag.label}
                      </span>
                    ))}
                  </div>
                  <p className="terminal-project-highlight">{project.highlight}</p>
                  <div className="terminal-project-links">
                    {project.links.live && (
                      <a href={project.links.live} target="_blank" rel="noopener noreferrer">
                        ↗ live demo
                      </a>
                    )}
                    {project.links.github && (
                      <a href={project.links.github} target="_blank" rel="noopener noreferrer">
                        ↗ source code
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="terminal-widget-hint">
        click a row to expand · filter with the chips above
      </p>
    </div>
  );
}
