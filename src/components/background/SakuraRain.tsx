"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSakura } from "@/lib/sakuraState";

const TAU = Math.PI * 2;
const PETAL_COLORS = ["#ffb3d1", "#ff9dc4", "#ffc7dd", "#ffe0eb", "#f78fb8"];

interface Petal {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  drift: number;
  windFactor: number;
  swayAmp: number;
  swaySpeed: number;
  rise: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  flipSpeed: number;
  alpha: number;
  sprite: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface Bokeh {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

/** Pre-render a single sakura petal so the loop only needs drawImage. */
function createPetalSprite(color: string): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const s = size / 2;
  ctx.translate(s, s);

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.7);
  ctx.bezierCurveTo(s * 0.62, -s * 0.9, s * 0.78, s * 0.05, s * 0.3, s * 0.62);
  ctx.quadraticCurveTo(s * 0.12, s * 0.86, 0, s * 0.52);
  ctx.quadraticCurveTo(-s * 0.12, s * 0.86, -s * 0.3, s * 0.62);
  ctx.bezierCurveTo(-s * 0.78, s * 0.05, -s * 0.62, -s * 0.9, 0, -s * 0.7);
  ctx.closePath();

  const gradient = ctx.createLinearGradient(0, -s * 0.8, 0, s * 0.7);
  gradient.addColorStop(0, "#fff4f8");
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, "rgba(214, 86, 138, 0.95)");
  ctx.fillStyle = gradient;
  ctx.fill();

  // Soft notch at the tip.
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.72, s * 0.075, s * 0.16, 0, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  // Central vein.
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.45);
  ctx.quadraticCurveTo(s * 0.08, s * 0.05, 0, s * 0.5);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  return canvas;
}

/** Soft, out-of-focus light used to add depth behind the petals. */
function createBokehSprite(): HTMLCanvasElement {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const s = size / 2;
  const gradient = ctx.createRadialGradient(s, s, 0, s, s, s);
  gradient.addColorStop(0, "rgba(255, 228, 240, 1)");
  gradient.addColorStop(0.35, "rgba(255, 190, 220, 0.55)");
  gradient.addColorStop(1, "rgba(255, 160, 205, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

export function SakuraRain() {
  const enabled = useSakura();
  const prefersReducedMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!enabled) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let petals: Petal[] = [];
    let drops: RainDrop[] = [];
    let bokeh: Bokeh[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let bokehSprite: HTMLCanvasElement | null = null;
    let frameId = 0;
    let last = performance.now();

    const createScene = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sprites = PETAL_COLORS.map(createPetalSprite);
      bokehSprite = createBokehSprite();

      const area = width * height;
      const petalCount = Math.round(Math.min(180, Math.max(36, area / 7500)));
      const dropCount = Math.round(Math.min(80, Math.max(20, area / 24000)));
      const bokehCount = Math.round(Math.min(20, Math.max(6, area / 70000)));

      petals = Array.from({ length: petalCount }, () => {
        const z = 0.55 + Math.random() * 0.9;
        return {
          x: Math.random() * (width + 120) - 60,
          y: Math.random() * height,
          z,
          size: (5 + Math.random() * 11) * (0.7 + z * 0.35),
          speed: 28 + Math.random() * 52,
          drift: -6 + Math.random() * 12,
          windFactor: 0.5 + z * 0.5,
          swayAmp: 10 + Math.random() * 22,
          swaySpeed: 0.35 + Math.random() * 0.9,
          rise: 3 + Math.random() * 12,
          phase: Math.random() * TAU,
          rot: Math.random() * TAU,
          rotSpeed: -1.8 + Math.random() * 3.6,
          flipSpeed: 0.0015 + Math.random() * 0.0018,
          alpha: Math.min(0.95, 0.35 + z * 0.42),
          sprite: Math.floor(Math.random() * PETAL_COLORS.length),
        };
      });

      drops = Array.from({ length: dropCount }, () => ({
        x: Math.random() * (width + 120) - 60,
        y: Math.random() * height,
        len: 12 + Math.random() * 20,
        speed: 420 + Math.random() * 420,
        alpha: 0.07 + Math.random() * 0.13,
      }));

      bokeh = Array.from({ length: bokehCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 18 + Math.random() * 34,
        speed: 4 + Math.random() * 10,
        drift: -4 + Math.random() * 8,
        phase: Math.random() * TAU,
        alpha: 0.04 + Math.random() * 0.09,
      }));
    };

    const draw = (now: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);

      // Soft bokeh lights behind everything.
      if (bokehSprite) {
        for (const light of bokeh) {
          light.y += light.speed * dt;
          light.x +=
            (light.drift + Math.sin(now * 0.0004 + light.phase) * 2) * dt;
          if (light.y > height + light.size) {
            light.y = -light.size;
            light.x = Math.random() * width;
          }
          if (light.x < -light.size) light.x = width + light.size;
          if (light.x > width + light.size) light.x = -light.size;

          const twinkle = 0.7 + 0.3 * Math.sin(now * 0.0008 + light.phase);
          ctx.globalAlpha = light.alpha * twinkle;
          ctx.drawImage(
            bokehSprite,
            light.x - light.size / 2,
            light.y - light.size / 2,
            light.size,
            light.size
          );
        }
        ctx.globalAlpha = 1;
      }

      // Fine rain streaks, slightly diagonal and very soft.
      const shear = Math.sin(now * 0.0002) * 0.08;
      ctx.strokeStyle = "rgb(205, 216, 255)";
      ctx.lineWidth = 1;
      for (const drop of drops) {
        drop.y += drop.speed * dt;
        drop.x += (26 + shear * 200) * dt;
        if (drop.y > height + drop.len) {
          drop.y = -drop.len - Math.random() * height * 0.2;
          drop.x = Math.random() * (width + 120) - 60;
        }
        if (drop.x > width + 20) drop.x = -20;

        ctx.globalAlpha = drop.alpha;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + drop.len * 0.16, drop.y + drop.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Two layered wind waves make the petals wander instead of falling straight.
      const wind =
        Math.sin(now * 0.00021) * 26 +
        Math.sin(now * 0.00057 + 1.9) * 14 +
        Math.sin(now * 0.00093 + 4.2) * 6;

      for (const petal of petals) {
        const sway = Math.sin(now * 0.0011 * petal.swaySpeed + petal.phase);
        const swirl = Math.cos(now * 0.0007 * petal.swaySpeed + petal.phase * 1.4);

        petal.x +=
          (petal.drift +
            wind * petal.windFactor +
            sway * petal.swayAmp +
            swirl * petal.swayAmp * 0.45) *
          dt;
        petal.y +=
          (petal.speed * petal.z -
            Math.sin(now * 0.0013 + petal.phase) * petal.rise) *
          dt;
        petal.rot += petal.rotSpeed * dt;

        if (petal.y > height + 30) {
          petal.y = -30;
          petal.x = Math.random() * (width + 120) - 60;
        }
        if (petal.y < -60) petal.y = height + 30;
        if (petal.x < -60) petal.x = width + 40;
        if (petal.x > width + 60) petal.x = -40;

        const flip =
          0.38 + 0.62 * Math.abs(Math.sin(now * petal.flipSpeed + petal.phase));

        ctx.save();
        ctx.translate(petal.x, petal.y);
        ctx.rotate(petal.rot);
        ctx.scale(1, flip);

        // A faint halo on near petals sells the dreamy depth.
        if (petal.z > 1.05) {
          ctx.globalAlpha = petal.alpha * 0.16;
          ctx.drawImage(
            sprites[petal.sprite],
            -petal.size * 0.9,
            -petal.size * 0.9,
            petal.size * 1.8,
            petal.size * 1.8
          );
        }

        ctx.globalAlpha = petal.alpha;
        ctx.drawImage(
          sprites[petal.sprite],
          -petal.size / 2,
          -petal.size / 2,
          petal.size,
          petal.size
        );
        ctx.restore();
      }
    };

    createScene();

    const frame = (now: number) => {
      frameId = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      draw(now, dt);
    };

    const handleResize = () => {
      cancelAnimationFrame(frameId);
      createScene();
      if (prefersReducedMotion) {
        draw(performance.now(), 0);
      } else {
        last = performance.now();
        frameId = requestAnimationFrame(frame);
      }
    };

    if (prefersReducedMotion) {
      // Respect reduced motion: show a calm static scene instead of animating.
      draw(performance.now(), 0);
    } else {
      last = performance.now();
      frameId = requestAnimationFrame(frame);
    }

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [enabled, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
