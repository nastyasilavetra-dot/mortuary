// DIRECTION B -- dithered depth. No assets at all: the picture is computed.
//
// The room is written as signed distance functions, raymarched ONCE into a
// G-buffer (position, normal, occlusion, material), and from then on only the
// lighting is recomputed each frame. That is what makes the candle real -- the
// flicker re-shades actual geometry instead of fading a picture in and out.
// The result is quantised through a 4x4 ordered dither into four tones.

const W = 224, H = 126;          // internal resolution; upscaled hard-edged
const MAXSTEP = 72, MAXDIST = 30, EPS = 0.004;

// ---------- distance functions ----------
const box = (px, py, pz, bx, by, bz) => {
  const qx = Math.abs(px) - bx, qy = Math.abs(py) - by, qz = Math.abs(pz) - bz;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return Math.hypot(ox, oy, oz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
};
const ellip = (px, py, pz, rx, ry, rz) => {
  const k = Math.hypot(px / rx, py / ry, pz / rz);
  return (k - 1) * Math.min(rx, Math.min(ry, rz));
};

// slab rows: [x-centre, z-centre, shrouded]
const SLABS = [];
for (const z of [4.3, 5.9, 7.8, 10.1, 13.0]) {
  SLABS.push([-2.25, z, true], [2.25, z, z !== 7.8]);
}
SLABS.push([-0.15, 2.9, false]);   // yours, nearest, empty

// material ids: 1 stone, 2 slab, 3 cloth
let matHit = 1;
function scene(px, py, pz) {
  let d = box(px, py + 0.5, pz - 7.5, 4.2, 0.5, 9.2); let m = 1;      // floor
  let t = box(px, py - 4.0, pz - 7.5, 4.2, 0.5, 9.2); if (t < d) { d = t; }  // ceiling
  t = box(px + 3.9, py - 1.7, pz - 7.5, 0.5, 2.4, 9.2); if (t < d) d = t;    // left wall
  t = box(px - 3.9, py - 1.7, pz - 7.5, 0.5, 2.4, 9.2); if (t < d) d = t;    // right wall
  // back wall with the doorway cut out of it
  const bw = box(px, py - 1.7, pz - 16.4, 4.2, 2.4, 0.45);
  const door = box(px, py - 1.0, pz - 16.4, 0.72, 1.25, 1.2);
  t = Math.max(bw, -door); if (t < d) d = t;

  for (let i = 0; i < SLABS.length; i++) {
    const s = SLABS[i];
    t = box(px - s[0], py - 0.42, pz - s[1], 0.82, 0.42, 0.62);
    if (t < d) { d = t; m = 2; }
    if (s[2]) {
      t = ellip(px - s[0], py - 0.98, pz - s[1], 0.66, 0.26, 0.54);
      if (t < d) { d = t; m = 3; }
    }
  }
  matHit = m;
  return d;
}

// ---------- one-time G-buffer ----------
function bake() {
  const pos = new Float32Array(W * H * 3);
  const nrm = new Float32Array(W * H * 3);
  const occ = new Float32Array(W * H);
  const mat = new Uint8Array(W * H);
  const cam = [0, 1.62, 0.4];
  const aspect = W / H;

  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const u = ((i + 0.5) / W - 0.5) * 2 * aspect;
      const v = -((j + 0.5) / H - 0.5) * 2;
      let dx = u * 0.62, dy = v * 0.62, dz = 1;
      const inv = 1 / Math.hypot(dx, dy, dz); dx *= inv; dy *= inv; dz *= inv;

      let t = 0.05, hit = 0, m = 0;
      for (let s = 0; s < MAXSTEP; s++) {
        const px = cam[0] + dx * t, py = cam[1] + dy * t, pz = cam[2] + dz * t;
        const d = scene(px, py, pz);
        if (d < EPS) { hit = 1; m = matHit; break; }
        t += d * 0.92;
        if (t > MAXDIST) break;
      }
      const k = j * W + i;
      if (!hit) { mat[k] = 0; continue; }

      const px = cam[0] + dx * t, py = cam[1] + dy * t, pz = cam[2] + dz * t;
      const e = 0.008;
      const d0 = scene(px, py, pz);
      const nx = scene(px + e, py, pz) - d0;
      const ny = scene(px, py + e, pz) - d0;
      const nz = scene(px, py, pz + e) - d0;
      const nl = 1 / (Math.hypot(nx, ny, nz) || 1);

      // cheap ambient occlusion: how fast does the field grow away from here
      let ao = 0, sc = 1;
      for (let a = 1; a <= 5; a++) {
        const h = 0.035 * a;
        const dd = scene(px + nx * nl * h, py + ny * nl * h, pz + nz * nl * h);
        ao += (h - dd) * sc; sc *= 0.72;
      }

      pos[k * 3] = px; pos[k * 3 + 1] = py; pos[k * 3 + 2] = pz;
      nrm[k * 3] = nx * nl; nrm[k * 3 + 1] = ny * nl; nrm[k * 3 + 2] = nz * nl;
      occ[k] = Math.max(0, Math.min(1, 1 - ao * 2.2));
      mat[k] = m;
    }
  }
  return { pos, nrm, occ, mat };
}

// ---------- palette + ordered dither ----------
// Two five-step ramps and nothing in between. A pixel picks the ramp by which
// light is winning there, then a tone within it -- so the whole image is ten
// colours exactly. Blending them per-pixel instead (the obvious way) produces
// a hundred near-identical greys and throws away the reason to dither at all.
const PAL_WARM = [[10, 9, 8], [38, 34, 27], [98, 88, 68], [178, 160, 120], [236, 210, 150]];
const PAL_COOL = [[9, 10, 12], [30, 34, 40], [74, 84, 98], [138, 152, 172], [196, 212, 236]];
const BAYER = [
  [0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5],
].map((r) => r.map((v) => (v + 0.5) / 16 - 0.5));

// Steep falloff on purpose. A candle lights its own few feet and abandons
// everything else, which is the whole atmosphere of the room.
const FALLOFF = 0.2;
const LIGHTS = [
  { p: [-3.3, 2.35, 5.4], c: [1.0, 0.78, 0.42], i: 3.6, f: 1.0 },
  { p: [3.3, 2.35, 8.2], c: [1.0, 0.78, 0.42], i: 3.2, f: 1.7 },
  { p: [-3.3, 2.35, 12.4], c: [1.0, 0.78, 0.42], i: 2.6, f: 0.6 },
  { p: [0, 1.1, 16.9], c: [0.72, 0.78, 0.9], i: 2.6, f: 0.0 },  // the hall beyond
];

export function render(mount) {
  const wrap = document.createElement("div");
  wrap.className = "scene-canvas-wrap";
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  cv.className = "scene-canvas";
  const note = document.createElement("div");
  note.className = "baking";
  note.textContent = "raymarching…";
  wrap.append(note, cv);
  mount.appendChild(wrap);

  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(W, H);
  let G = null, raf = 0;

  // bake off the paint tick so the "raymarching…" note actually shows
  setTimeout(() => {
    const t0 = performance.now();
    G = bake();
    note.textContent = `baked in ${Math.round(performance.now() - t0)}ms · lighting is live`;
    setTimeout(() => note.classList.add("fade"), 1800);
    loop();
  }, 30);

  function loop() {
    const now = performance.now() / 1000;
    const { pos, nrm, occ, mat } = G;
    const data = img.data;

    // each candle gets its own wobble; the doorway is steady
    const amp = LIGHTS.map((l, i) =>
      l.f === 0 ? 1 : 0.72 + 0.28 * (Math.sin(now * (2.1 + i) + l.f * 3) * 0.5 + 0.5 + 0.35 * Math.sin(now * 11.3 + i))
    );

    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const k = j * W + i;
        let r = 0, g = 0, b = 0;
        if (mat[k]) {
          const px = pos[k * 3], py = pos[k * 3 + 1], pz = pos[k * 3 + 2];
          const nx = nrm[k * 3], ny = nrm[k * 3 + 1], nz = nrm[k * 3 + 2];
          const albedo = mat[k] === 3 ? 0.82 : mat[k] === 2 ? 0.55 : 0.42;
          for (let li = 0; li < LIGHTS.length; li++) {
            const L = LIGHTS[li];
            const lx = L.p[0] - px, ly = L.p[1] - py, lz = L.p[2] - pz;
            const dist = Math.hypot(lx, ly, lz);
            let nd = (nx * lx + ny * ly + nz * lz) / dist;
            if (nd <= 0) continue;
            const at = (L.i * amp[li]) / (1 + dist * dist * FALLOFF);
            nd *= at;
            r += nd * L.c[0]; g += nd * L.c[1]; b += nd * L.c[2];
          }
          const ao = occ[k];
          r = r * albedo * ao + 0.035; g = g * albedo * ao + 0.036; b = b * albedo * ao + 0.042;
        }
        // filmic-ish squash, then dither into one of the two ramps.
        // exposure kept low: a mortuary lit by three candles is mostly dark,
        // and the dither needs somewhere dark to put its texture.
        const lum = Math.max(r, Math.max(g, b));
        const tone = (lum / (1 + lum)) * 1.38;
        const dth = BAYER[j & 3][i & 3] * 0.34;
        let idx = Math.round(tone * 4 + dth * 4);
        idx = idx < 0 ? 0 : idx > 4 ? 4 : idx;
        const c = (b > r * 1.02 ? PAL_COOL : PAL_WARM)[idx];
        const o = k * 4;
        data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    raf = requestAnimationFrame(loop);
  }

  return { destroy: () => cancelAnimationFrame(raf) };
}
