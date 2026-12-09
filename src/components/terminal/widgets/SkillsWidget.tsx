"use client";

import { useMemo, useState } from "react";
import { skillCategories } from "@/config/skills";
import type { WidgetActions } from "@/lib/terminalTypes";

interface SkillsWidgetProps {
  initialCategory?: string;
  actions: WidgetActions;
}

const ALL = "all";

export function SkillsWidget({ initialCategory = ALL, actions }: SkillsWidgetProps) {
  const validInitial = skillCategories.some((cat) => cat.title === initialCategory)
    ? initialCategory
    : ALL;
  const [active, setActive] = useState<string>(validInitial);

  const total = useMemo(
    () => skillCategories.reduce((sum, category) => sum + category.skills.length, 0),
    []
  );

  const visible = useMemo(
    () => (active === ALL ? skillCategories : skillCategories.filter((cat) => cat.title === active)),
    [active]
  );

  const rowOffsets: number[] = [];
  {
    let running = 0;
    for (const category of visible) {
      rowOffsets.push(running);
      running += category.skills.length;
    }
  }

  return (
    <div className="terminal-widget terminal-widget-skills">
      <div className="terminal-widget-head">
        <span className="terminal-widget-title">~/skills</span>
        <span className="terminal-widget-meta">{total} tracked skills</span>
        <button
          type="button"
          className="terminal-widget-jump"
          onClick={() => actions.navigate("skills")}
        >
          open section →
        </button>
      </div>

      <div className="terminal-chip-row" role="group" aria-label="Filter skills">
        <button
          type="button"
          className={`terminal-chip ${active === ALL ? "is-active" : ""}`}
          aria-pressed={active === ALL}
          onClick={() => setActive(ALL)}
        >
          all
          <span className="terminal-chip-count">{total}</span>
        </button>
        {skillCategories.map((category) => (
          <button
            key={category.title}
            type="button"
            className={`terminal-chip ${active === category.title ? "is-active" : ""}`}
            aria-pressed={active === category.title}
            onClick={() => setActive(category.title)}
          >
            {category.title}
            <span className="terminal-chip-count">{category.skills.length}</span>
          </button>
        ))}
      </div>

      <div className="terminal-tree">
        <div className="terminal-tree-root">aryan@portfolio</div>

        {visible.map((category, catIndex) => (
          <div
            key={category.title}
            className="terminal-tree-branch"
            style={{ animationDelay: `${catIndex * 70}ms` }}
          >
            <div className="terminal-tree-branch-label">
              <span className="terminal-tree-connector">
                {catIndex === visible.length - 1 ? "└─" : "├─"}
              </span>
              {category.title}
            </div>

            {category.skills.map((skill, skillIndex) => {
              const delay = `${(rowOffsets[catIndex] + skillIndex) * 45 + 90}ms`;
              return (
                <div
                  key={skill.name}
                  className="terminal-skill"
                  style={{ animationDelay: delay }}
                >
                  <span className="terminal-skill-name" title={skill.name}>
                    {skill.name}
                  </span>
                  <span
                    className="terminal-skill-bar"
                    role="meter"
                    aria-valuenow={skill.proficiency}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${skill.name} proficiency`}
                  >
                    <span
                      className="terminal-skill-fill"
                      style={{ width: `${skill.proficiency}%`, animationDelay: delay }}
                    />
                  </span>
                  <span className="terminal-skill-pct">{skill.proficiency}%</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <p className="terminal-widget-hint">
        proficiency based on real project work · click a category to focus
      </p>
    </div>
  );
}
