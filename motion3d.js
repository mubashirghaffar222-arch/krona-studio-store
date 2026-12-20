/**
 * KRONA 3D Motion Graphics Engine
 * Zero-dependency 60fps 3D projection, interactive exploded-view hardware inspector,
 * kinetic hero gyroscope, 3D acoustic wave mesh, and damped 3D perspective card tilt.
 */

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function rotate3D(x, y, z, rx, ry, rz = 0) {
  // Rotate around Y (yaw)
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  let x1 = x * cosY + z * sinY;
  let z1 = -x * sinY + z * cosY;

  // Rotate around X (pitch)
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  let y2 = y * cosX - z1 * sinX;
  let z2 = y * sinX + z1 * cosX;

  // Rotate around Z (roll)
  if (rz !== 0) {
    const cosZ = Math.cos(rz);
    const sinZ = Math.sin(rz);
    const x3 = x1 * cosZ - y2 * sinZ;
    const y3 = x1 * sinZ + y2 * cosZ;
    return { x: x3, y: y3, z: z2 };
  }
  return { x: x1, y: y2, z: z2 };
}

function project3D(p, cx, cy, fov = 560, camZ = 420) {
  const scale = fov / Math.max(40, camZ - p.z);
  return {
    x: cx + p.x * scale,
    y: cy + p.y * scale,
    scale,
    z: p.z
  };
}

function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

// =========================================================
// 1. Hero 3D Kinetic Acoustic Gyroscope & Particle Field
// =========================================================
export function initHero3D(canvas) {
  if (!canvas) return;

  const particles = Array.from({ length: 72 }, (_, i) => {
    const theta = (i / 72) * Math.PI * 2 * 3;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 72);
    const r = 135 + (i % 5) * 28;
    return {
      x: r * Math.sin(phi) * Math.cos(theta),
      y: r * Math.sin(phi) * Math.sin(theta),
      z: r * Math.cos(phi),
      size: 1.2 + (i % 3) * 0.9,
      accent: i % 3 === 0
    };
  });

  const rings = [
    { radius: 150, tiltX: 0.55, tiltZ: 0.25, speed: 0.0045, color: 'rgba(255, 108, 48, 0.36)', segments: 64 },
    { radius: 192, tiltX: -0.7, tiltZ: 0.5, speed: -0.0032, color: 'rgba(217, 119, 66, 0.22)', segments: 72 },
    { radius: 230, tiltX: 1.15, tiltZ: -0.4, speed: 0.0022, color: 'rgba(245, 245, 247, 0.12)', segments: 80 }
  ];

  let targetMX = 0;
  let targetMY = 0;
  let mx = 0;
  let my = 0;
  let time = 0;

  const heroFrame = canvas.closest('.hero-frame') || canvas;
  heroFrame.addEventListener('pointermove', (e) => {
    const rect = heroFrame.getBoundingClientRect();
    targetMX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.65;
    targetMY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
  });
  heroFrame.addEventListener('pointerleave', () => {
    targetMX = 0;
    targetMY = 0;
  });

  function renderFrame() {
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    mx += (targetMX - mx) * 0.06;
    my += (targetMY - my) * 0.06;

    const cx = w * 0.72;
    const cy = h * 0.5;
    const fov = Math.min(w, h) * 0.95;

    // Draw orbital acoustic rings
    for (const ring of rings) {
      ctx.beginPath();
      const angleOffset = time * ring.speed * 60;
      for (let i = 0; i <= ring.segments; i++) {
        const a = (i / ring.segments) * Math.PI * 2 + angleOffset;
        const px = Math.cos(a) * ring.radius;
        const py = Math.sin(a) * ring.radius;
        const pz = Math.sin(a * 3 + time * 1.4) * 10;
        const r1 = rotate3D(px, py, pz, ring.tiltX + my, time * 0.25 + mx, ring.tiltZ);
        const proj = project3D(r1, cx, cy, fov, 460);
        if (i === 0) ctx.moveTo(proj.x, proj.y);
        else ctx.lineTo(proj.x, proj.y);
      }
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Depth-sort & render floating copper/titanium particles
    const projected = particles
      .map((pt) => {
        const r = rotate3D(pt.x, pt.y, pt.z, 0.35 + my + time * 0.08, time * 0.18 + mx, 0.12);
        return { ...project3D(r, cx, cy, fov, 460), size: pt.size, accent: pt.accent };
      })
      .sort((a, b) => a.z - b.z);

    for (const pt of projected) {
      const alpha = Math.max(0.1, Math.min(0.95, (pt.z + 240) / 420));
      const rad = Math.max(0.6, pt.size * pt.scale);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = pt.accent
        ? `rgba(255, 118, 56, ${alpha.toFixed(2)})`
        : `rgba(235, 238, 245, ${(alpha * 0.55).toFixed(2)})`;
      ctx.fill();
    }

    if (!prefersReducedMotion()) {
      time += 0.016;
      requestAnimationFrame(renderFrame);
    }
  }

  renderFrame();
}

// =========================================================
// 2. Interactive 360° Exploded-View 3D CNC Acoustic Core Viewer
// =========================================================
const THEMES_3D = {
  copper: {
    name: 'Obsidian / Copper',
    primary: [255, 108, 48],
    secondary: [217, 119, 66],
    metal: [175, 182, 198],
    glow: 'rgba(255, 91, 36, 0.26)'
  },
  titanium: {
    name: 'Brushed Titanium',
    primary: [216, 224, 240],
    secondary: [132, 145, 168],
    metal: [235, 240, 248],
    glow: 'rgba(180, 198, 230, 0.22)'
  },
  ember: {
    name: 'Molten Ember',
    primary: [255, 68, 28],
    secondary: [255, 170, 68],
    metal: [195, 145, 128],
    glow: 'rgba(255, 76, 28, 0.34)'
  }
};

export function initStudio3DViewer(canvas, controls) {
  if (!canvas) return;

  const state3D = {
    yaw: -0.58,
    pitch: 0.34,
    targetYaw: -0.58,
    targetPitch: 0.34,
    zoom: 1,
    targetZoom: 1,
    exploded: 0,
    targetExploded: 0.55,
    wireframe: false,
    autoOrbit: true,
    theme: 'copper',
    dragging: false,
    lastX: 0,
    lastY: 0,
    time: 0
  };

  // Interactive Pointer Drag-to-Orbit
  canvas.addEventListener('pointerdown', (e) => {
    state3D.dragging = true;
    state3D.autoOrbit = false;
    state3D.lastX = e.clientX;
    state3D.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
    controls?.syncButtons?.(state3D);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state3D.dragging) return;
    const dx = e.clientX - state3D.lastX;
    const dy = e.clientY - state3D.lastY;
    state3D.lastX = e.clientX;
    state3D.lastY = e.clientY;
    state3D.targetYaw += dx * 0.0085;
    state3D.targetPitch = Math.max(-1.15, Math.min(1.15, state3D.targetPitch + dy * 0.0075));
  });

  const endDrag = () => {
    state3D.dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Subtle wheel zoom when hovering over 3D stage (with Shift or pinch-friendly clamp)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) < 4) return;
      if (e.ctrlKey || e.shiftKey) {
        e.preventDefault();
        state3D.targetZoom = Math.max(0.75, Math.min(1.4, state3D.targetZoom - e.deltaY * 0.001));
      }
    },
    { passive: false }
  );

  // Build reusable 3D cylinder / ring / cone slice geometry for the AURA-01 Acoustic Assembly
  function buildRingPolygons(radiusOuter, radiusInner, zOffset, thickness, segments, kind, label) {
    const polys = [];
    const halfT = thickness / 2;
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);

      // Outer rim quad
      polys.push({
        kind,
        side: 'rim',
        label: i === 0 ? label : null,
        pts: [
          { x: c0 * radiusOuter, y: s0 * radiusOuter, z: zOffset - halfT },
          { x: c1 * radiusOuter, y: s1 * radiusOuter, z: zOffset - halfT },
          { x: c1 * radiusOuter, y: s1 * radiusOuter, z: zOffset + halfT },
          { x: c0 * radiusOuter, y: s0 * radiusOuter, z: zOffset + halfT }
        ]
      });

      // Front face ring quad
      polys.push({
        kind,
        side: 'front',
        pts: [
          { x: c0 * radiusInner, y: s0 * radiusInner, z: zOffset + halfT },
          { x: c1 * radiusInner, y: s1 * radiusInner, z: zOffset + halfT },
          { x: c1 * radiusOuter, y: s1 * radiusOuter, z: zOffset + halfT },
          { x: c0 * radiusOuter, y: s0 * radiusOuter, z: zOffset + halfT }
        ]
      });

      // Back face ring quad
      polys.push({
        kind,
        side: 'back',
        pts: [
          { x: c0 * radiusOuter, y: s0 * radiusOuter, z: zOffset - halfT },
          { x: c1 * radiusOuter, y: s1 * radiusOuter, z: zOffset - halfT },
          { x: c1 * radiusInner, y: s1 * radiusInner, z: zOffset - halfT },
          { x: c0 * radiusInner, y: s0 * radiusInner, z: zOffset - halfT }
        ]
      });
    }
    return polys;
  }

  function buildDiaphragmCone(radius, zOffset, depth, segments) {
    const polys = [];
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const midR = radius * 0.42;
      polys.push({
        kind: 'beryllium',
        side: 'front',
        pts: [
          { x: Math.cos(a0) * radius, y: Math.sin(a0) * radius, z: zOffset },
          { x: Math.cos(a1) * radius, y: Math.sin(a1) * radius, z: zOffset },
          { x: Math.cos(a1) * midR, y: Math.sin(a1) * midR, z: zOffset + depth },
          { x: Math.cos(a0) * midR, y: Math.sin(a0) * midR, z: zOffset + depth }
        ]
      });
      polys.push({
        kind: 'dome',
        side: 'front',
        pts: [
          { x: Math.cos(a0) * midR, y: Math.sin(a0) * midR, z: zOffset + depth },
          { x: Math.cos(a1) * midR, y: Math.sin(a1) * midR, z: zOffset + depth },
          { x: 0, y: 0, z: zOffset + depth + 12 }
        ]
      });
    }
    return polys;
  }

  function shadeColor(kind, side, intensity, theme) {
    const k = Math.max(0.18, Math.min(1.15, intensity));
    if (kind === 'copper') {
      const [r, g, b] = theme.primary;
      const boost = side === 'rim' ? 1.08 : 0.92;
      return `rgb(${Math.min(255, Math.round(r * k * boost))}, ${Math.min(255, Math.round(g * k * boost))}, ${Math.min(255, Math.round(b * k * boost))})`;
    }
    if (kind === 'beryllium') {
      const [r, g, b] = theme.secondary;
      return `rgb(${Math.min(255, Math.round((r * 0.65 + 48) * k))}, ${Math.min(255, Math.round((g * 0.65 + 48) * k))}, ${Math.min(255, Math.round((b * 0.65 + 54) * k))})`;
    }
    if (kind === 'dome') {
      const [r, g, b] = theme.primary;
      return `rgb(${Math.min(255, Math.round((r * 0.85 + 35) * k))}, ${Math.min(255, Math.round((g * 0.85 + 30) * k))}, ${Math.min(255, Math.round((b * 0.85 + 30) * k))})`;
    }
    if (kind === 'cushion') {
      const base = Math.round(28 + 34 * k);
      return `rgb(${base}, ${base + 2}, ${base + 6})`;
    }
    // CNC 6061 anodized obsidian / titanium
    const [mr, mg, mb] = theme.metal;
    const factor = kind === 'chassis' ? 0.34 : 0.56;
    return `rgb(${Math.round(mr * factor * k)}, ${Math.round(mg * factor * k)}, ${Math.round(mb * factor * k)})`;
  }

  function drawScene() {
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    if (state3D.autoOrbit && !prefersReducedMotion()) {
      state3D.targetYaw += 0.0055;
    }

    state3D.yaw += (state3D.targetYaw - state3D.yaw) * 0.1;
    state3D.pitch += (state3D.targetPitch - state3D.pitch) * 0.1;
    state3D.exploded += (state3D.targetExploded - state3D.exploded) * 0.09;
    state3D.zoom += (state3D.targetZoom - state3D.zoom) * 0.1;

    const theme = THEMES_3D[state3D.theme] || THEMES_3D.copper;
    const cx = w * 0.5;
    const cy = h * 0.51;
    const fov = Math.min(w, h) * 1.08 * state3D.zoom;

    // Ambient volumetric backlight glow
    const glowGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.min(w, h) * 0.48);
    glowGrad.addColorStop(0, theme.glow);
    glowGrad.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle 3D architectural floor grid below object
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let g = -160; g <= 160; g += 40) {
      const p1 = project3D(rotate3D(g, 132, -160, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      const p2 = project3D(rotate3D(g, 132, 160, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const q1 = project3D(rotate3D(-160, 132, g, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      const q2 = project3D(rotate3D(160, 132, g, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }
    ctx.restore();

    const exp = state3D.exploded;
    const pulse = prefersReducedMotion() ? 0 : Math.sin(state3D.time * 2.6) * 4.5;

    // 5-Layer CNC Acoustic Assembly
    const layers = [
      ...buildRingPolygons(104, 72, -62 - exp * 68, 22, 28, 'cushion', '01 · Lambskin Cushion'),
      ...buildRingPolygons(96, 62, -24 - exp * 26, 20, 28, 'chassis', '02 · 6061-T6 CNC Housing'),
      ...buildDiaphragmCone(58, 4 + exp * 8 + pulse * 0.45, 16, 24),
      ...buildRingPolygons(82, 66, 26 + exp * 40, 14, 32, 'copper', '03 · Knurled Copper Ring'),
      ...buildRingPolygons(72, 22, 56 + exp * 82, 12, 26, 'titanium', '04 · Acoustic Grille Cap')
    ];

    // Light direction vector (top-right-front)
    const lx = 0.48;
    const ly = -0.62;
    const lz = 0.62;

    const transformed = layers.map((poly) => {
      const rPts = poly.pts.map((pt) => rotate3D(pt.x, pt.y, pt.z, state3D.pitch, state3D.yaw));
      const pPts = rPts.map((pt) => project3D(pt, cx, cy, fov, 470));

      // Compute face normal for directional lighting
      const a = rPts[0];
      const b = rPts[1];
      const c = rPts[2];
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const uz = b.z - a.z;
      const vx = c.x - a.x;
      const vy = c.y - a.y;
      const vz = c.z - a.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const dot = Math.abs(nx * lx + ny * ly + nz * lz);
      const depth = rPts.reduce((acc, p) => acc + p.z, 0) / rPts.length;
      return { ...poly, pPts, depth, intensity: 0.3 + dot * 0.82 };
    });

    // Painter's algorithm sort (back to front)
    transformed.sort((a, b) => a.depth - b.depth);

    for (const face of transformed) {
      ctx.beginPath();
      face.pPts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();

      if (state3D.wireframe) {
        const [r, g, b] = face.kind === 'copper' || face.kind === 'dome' ? theme.primary : theme.metal;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.06)`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${face.kind === 'copper' ? 0.85 : 0.42})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else {
        ctx.fillStyle = shadeColor(face.kind, face.side, face.intensity, theme);
        ctx.fill();
        ctx.strokeStyle =
          face.kind === 'copper'
            ? `rgba(${theme.primary.join(',')}, 0.42)`
            : 'rgba(255, 255, 255, 0.07)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    }

    // Center acoustic axis spine & animated harmonic wave rings when exploded
    if (exp > 0.15) {
      const axisA = project3D(rotate3D(0, 0, -145, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      const axisB = project3D(rotate3D(0, 0, 155, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = `rgba(${theme.primary.join(',')}, ${(exp * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(axisA.x, axisA.y);
      ctx.lineTo(axisB.x, axisB.y);
      ctx.stroke();
      ctx.restore();
    }

    // Floating 3D Layer Callouts (shown when exploded > 0.35)
    if (exp > 0.35) {
      const callouts = [
        { z: -62 - exp * 68, y: -102, text: '01 · LAMBSKIN SEAL' },
        { z: -24 - exp * 26, y: 102, text: '02 · CNC 6061 CHASSIS' },
        { z: 4 + exp * 8, y: -74, text: '03 · 50MM BERYLLIUM' },
        { z: 26 + exp * 40, y: 88, text: '04 · KNURLED COPPER' },
        { z: 56 + exp * 82, y: -78, text: '05 · TITANIUM GRILLE' }
      ];
      ctx.save();
      ctx.font = '600 10px "JetBrains Mono", monospace';
      for (const c of callouts) {
        const anchor = project3D(rotate3D(18, c.y * 0.72, c.z, state3D.pitch, state3D.yaw), cx, cy, fov, 470);
        const dir = anchor.x >= cx ? 1 : -1;
        const tx = anchor.x + dir * 28;
        const ty = anchor.y;

        ctx.strokeStyle = `rgba(${theme.primary.join(',')}, ${(exp * 0.75).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${theme.primary.join(',')}, 0.95)`;
        ctx.fill();

        ctx.fillStyle = `rgba(245, 245, 247, ${(exp * 0.92).toFixed(2)})`;
        ctx.textAlign = dir > 0 ? 'left' : 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.text, tx + dir * 6, ty);
      }
      ctx.restore();
    }

    // Update live HUD telemetry
    if (controls?.hudEl) {
      const yawDeg = Math.round(((state3D.yaw * 180) / Math.PI) % 360);
      const pitchDeg = Math.round((state3D.pitch * 180) / Math.PI);
      controls.hudEl.textContent = `YAW ${yawDeg}° · PITCH ${pitchDeg}° · ${state3D.wireframe ? 'WIREFRAME' : 'SOLID CNC'}`;
    }

    if (!prefersReducedMotion()) {
      state3D.time += 0.016;
      requestAnimationFrame(drawScene);
    }
  }

  // Expose API to UI controls
  const api = {
    setExploded(val) {
      state3D.targetExploded = val ? 0.95 : 0;
      if (prefersReducedMotion()) {
        state3D.exploded = state3D.targetExploded;
        drawScene();
      }
    },
    toggleExploded() {
      const next = state3D.targetExploded < 0.5;
      api.setExploded(next);
      return next;
    },
    toggleWireframe() {
      state3D.wireframe = !state3D.wireframe;
      if (prefersReducedMotion()) drawScene();
      return state3D.wireframe;
    },
    toggleAutoOrbit() {
      state3D.autoOrbit = !state3D.autoOrbit;
      return state3D.autoOrbit;
    },
    setTheme(themeKey) {
      if (THEMES_3D[themeKey]) {
        state3D.theme = themeKey;
        if (prefersReducedMotion()) drawScene();
      }
    },
    resetView() {
      state3D.targetYaw = -0.58;
      state3D.targetPitch = 0.34;
      state3D.targetZoom = 1;
      state3D.targetExploded = 0.55;
      state3D.autoOrbit = true;
      if (prefersReducedMotion()) drawScene();
    },
    getState: () => state3D
  };

  drawScene();
  return api;
}

// =========================================================
// 3. 3D Perspective Acoustic Wave Ribbon (Sonic Lab)
// =========================================================
export function initSonicWave3D(canvas) {
  if (!canvas) return { setPreset() {} };

  const presetParams = {
    neutral: { amp: 24, freq: 0.045, speed: 0.04, hue: 'rgba(255, 118, 56, ' },
    warm: { amp: 36, freq: 0.028, speed: 0.026, hue: 'rgba(245, 146, 66, ' },
    cinema: { amp: 42, freq: 0.058, speed: 0.052, hue: 'rgba(255, 76, 36, ' }
  };

  let current = { ...presetParams.neutral };
  let target = { ...presetParams.neutral };
  let phase = 0;

  function render() {
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.clearRect(0, 0, w, h);

    current.amp += (target.amp - current.amp) * 0.08;
    current.freq += (target.freq - current.freq) * 0.08;
    current.speed += (target.speed - current.speed) * 0.08;

    const rows = 9;
    const cols = 38;
    const cx = w * 0.5;
    const cy = h * 0.56;
    const fov = 420;

    for (let r = 0; r < rows; r++) {
      const zBase = (r - rows / 2) * 28;
      const depthAlpha = 0.14 + (r / rows) * 0.68;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const xBase = ((c / cols) - 0.5) * 340;
        const envelope = Math.sin((c / cols) * Math.PI);
        const yWave =
          Math.sin(xBase * current.freq + phase + r * 0.45) * current.amp * envelope +
          Math.cos(xBase * current.freq * 0.5 - phase * 0.7) * (current.amp * 0.35) * envelope;
        const rot = rotate3D(xBase, yWave, zBase, 0.52, 0.08);
        const p = project3D(rot, cx, cy, fov, 360);
        if (c === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = `${target.hue}${depthAlpha.toFixed(2)})`;
      ctx.lineWidth = r === rows - 1 ? 1.8 : 1;
      ctx.stroke();
    }

    if (!prefersReducedMotion()) {
      phase += current.speed;
      requestAnimationFrame(render);
    }
  }

  render();

  return {
    setPreset(key) {
      if (presetParams[key]) {
        target = { ...presetParams[key] };
        if (prefersReducedMotion()) {
          current = { ...target };
          render();
        }
      }
    }
  };
}

// =========================================================
// 4. Tactile 3D Perspective Tilt & Copper Specular Sheen
// =========================================================
export function bindTilt3D(selector = '.product-card, .bento-card') {
  if (prefersReducedMotion()) return;
  const cards = document.querySelectorAll(selector);
  cards.forEach((card) => {
    if (card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 11;
      const rotX = (0.5 - py) * 9;
      card.style.setProperty('--rx', `${rotX.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${rotY.toFixed(2)}deg`);
      card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      card.classList.add('is-tilting');
    });

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.classList.remove('is-tilting');
    });
  });
}
