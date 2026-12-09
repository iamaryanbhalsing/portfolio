"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const LOGS = [
  "initializing exploit chain",
  "bypassing firewall",
  "spoofing MAC address",
  "escalating privileges",
  "decrypting secrets.db",
  "exfiltrating coffee supply",
  "hiding traces",
];

const CHARS = "01アイウエオカキクケコサシスセソタチツテトナニヌネノABCDEF#$%&";

export function HackWidget() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [granted, setGranted] = useState(false);

  const effectiveStep = prefersReducedMotion ? LOGS.length : step;
  const effectiveGranted = prefersReducedMotion || granted;

  useEffect(() => {
    if (prefersReducedMotion) return;

    const timers = LOGS.map((_, index) =>
      window.setTimeout(() => setStep(index + 1), 220 * (index + 1))
    );
    const done = window.setTimeout(
      () => setGranted(true),
      220 * LOGS.length + 350
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(done);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const fontSize = 13;
    let width = 0;
    let height = 0;
    let columns = 0;
    let drops: number[] = [];
    let frame = 0;
    let stopped = false;
    let lastDraw = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = Math.max(1, Math.floor(width / fontSize));
      drops = Array.from({ length: columns }, () => Math.random() * (height / fontSize));
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (time: number) => {
      if (stopped) return;

      if (time - lastDraw > 55) {
        lastDraw = time;
        ctx.fillStyle = "rgba(5, 8, 5, 0.2)";
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${fontSize}px "Fira Code", "JetBrains Mono", monospace`;
        ctx.textBaseline = "top";

        for (let i = 0; i < drops.length; i += 1) {
          const char = CHARS[Math.floor(Math.random() * CHARS.length)];
          const x = i * fontSize;
          const y = drops[i] * fontSize;
          ctx.fillStyle = Math.random() > 0.9 ? "#c8ffc8" : "#2fbf2f";
          ctx.fillText(char, x, y);

          if (y > height && Math.random() > 0.975) {
            drops[i] = 0;
          } else {
            drops[i] += 1;
          }
        }
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    const stopTimer = window.setTimeout(() => {
      stopped = true;
      cancelAnimationFrame(frame);
    }, 9000);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(stopTimer);
      observer.disconnect();
    };
  }, [prefersReducedMotion]);

  return (
    <div className="terminal-widget terminal-hack">
      <div className="terminal-hack-screen">
        {!prefersReducedMotion && (
          <canvas ref={canvasRef} className="terminal-hack-canvas" aria-hidden="true" />
        )}
        <div className="terminal-hack-log">
          {LOGS.slice(0, effectiveStep).map((log) => (
            <p key={log} className="terminal-hack-line" style={{ animationDelay: "0ms" }}>
              <span className="terminal-hack-ok">[ ok ]</span> {log}
            </p>
          ))}
          {effectiveGranted && (
            <>
              <p className="terminal-hack-granted">ACCESS GRANTED</p>
              <p className="terminal-hack-sub">
                just kidding — this is still a portfolio. no systems were harmed.
              </p>
            </>
          )}
          {!effectiveGranted && (
            <p className="terminal-hack-line terminal-hack-cursor">
              <span className="terminal-cursor blink">█</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
