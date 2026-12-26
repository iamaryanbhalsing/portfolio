"use client";

import { useMemo, useState } from "react";
import { AppPanel } from "./AppPanel";
import { personalOS } from "@/config/personalOs";

const ENGAGEMENTS = ["Internship", "Freelance project", "Collaboration", "Full-time role"];
const TIMELINES = ["As soon as possible", "Within a month", "Flexible"];

export function OfferBuilder({ onClose }: { onClose: () => void }) {
  const { availability } = personalOS;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(availability.roles[0]);
  const [engagement, setEngagement] = useState<string>(ENGAGEMENTS[0]);
  const [timeline, setTimeline] = useState<string>(TIMELINES[0]);
  const [budget, setBudget] = useState("");
  const [details, setDetails] = useState("");
  const [copied, setCopied] = useState(false);

  const subject = useMemo(
    () => `${engagement} — ${role} collaboration`,
    [engagement, role]
  );

  const body = useMemo(() => {
    const lines = [
      "Hi Aryan,",
      "",
      `I'd love to connect about a ${engagement.toLowerCase()} opportunity for a ${role} role.`,
      "",
      `• Timeline: ${timeline}`,
    ];
    if (budget.trim()) lines.push(`• Budget / range: ${budget.trim()}`);
    if (details.trim()) lines.push("", details.trim());
    lines.push(
      "",
      "Looking forward to hearing from you!",
      "",
      `— ${name.trim() || "Your name"}`,
      email.trim() || "your@email.com"
    );
    return lines.join("\n");
  }, [engagement, role, timeline, budget, details, name, email]);

  const canSend = name.trim().length > 0 && email.trim().length > 0;

  const openMail = () => {
    if (!canSend) return;
    window.location.href = `mailto:${personalOS.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  return (
    <AppPanel title="Offer Builder" icon="✉️" onClose={onClose}>
      <p className="app-muted" style={{ margin: 0 }}>
        {availability.label} · {availability.responseTime}
      </p>

      <div className="app-row">
        <div className="app-field" style={{ flex: 1, minWidth: "8rem" }}>
          <label className="app-label" htmlFor="offer-name">Your name</label>
          <input
            id="offer-name"
            className="app-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ada Lovelace"
            autoComplete="name"
          />
        </div>
        <div className="app-field" style={{ flex: 1, minWidth: "8rem" }}>
          <label className="app-label" htmlFor="offer-email">Your email</label>
          <input
            id="offer-email"
            type="email"
            className="app-input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ada@example.com"
            autoComplete="email"
          />
        </div>
      </div>

      <div className="app-field">
        <label className="app-label" htmlFor="offer-role">Role</label>
        <select
          id="offer-role"
          className="app-select"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          {availability.roles.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="app-row">
        <div className="app-field" style={{ flex: 1, minWidth: "8rem" }}>
          <label className="app-label" htmlFor="offer-engagement">Engagement</label>
          <select
            id="offer-engagement"
            className="app-select"
            value={engagement}
            onChange={(event) => setEngagement(event.target.value)}
          >
            {ENGAGEMENTS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="app-field" style={{ flex: 1, minWidth: "8rem" }}>
          <label className="app-label" htmlFor="offer-timeline">Timeline</label>
          <select
            id="offer-timeline"
            className="app-select"
            value={timeline}
            onChange={(event) => setTimeline(event.target.value)}
          >
            {TIMELINES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="app-field">
        <label className="app-label" htmlFor="offer-budget">Budget / range (optional)</label>
        <input
          id="offer-budget"
          className="app-input"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
          placeholder="e.g. ₹15,000–₹30,000 or intern stipend"
        />
      </div>

      <div className="app-field">
        <label className="app-label" htmlFor="offer-details">Project details (optional)</label>
        <textarea
          id="offer-details"
          className="app-textarea"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="What are you building, and what do you need help with?"
        />
      </div>

      <div className="app-field">
        <span className="app-section-title">Live preview</span>
        <div className="app-output" style={{ color: "var(--foreground)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          <span style={{ color: "var(--brand)" }}>To: {personalOS.email}</span>
          {"\n"}
          <span style={{ color: "var(--brand)" }}>Subject: {subject}</span>
          {"\n\n"}
          {body}
        </div>
      </div>

      <div className="app-row">
        <button type="button" className="app-btn app-btn-primary" onClick={openMail} disabled={!canSend}>
          Open email app →
        </button>
        <button type="button" className="app-btn" onClick={() => void copyMessage()}>
          {copied ? "Copied ✓" : "Copy message"}
        </button>
      </div>
      <p className="app-muted" style={{ margin: 0 }}>
        {canSend ? `Opens your mail client addressed to ${personalOS.email}` : "Add your name and email to enable sending"}
      </p>
    </AppPanel>
  );
}
