"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { useDoomsdayEnabled } from "@/lib/doomsdayState";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * "Doomsday" — the optional cinematic dark room background inspired by
 * jdittmann.com: one wandering cold light in a foggy void, volumetric haze,
 * dense drifting dust, light-catching motes, dark obsidian and gold faceted
 * fragments, soft bloom, depth-of-field blur, grain and a heavy vignette.
 */
export function DoomsdayBackground() {
  const hostRef = useRef<HTMLDivElement>(null);
  const doomsday = useDoomsdayEnabled();
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!doomsday) return;
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      // CSS fallback remains visible when WebGL is unavailable.
      return;
    }

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const gpuName = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : "";
    const softwareGpu = /swiftshader|llvmpipe|software/i.test(gpuName);
    const compact =
      softwareGpu || window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070a);
    scene.fog = new THREE.FogExp2(0x0b1518, 0.062);

    const BOX = { x: 4.4, y: 2.8, zMin: -7.5, zMax: 9.5 };
    const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.25, 10.5);
    const camTarget = new THREE.Vector3(0.6, 0.1, 3.2);
    camera.lookAt(camTarget);

    const LIGHT_POS = new THREE.Vector3(0.6, 0.1, 3.2);
    const desiredLight = LIGHT_POS.clone();

    // ---------- lighting ----------
    scene.add(new THREE.HemisphereLight(0x506c7a, 0x040608, 0.35));
    scene.add(new THREE.AmbientLight(0x233a45, 0.18));
    const key = new THREE.PointLight(0xa8cddb, 12, 16, 2);
    key.position.copy(LIGHT_POS);
    scene.add(key);

    // Soft round light sprites (additive haze + sharp bright core).
    function makeRadialTexture(inner: string, outer: string, size = 256, mid = 0.5) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const ctx = c.getContext("2d")!;
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, inner);
      g.addColorStop(mid, outer);
      const m = /rgba\(([^,]+),([^,]+),([^,]+),([^)]+)\)/.exec(outer);
      if (m) {
        const end = 0.82;
        for (let k = 1; k <= 12; k++) {
          const t = mid + ((end - mid) * k) / 12;
          const f = Math.exp(-Math.pow(k / 12, 2) * 4.5) * (1 - k / 12);
          g.addColorStop(t, `rgba(${m[1]},${m[2]},${m[3]},${(parseFloat(m[4]) * f).toFixed(4)})`);
        }
      }
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    const glowTex = makeRadialTexture("rgba(205,236,245,0.9)", "rgba(130,195,205,0.25)");
    const hazeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x4b7b8a,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.22,
      })
    );
    hazeSprite.position.copy(LIGHT_POS);
    hazeSprite.scale.setScalar(5.5);
    scene.add(hazeSprite);

    const coreTex = makeRadialTexture("rgba(230,248,250,1)", "rgba(140,210,215,0.55)", 128, 0.07);
    const coreSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coreTex,
        color: 0xb2d0d2,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.6,
      })
    );
    coreSprite.position.copy(LIGHT_POS);
    coreSprite.scale.setScalar(0.6);
    scene.add(coreSprite);

    // ---------- soft studio environment for rock reflections ----------
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x05080c);
    const panelSpecs: [number, number, number, number, number, string][] = [
      [-8, 0, 3, 2.4, 1.6, "#cde8f2"],
      [8, 2, 1, 1.4, 1.1, "#f0bb48"],
      [0, 9, 2.5, 2.0, 1.5, "#9fc6d8"],
      [0, -8, 4, 1.2, 0.9, "#e0c38a"],
    ];
    const panelDisc = (() => {
      const n = 64;
      const c = document.createElement("canvas");
      c.width = c.height = n;
      const ctx = c.getContext("2d")!;
      const img = ctx.createImageData(n, n);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const dx = ((x + 0.5) / n) * 2 - 1;
          const dy = ((y + 0.5) / n) * 2 - 1;
          const r = Math.sqrt(dx * dx + dy * dy);
          const v = r >= 1 ? 0 : Math.exp(-r * r * 3.2) * (1 - r * r);
          const o = (y * n + x) * 4;
          img.data[o] = 255;
          img.data[o + 1] = 255;
          img.data[o + 2] = 255;
          img.data[o + 3] = Math.round(v * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const envPanels: THREE.Mesh[] = [];
    panelSpecs.forEach(([x, y, z, pw, ph, color]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), map: panelDisc, transparent: true, depthWrite: false, side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
      envPanels.push(m);
    });
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(envScene, 0.02).texture;
    pmrem.dispose();
    envPanels.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    panelDisc.dispose();

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x0b0c0e,
      roughness: 0.32,
      metalness: 0.25,
      flatShading: true,
      envMap,
      envMapIntensity: 0.85,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xb8842a,
      metalness: 1,
      roughness: 0.3,
      flatShading: true,
      envMap,
      envMapIntensity: 0.55,
    });

    // ---------- floating faceted fragments ----------
    const ROCK_COUNT = compact ? 24 : 48;
    const rocks: THREE.Mesh[] = [];
    const rPos = new Float32Array(ROCK_COUNT * 3);
    const rRot = new Float32Array(ROCK_COUNT * 3);
    const rSeed = new Float32Array(ROCK_COUNT);

    function knappedRock(seed: number) {
      const geo = new THREE.IcosahedronGeometry(1, compact ? 1 : 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const n =
          Math.sin(v.x * 3.7 + seed * 1.3) * 0.14 +
          Math.cos(v.y * 4.3 - seed * 0.7) * 0.12 +
          Math.sin(v.z * 3.1 + seed * 2.1) * 0.1;
        v.multiplyScalar(1 + n);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      return geo;
    }

    for (let i = 0; i < ROCK_COUNT; i++) {
      const geo = knappedRock(i * 1.7 + 0.3);
      const isGold = i % 8 === 1;
      const mesh = new THREE.Mesh(geo, isGold ? goldMat : obsidianMat);
      const s = 0.22 + Math.random() * 0.48;
      mesh.scale.setScalar(s);
      const x = (Math.random() * 2 - 1) * BOX.x * 0.9;
      const y = (Math.random() * 2 - 1) * BOX.y * 0.85;
      const z = BOX.zMin + Math.random() * (BOX.zMax - BOX.zMin) * 0.8;
      rPos[i * 3] = x;
      rPos[i * 3 + 1] = y;
      rPos[i * 3 + 2] = z;
      rRot[i * 3] = (Math.random() - 0.5) * 0.25;
      rRot[i * 3 + 1] = (Math.random() - 0.5) * 0.25;
      rRot[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
      rSeed[i] = Math.random() * 1000;
      mesh.position.set(x, y, z);
      mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      scene.add(mesh);
      rocks.push(mesh);
    }

    // ---------- fine dust ----------
    const DUST_COUNT = compact ? 4000 : 16000;
    const dPos = new Float32Array(DUST_COUNT * 3);
    const dVel = new Float32Array(DUST_COUNT * 3);
    const dSize = new Float32Array(DUST_COUNT);
    const dSeed = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      dPos[i * 3] = (Math.random() * 2 - 1) * BOX.x;
      dPos[i * 3 + 1] = (Math.random() * 2 - 1) * BOX.y;
      dPos[i * 3 + 2] = BOX.zMin + Math.random() * (BOX.zMax - BOX.zMin);
      dSize[i] = 0.003 + Math.pow(Math.random(), 4.5) * 0.055;
      dSeed[i] = Math.random() * 1000;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dSize, 1));
    dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dSeed, 1));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: dpr } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uPixelRatio;
        attribute float aSize;
        attribute float aSeed;
        varying float vSeed;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vSeed = aSeed;
          gl_PointSize = aSize * uPixelRatio * (200.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv) * 2.0;
          float falloff = pow(smoothstep(1.0, 0.0, r), 2.0);
          float tone = 0.16 + 0.32 * fract(vSeed * 0.37);
          gl_FragColor = vec4(vec3(tone), falloff * 0.22);
        }
      `,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));

    // ---------- light-catching motes ----------
    const MOTE_COUNT = compact ? 200 : 650;
    const moPos = new Float32Array(MOTE_COUNT * 3);
    const moVel = new Float32Array(MOTE_COUNT * 3);
    const moSize = new Float32Array(MOTE_COUNT);
    const moSeed = new Float32Array(MOTE_COUNT);
    for (let i = 0; i < MOTE_COUNT; i++) {
      moPos[i * 3] = (Math.random() * 2 - 1) * BOX.x;
      moPos[i * 3 + 1] = (Math.random() * 2 - 1) * BOX.y;
      moPos[i * 3 + 2] = BOX.zMin + Math.random() * (BOX.zMax - BOX.zMin);
      moSize[i] = 0.008 + Math.random() * 0.016;
      moSeed[i] = Math.random() * 1000;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(moPos, 3));
    moteGeo.setAttribute("aSize", new THREE.BufferAttribute(moSize, 1));
    moteGeo.setAttribute("aSeed", new THREE.BufferAttribute(moSeed, 1));
    const moteMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: dpr },
        uTime: { value: 0 },
        uLightPos: { value: LIGHT_POS.clone() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uPixelRatio;
        uniform float uTime;
        uniform vec3 uLightPos;
        attribute float aSize;
        attribute float aSeed;
        varying float vSeed;
        varying float vGlow;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vSeed = aSeed;
          float d = distance(position, uLightPos);
          vGlow = smoothstep(4.5, 0.2, d);
          float twinkle = 0.55 + 0.45 * sin(uTime * (1.4 + fract(aSeed * 0.123) * 2.2) + aSeed);
          gl_PointSize = aSize * uPixelRatio * (1.0 + vGlow * 2.2) * twinkle * (220.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vSeed;
        varying float vGlow;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv) * 2.0;
          float falloff = pow(smoothstep(1.0, 0.0, r), 2.2);
          vec3 cool = vec3(0.28, 0.38, 0.42);
          vec3 warm = vec3(0.75, 0.70, 0.60);
          vec3 col = mix(cool, warm, vGlow);
          float alpha = falloff * (0.14 + vGlow * 0.32);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    scene.add(new THREE.Points(moteGeo, moteMat));

    // ---------- distant stars ----------
    const STAR_COUNT = compact ? 400 : 1500;
    const fsPos = new Float32Array(STAR_COUNT * 3);
    const fsSize = new Float32Array(STAR_COUNT);
    const fsSeed = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
      fsPos[i * 3] = (Math.random() * 2 - 1) * BOX.x * 5;
      fsPos[i * 3 + 1] = (Math.random() * 2 - 1) * BOX.y * 5;
      fsPos[i * 3 + 2] = BOX.zMin - 12 - Math.random() * 48;
      fsSize[i] = 0.35 + Math.pow(Math.random(), 7) * 3.4;
      fsSeed[i] = Math.random() * 1000;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(fsPos, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(fsSize, 1));
    starGeo.setAttribute("aSeed", new THREE.BufferAttribute(fsSeed, 1));
    const starMat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: dpr } },
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `
        uniform float uPixelRatio;
        attribute float aSize;
        attribute float aSeed;
        varying float vSeed;
        void main() {
          vSeed = aSeed;
          gl_PointSize = aSize * uPixelRatio;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv) * 2.0;
          float falloff = pow(smoothstep(1.0, 0.0, r), 2.0);
          float tone = 0.28 + 0.28 * fract(vSeed * 0.53);
          float a = falloff * (0.12 + 0.26 * fract(vSeed * 0.21));
          gl_FragColor = vec4(vec3(tone), a);
        }
      `,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // ---------- post processing ----------
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.9, 0.65);
    composer.addPass(bloom);
    let bokehFocus: { value: number } | null = null;
    let bokehPass: BokehPass | null = null;
    if (!compact && !softwareGpu) {
      bokehPass = new BokehPass(scene, camera, {
        focus: camera.position.distanceTo(LIGHT_POS),
        aperture: 0.0125,
        maxblur: 0.0135,
      });
      bokehFocus = (bokehPass.uniforms as Record<string, { value: number }>)["focus"];
      composer.addPass(bokehPass);
    }
    const gradePass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0 },
        uAmount: { value: 0.045 },
        uDesat: { value: 0.72 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform float uAmount;
        uniform float uDesat;
        varying vec2 vUv;
        float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          float grain = (rand(vUv * uTime * 60.0) - 0.5) * uAmount;
          color.rgb += grain;
          float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          color.rgb = mix(color.rgb, vec3(lum), uDesat) * 0.72;
          vec2 c = vUv - 0.5;
          float vig = smoothstep(1.0, 0.25, length(c));
          color.rgb *= mix(0.05, 1.0, vig);
          gl_FragColor = color;
        }
      `,
    });
    gradePass.renderToScreen = true;
    composer.addPass(gradePass);

    // ---------- pointer interaction ----------
    const pointer = { x: 0, y: 0, active: false };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloom.setSize(w, h);
      if (prefersReducedMotion) composer.render();
    };
    window.addEventListener("resize", onResize);

    // ---------- gentle drift physics ----------
    function stepParticle(
      pos: Float32Array,
      vel: Float32Array,
      seed: Float32Array,
      count: number,
      dt: number,
      t: number,
      agitation: number
    ) {
      const turbAmp = 0.01 * (1 + agitation * 10);
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        const iy = ix + 1;
        const iz = ix + 2;
        const px = pos[ix], py = pos[iy], pz = pos[iz];
        let vx = vel[ix], vy = vel[iy], vz = vel[iz];
        const sd = seed[i];

        vx += (Math.sin(py * 0.8 + t * 0.15 + sd) + Math.sin(pz - t * 0.11)) * turbAmp * dt;
        vy += (Math.sin(pz * 0.7 - t * 0.13 + sd) + Math.sin(px * 1.1 + t * 0.09)) * turbAmp * dt;
        vz += (Math.sin(px * 0.9 + t * 0.12 + sd) + Math.sin(py * 0.9 - t * 0.1)) * turbAmp * dt;

        // soft pull toward the wandering light, with a gentle core repulsion
        const dx = LIGHT_POS.x - px;
        const dy = LIGHT_POS.y - py;
        const dz = LIGHT_POS.z - pz;
        const d2 = dx * dx + dy * dy + dz * dz + 0.4;
        const pull = Math.min(0.18 / d2, 0.35) * dt;
        vx += dx * pull;
        vy += dy * pull;
        vz += dz * pull;
        if (d2 < 2.2) {
          const push = (2.2 - d2) * 0.18 * dt;
          vx -= dx * push;
          vy -= dy * push;
          vz -= dz * push;
        }

        const damp = Math.exp(-0.85 * dt);
        vx *= damp;
        vy *= damp;
        vz *= damp;
        vel[ix] = vx;
        vel[iy] = vy;
        vel[iz] = vz;
        let nx = px + vx * dt;
        let ny = py + vy * dt;
        let nz = pz + vz * dt;
        if (nx < -BOX.x) { nx = -BOX.x; vel[ix] *= -0.4; }
        if (nx > BOX.x) { nx = BOX.x; vel[ix] *= -0.4; }
        if (ny < -BOX.y) { ny = -BOX.y; vel[iy] *= -0.4; }
        if (ny > BOX.y) { ny = BOX.y; vel[iy] *= -0.4; }
        if (nz < BOX.zMin) { nz = BOX.zMin; vel[iz] *= -0.4; }
        if (nz > BOX.zMax) { nz = BOX.zMax; vel[iz] *= -0.4; }
        pos[ix] = nx;
        pos[iy] = ny;
        pos[iz] = nz;
      }
    }

    let raf = 0;
    let lastFrame = performance.now();
    let elapsed = 0;
    let slowFrames = 0;
    let checkFrames = 0;
    let qualityReduced = false;
    let coreWander = 1;
    let coreWanderTarget = 1;
    let coreWanderTimer = 0;
    let glowWander = 1;
    let glowWanderTarget = 1;
    let glowWanderTimer = 0;
    let agitation = 0;
    const prevLight = LIGHT_POS.clone();
    const deskGlow = window.matchMedia("(hover: hover) and (pointer: fine)").matches ? 1.6 : 1;

    function updateLight(dt: number, t: number) {
      coreWanderTimer -= dt;
      if (coreWanderTimer <= 0) {
        coreWanderTarget = 0.72 + Math.random() * 0.75;
        coreWanderTimer = 1.1 + Math.random() * 2.6;
      }
      coreWander += (coreWanderTarget - coreWander) * Math.min(dt * 1.3, 1);

      glowWanderTimer -= dt;
      if (glowWanderTimer <= 0) {
        glowWanderTarget = 0.6 + Math.random() * 0.85;
        glowWanderTimer = 1.6 + Math.random() * 3.4;
      }
      glowWander += (glowWanderTarget - glowWander) * Math.min(dt * 0.9, 1);

      if (pointer.active) {
        desiredLight.set(
          0.6 + pointer.x * 2.6,
          0.1 - pointer.y * 1.5,
          3.2 + Math.sin(t * 0.2) * 0.35
        );
      } else {
        desiredLight.set(
          0.6 + Math.sin(t * 0.17) * 0.55,
          0.1 + Math.cos(t * 0.23) * 0.35,
          3.2 + Math.sin(t * 0.13) * 0.4
        );
      }
      const rawSpeed = dt > 0 ? prevLight.distanceTo(LIGHT_POS) / dt : 0;
      agitation = Math.min(agitation + rawSpeed * 0.05, 1.5);
      agitation *= Math.exp(-0.8 * dt);
      LIGHT_POS.lerp(desiredLight, Math.min(dt * 1.8, 1));
      prevLight.copy(LIGHT_POS);

      key.position.copy(LIGHT_POS);
      hazeSprite.position.copy(LIGHT_POS);
      hazeSprite.material.opacity = Math.min(0.12 + 0.07 * glowWander, 1);
      hazeSprite.scale.setScalar(
        (4.8 + Math.sin(t * 1.3) * 0.25 + agitation * 1.5) * (0.85 + 0.25 * glowWander) * deskGlow
      );
      coreSprite.position.copy(LIGHT_POS);
      coreSprite.scale.setScalar((0.58 + Math.sin(t * 1.3) * 0.04 + agitation * 0.12) * coreWander);
      moteMat.uniforms.uLightPos.value.copy(LIGHT_POS);
      moteMat.uniforms.uTime.value = t;
      if (bokehFocus) bokehFocus.value = camera.position.distanceTo(LIGHT_POS);
    }

    function downgradeQuality() {
      if (qualityReduced) return;
      qualityReduced = true;
      if (bokehPass) bokehPass.enabled = false;
      bloom.strength = 0.45;
      renderer.setPixelRatio(1);
      composer.setPixelRatio(1);
      bloom.setSize(Math.max(320, Math.floor(window.innerWidth / 2)), Math.max(240, Math.floor(window.innerHeight / 2)));
    }

    function animate() {
      raf = requestAnimationFrame(animate);
      const now = performance.now();
      const rawDt = (now - lastFrame) / 1000;
      lastFrame = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;
      const t = elapsed;

      // Software WebGL / weak GPUs: drop depth-of-field and bloom resolution
      // after a few slow frames so scrolling and UI stay responsive.
      if (!qualityReduced && checkFrames < 14) {
        checkFrames++;
        if (rawDt > 0.065) slowFrames++;
        if (checkFrames === 14) {
          if (slowFrames >= 6) downgradeQuality();
        }
      }

      updateLight(dt, t);
      stepParticle(dPos, dVel, dSeed, DUST_COUNT, dt, t, agitation);
      stepParticle(moPos, moVel, moSeed, MOTE_COUNT, dt, t, agitation);
      dustGeo.attributes.position.needsUpdate = true;
      moteGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < ROCK_COUNT; i++) {
        const ix = i * 3;
        const iy = ix + 1;
        const iz = ix + 2;
        rocks[i].rotation.x += rRot[ix] * dt;
        rocks[i].rotation.y += rRot[iy] * dt;
        rocks[i].rotation.z += rRot[iz] * dt;
        rPos[ix] += Math.sin(t * 0.11 + rSeed[i]) * 0.015 * dt;
        rPos[iy] += Math.cos(t * 0.09 + rSeed[i]) * 0.015 * dt;
        rocks[i].position.set(rPos[ix], rPos[iy], rPos[iz]);
      }
      gradePass.uniforms.uTime.value = t;
      composer.render();
    }

    if (prefersReducedMotion) {
      updateLight(0.016, 0);
      gradePass.uniforms.uTime.value = 0;
      composer.render();
    } else {
      const onVisibility = () => {
        if (document.hidden) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else if (!raf) {
          lastFrame = performance.now();
          animate();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      animate();
      return () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("resize", onResize);
        dustGeo.dispose(); dustMat.dispose();
        moteGeo.dispose(); moteMat.dispose();
        starGeo.dispose(); starMat.dispose();
        rocks.forEach((r) => r.geometry.dispose());
        obsidianMat.dispose(); goldMat.dispose();
        glowTex.dispose(); coreTex.dispose(); envMap.dispose();
        composer.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      dustGeo.dispose(); dustMat.dispose();
      moteGeo.dispose(); moteMat.dispose();
      starGeo.dispose(); starMat.dispose();
      rocks.forEach((r) => r.geometry.dispose());
      obsidianMat.dispose(); goldMat.dispose();
      glowTex.dispose(); coreTex.dispose(); envMap.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [doomsday, prefersReducedMotion]);

  if (!doomsday) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-30 h-full w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 46% 40% at 53% 48%, rgba(90,140,155,0.06) 0%, rgba(11,21,24,0.04) 45%, rgba(5,7,10,0) 78%), #05070a",
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(3,5,8,0.38) 0%, rgba(3,5,8,0.68) 100%)",
          zIndex: 1,
        }}
      />
    </div>
  );
}
