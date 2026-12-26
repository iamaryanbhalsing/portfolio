"use client";

import { useState } from "react";
import { AppPanel } from "./AppPanel";
import {
  toBase64,
  fromBase64,
  toHex,
  fromHex,
  urlEncode,
  urlDecode,
  hashText,
  generatePassword,
  passwordStrength,
  decodeJwt,
  type PasswordOptions,
} from "@/lib/cyberTools";

type LabTab = "encode" | "hash" | "password" | "jwt";
type EncodeMode = "base64" | "hex" | "url";

const TABS: { id: LabTab; label: string }[] = [
  { id: "encode", label: "Encode" },
  { id: "hash", label: "Hash" },
  { id: "password", label: "Password" },
  { id: "jwt", label: "JWT" },
];

export function CyberLab({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<LabTab>("encode");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [encodeMode, setEncodeMode] = useState<EncodeMode>("base64");
  const [encodeInput, setEncodeInput] = useState("");
  const [encodeOutput, setEncodeOutput] = useState("");
  const [encodeError, setEncodeError] = useState("");

  const [hashInput, setHashInput] = useState("");
  const [sha256, setSha256] = useState("");
  const [sha1, setSha1] = useState("");
  const [hashError, setHashError] = useState("");

  const [pwOptions, setPwOptions] = useState<PasswordOptions>({
    length: 18,
    upper: true,
    lower: true,
    digits: true,
    symbols: true,
  });
  const [password, setPassword] = useState("");

  const [jwtInput, setJwtInput] = useState("");
  const [jwtHeader, setJwtHeader] = useState("");
  const [jwtPayload, setJwtPayload] = useState("");
  const [jwtError, setJwtError] = useState("");

  const copy = async (value: string, key: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard can be blocked in insecure contexts.
    }
  };

  const runEncode = async (direction: "encode" | "decode") => {
    setEncodeError("");
    setEncodeOutput("");
    try {
      let result = "";
      if (encodeMode === "base64") {
        result = direction === "encode" ? toBase64(encodeInput) : fromBase64(encodeInput);
      } else if (encodeMode === "hex") {
        result = direction === "encode" ? toHex(encodeInput) : fromHex(encodeInput);
      } else {
        result = direction === "encode" ? urlEncode(encodeInput) : urlDecode(encodeInput);
      }
      setEncodeOutput(result);
    } catch {
      setEncodeError("Could not decode that input — check the format.");
    }
  };

  const runHash = async () => {
    setHashError("");
    setSha256("");
    setSha1("");
    try {
      const [a, b] = await Promise.all([
        hashText(hashInput, "SHA-256"),
        hashText(hashInput, "SHA-1"),
      ]);
      setSha256(a);
      setSha1(b);
    } catch (error) {
      setHashError(error instanceof Error ? error.message : "Hashing failed");
    }
  };

  const runGenerate = () => {
    const generated = generatePassword(pwOptions);
    setPassword(generated);
  };

  const runDecodeJwt = () => {
    setJwtError("");
    setJwtHeader("");
    setJwtPayload("");
    try {
      const decoded = decodeJwt(jwtInput);
      setJwtHeader(decoded.header);
      setJwtPayload(decoded.payload);
    } catch {
      setJwtError("Invalid JWT — expected header.payload.signature");
    }
  };

  const strength = passwordStrength(password);

  return (
    <AppPanel title="Cyber Lab" icon="🔐" onClose={onClose}>
      <p className="app-muted" style={{ margin: 0 }}>
        Local-only security utilities. Nothing you type leaves your browser.
      </p>

      <div className="app-tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="app-tab"
            data-active={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "encode" && (
        <>
          <div className="app-chip-grid">
            {(["base64", "hex", "url"] as EncodeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className="app-chip"
                data-active={encodeMode === mode}
                onClick={() => {
                  setEncodeMode(mode);
                  setEncodeOutput("");
                  setEncodeError("");
                }}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="app-field">
            <label className="app-label" htmlFor="cyber-encode-input">Input</label>
            <textarea
              id="cyber-encode-input"
              className="app-textarea"
              value={encodeInput}
              onChange={(event) => setEncodeInput(event.target.value)}
              placeholder="Text to encode or decode..."
            />
          </div>
          <div className="app-row">
            <button type="button" className="app-btn app-btn-primary" onClick={() => void runEncode("encode")}>
              Encode →
            </button>
            <button type="button" className="app-btn" onClick={() => void runEncode("decode")}>
              ← Decode
            </button>
          </div>
          {encodeError && <p className="app-muted" style={{ color: "#fb7185", margin: 0 }}>{encodeError}</p>}
          <div className="app-field">
            <div className="app-row" style={{ justifyContent: "space-between" }}>
              <span className="app-label">Output</span>
              <button type="button" className="app-btn" onClick={() => void copy(encodeOutput, "encode")}>
                {copiedKey === "encode" ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <div className="app-output">{encodeOutput || "Result appears here"}</div>
          </div>
        </>
      )}

      {tab === "hash" && (
        <>
          <div className="app-field">
            <label className="app-label" htmlFor="cyber-hash-input">Input</label>
            <textarea
              id="cyber-hash-input"
              className="app-textarea"
              value={hashInput}
              onChange={(event) => setHashInput(event.target.value)}
              placeholder="Enter a message to hash..."
            />
          </div>
          <div className="app-row">
            <button type="button" className="app-btn app-btn-primary" onClick={() => void runHash()} disabled={!hashInput}>
              Compute hashes
            </button>
          </div>
          {hashError && <p className="app-muted" style={{ color: "#fb7185", margin: 0 }}>{hashError}</p>}
          <div className="app-field">
            <div className="app-row" style={{ justifyContent: "space-between" }}>
              <span className="app-label">SHA-256</span>
              <button type="button" className="app-btn" onClick={() => void copy(sha256, "sha256")}>
                {copiedKey === "sha256" ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <div className="app-output">{sha256 || "—"}</div>
          </div>
          <div className="app-field">
            <div className="app-row" style={{ justifyContent: "space-between" }}>
              <span className="app-label">SHA-1 (legacy)</span>
              <button type="button" className="app-btn" onClick={() => void copy(sha1, "sha1")}>
                {copiedKey === "sha1" ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <div className="app-output">{sha1 || "—"}</div>
          </div>
        </>
      )}

      {tab === "password" && (
        <>
          <div className="app-field">
            <div className="app-row" style={{ justifyContent: "space-between" }}>
              <label className="app-label" htmlFor="cyber-pw-length">Length</label>
              <span className="app-label" style={{ color: "var(--brand)" }}>{pwOptions.length}</span>
            </div>
            <input
              id="cyber-pw-length"
              className="app-slider"
              type="range"
              min={8}
              max={64}
              value={pwOptions.length}
              onChange={(event) =>
                setPwOptions((prev) => ({ ...prev, length: Number(event.target.value) }))
              }
            />
          </div>
          <div className="app-checkbox-row">
            {(
              [
                ["upper", "A-Z"],
                ["lower", "a-z"],
                ["digits", "0-9"],
                ["symbols", "!@#$"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={pwOptions[key]}
                  onChange={(event) =>
                    setPwOptions((prev) => ({ ...prev, [key]: event.target.checked }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
          <button type="button" className="app-btn app-btn-primary" onClick={runGenerate}>
            Generate password
          </button>
          <div className="app-field">
            <div className="app-row" style={{ justifyContent: "space-between" }}>
              <span className="app-label">{strength.label}</span>
              <button type="button" className="app-btn" onClick={() => void copy(password, "pw")}>
                {copiedKey === "pw" ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <div className="app-output">{password || "Click generate"}</div>
            <div className="app-strength-bar">
              <div
                className="app-strength-fill"
                style={{ width: `${strength.score}%`, background: strength.color }}
              />
            </div>
          </div>
        </>
      )}

      {tab === "jwt" && (
        <>
          <p className="app-muted" style={{ margin: 0 }}>
            Decodes the header and payload only — signatures are never verified here.
          </p>
          <div className="app-field">
            <label className="app-label" htmlFor="cyber-jwt-input">Token</label>
            <textarea
              id="cyber-jwt-input"
              className="app-textarea"
              value={jwtInput}
              onChange={(event) => setJwtInput(event.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIs..."
            />
          </div>
          <button type="button" className="app-btn app-btn-primary" onClick={runDecodeJwt} disabled={!jwtInput}>
            Decode JWT
          </button>
          {jwtError && <p className="app-muted" style={{ color: "#fb7185", margin: 0 }}>{jwtError}</p>}
          {jwtHeader && (
            <div className="app-field">
              <span className="app-label">Header</span>
              <pre className="app-output" style={{ color: "var(--brandSecondary)" }}>{jwtHeader}</pre>
            </div>
          )}
          {jwtPayload && (
            <div className="app-field">
              <span className="app-label">Payload</span>
              <pre className="app-output">{jwtPayload}</pre>
            </div>
          )}
        </>
      )}
    </AppPanel>
  );
}
