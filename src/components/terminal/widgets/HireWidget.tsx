"use client";

import { useEffect, useRef, useState } from "react";
import { personalOS } from "@/config/personalOs";
import type { WidgetActions } from "@/lib/terminalTypes";

interface HireWidgetProps {
  actions: WidgetActions;
}

const { availability } = personalOS;

export function HireWidget({ actions }: HireWidgetProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  const canSend = name.trim().length > 0 && email.trim().length > 0 && message.trim().length > 0;

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend) return;

    const subject = encodeURIComponent(`Let's work together — ${name.trim()}`);
    const body = encodeURIComponent(
      `Hi Aryan,\n\n${message.trim()}\n\n— ${name.trim()}\n${email.trim()}`
    );
    window.location.href = `mailto:${personalOS.email}?subject=${subject}&body=${body}`;
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalOS.email);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy my email:", personalOS.email);
    }
  };

  return (
    <div className="terminal-widget terminal-widget-hire">
      <div className="terminal-widget-head">
        <span className="terminal-widget-title">~/hire</span>
        <span className="terminal-widget-meta">{personalOS.availability.label}</span>
      </div>

      <div className="terminal-hire-status">
        <span className="terminal-status-dot" aria-hidden="true" />
        <span>available for work</span>
        <span className="terminal-hire-sep">·</span>
        <span className="terminal-hire-muted">{availability.responseTime}</span>
      </div>

      <div className="terminal-hire-grid">
        <div>
          <span className="terminal-hire-label">location</span>
          <span>{availability.location}</span>
        </div>
        <div>
          <span className="terminal-hire-label">timezone</span>
          <span>{availability.timezone}</span>
        </div>
        <div className="terminal-hire-grid-wide">
          <span className="terminal-hire-label">roles</span>
          <span>{availability.roles.join(" · ")}</span>
        </div>
      </div>

      <form className="terminal-hire-form" onSubmit={handleSubmit}>
        <div className="terminal-hire-row">
          <div className="terminal-hire-field">
            <label htmlFor="terminal-hire-name">name</label>
            <input
              id="terminal-hire-name"
              className="terminal-form-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ada Lovelace"
              autoComplete="name"
            />
          </div>
          <div className="terminal-hire-field">
            <label htmlFor="terminal-hire-email">email</label>
            <input
              id="terminal-hire-email"
              className="terminal-form-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ada@example.com"
              autoComplete="email"
            />
          </div>
        </div>

        <div className="terminal-hire-field">
          <label htmlFor="terminal-hire-message">message</label>
          <textarea
            id="terminal-hire-message"
            className="terminal-form-textarea"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What are you building? Tell me about the role or project..."
            rows={3}
          />
        </div>

        <div className="terminal-hire-actions">
          <button type="submit" className="terminal-btn terminal-btn-primary" disabled={!canSend}>
            send message →
          </button>
          <button type="button" className="terminal-btn" onClick={copyEmail}>
            {copied ? "copied ✓" : "copy email"}
          </button>
          <button
            type="button"
            className="terminal-btn"
            onClick={() => actions.navigate("contact")}
          >
            view contact page
          </button>
          <span className="terminal-hire-hint">
            opens your mail client · or use {personalOS.email}
          </span>
        </div>
      </form>
    </div>
  );
}
