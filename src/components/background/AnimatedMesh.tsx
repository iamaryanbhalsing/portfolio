"use client";

import { useEffect, useRef } from "react";
import { audioState } from "@/lib/audioState";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useIsTouchDevice } from "@/hooks/useIsTouchDevice";
import { useMeshEnabled } from "@/lib/meshState";
import { useDoomsdayEnabled } from "@/lib/doomsdayState";

export function AnimatedMesh() {
  const svgRef = useRef<SVGSVGElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const frameRef = useRef<number>(0);
  const beatRef = useRef<number>(0);
  const prefersReducedMotion = usePrefersReducedMotion();
  const isTouchDevice = useIsTouchDevice();
  const meshEnabled = useMeshEnabled();
  const doomsday = useDoomsdayEnabled();

  useEffect(() => {
    // Skip the continuous SVG animation when Doomsday is active, when
    // disabled, on touch devices, and for users who prefer reduced motion.
    if (doomsday || !meshEnabled || prefersReducedMotion || isTouchDevice) return;

    const svg = svgRef.current;
    if (!svg) return;

    const nodeCount = 25;
    const nodes: { x: number; y: number; vx: number; vy: number; baseR: number }[] = [];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        baseR: 1.5,
      });
    }

    const handleMouse = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      };
    };

    window.addEventListener("mousemove", handleMouse, { passive: true });

    let lastBeatTime = 0;

    function simulateBeat() {
      if (!audioState.isPlaying) return;

      const beatInterval = 60000 / audioState.bpm;
      const now = performance.now();

      if (now - lastBeatTime >= beatInterval) {
        lastBeatTime = now;
        beatRef.current = (beatRef.current + 1) % 4;

        const onBeat = beatRef.current === 0;
        const onOffBeat = beatRef.current === 2;

        audioState.update({
          bass: onBeat ? 0.8 + Math.random() * 0.2 : 0.2 + Math.random() * 0.15,
          mid: 0.3 + Math.random() * 0.3,
          treble: onOffBeat ? 0.7 + Math.random() * 0.3 : 0.15 + Math.random() * 0.1,
          energy: 0.5 + Math.random() * 0.3,
        });
      } else {
        const t = (now - lastBeatTime) / beatInterval;
        const decay = 1 - t;
        audioState.update({
          bass: audioState.bass * 0.95,
          mid: audioState.mid * 0.97,
          treble: audioState.treble * 0.93,
          energy: audioState.energy * 0.96,
        });
      }
    }

    const circles = svg.querySelectorAll("circle");
    const lines = svg.querySelectorAll("line");

    function animate() {
      // Pause the animation while the tab is hidden to save battery/CPU.
      if (document.hidden) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }

      simulateBeat();

      const { bass, mid, energy } = audioState;
      const speedMultiplier = 1 + mid * 0.8;
      const radiusMultiplier = 1 + bass * 1.2;

      nodes.forEach((node) => {
        node.x += node.vx * speedMultiplier;
        node.y += node.vy * speedMultiplier;

        if (node.x < 0 || node.x > 100) node.vx *= -1;
        if (node.y < 0 || node.y > 100) node.vy *= -1;

        const dx = mouseRef.current.x - node.x;
        const dy = mouseRef.current.y - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20) {
          node.vx -= dx * 0.001;
          node.vy -= dy * 0.001;
        }
      });

      circles.forEach((circle, i) => {
        if (nodes[i]) {
          circle.setAttribute("cx", `${nodes[i].x}%`);
          circle.setAttribute("cy", `${nodes[i].y}%`);
          const r = nodes[i].baseR * radiusMultiplier;
          circle.setAttribute("r", `${r}`);
          circle.setAttribute("opacity", `${0.3 + energy * 0.5}`);
        }
      });

      let lineIdx = 0;
      const lineOpacityBoost = 1 + bass * 1.5;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (lines[lineIdx]) {
            const baseOpacity = dist < 25 ? (1 - dist / 25) * 0.3 : 0;
            const opacity = baseOpacity * lineOpacityBoost;
            lines[lineIdx].setAttribute("opacity", `${Math.min(opacity, 0.8)}`);
            lines[lineIdx].setAttribute("x1", `${nodes[i].x}%`);
            lines[lineIdx].setAttribute("y1", `${nodes[i].y}%`);
            lines[lineIdx].setAttribute("x2", `${nodes[j].x}%`);
            lines[lineIdx].setAttribute("y2", `${nodes[j].y}%`);
          }
          lineIdx++;
        }
      }

      frameRef.current = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      window.removeEventListener("mousemove", handleMouse);
      cancelAnimationFrame(frameRef.current);
    };
  }, [doomsday, meshEnabled, prefersReducedMotion, isTouchDevice]);

  if (doomsday || prefersReducedMotion || isTouchDevice) return null;

  const lineCount = (25 * 24) / 2;

  return (
    <div className="fixed inset-0 -z-20 pointer-events-none">
      <svg
        ref={svgRef}
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        {Array.from({ length: 25 }).map((_, i) => (
          <circle
            key={`node-${i}`}
            r="1.5"
            fill="#38BDF8"
            opacity="0.4"
          />
        ))}
        {Array.from({ length: lineCount }).map((_, i) => (
          <line
            key={`line-${i}`}
            stroke="#38BDF8"
            strokeWidth="0.5"
            opacity="0"
          />
        ))}
      </svg>
    </div>
  );
}
