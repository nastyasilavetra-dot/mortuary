// The vocabulary of the building. Rooms compose these rather than inventing
// their own furniture, because what makes a place feel like a place is the same
// grammar recurring in it -- the same pipes, the same lamps, the same glyphs,
// used differently.
//
// The register: grimy industrial with something wrong in it. Brass and rust and
// riveted pipework, but the lamps burn without fuel, the glyph-bands are lit
// from inside the stone, and a few things hang in the air with nothing holding
// them up. Nobody in the building finds any of this remarkable.

// A run of pipe between two axis-aligned points, with collars at the joints.
export function pipe(K, a, b, r = 0.09, m = null) {
  const mat = m || K.mat.iron;
  const [ax, ay, az] = a, [bx, by, bz] = b;
  const mid = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2];
  const len = Math.hypot(bx - ax, by - ay, bz - az);
  if (Math.abs(bx - ax) > 0.001) K.box(len, r * 2, r * 2, ...mid, mat);
  else if (Math.abs(by - ay) > 0.001) K.box(r * 2, len, r * 2, ...mid, mat);
  else K.box(r * 2, r * 2, len, ...mid, mat);
  // Collars: a pipe reads as a pipe because of where it is bolted. They must be
  // FLANGES -- thin along the pipe, wide across it. Cubes three times the width
  // of the tube read as beads threaded on a string, which is what they were.
  const collars = [];
  const n = Math.max(2, Math.floor(len / 1.6));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    collars.push([ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t]);
  }
  const thin = r * 0.5, wide = r * 2.3;
  const s = Math.abs(bx - ax) > 0.001 ? [thin, wide, wide]
    : Math.abs(by - ay) > 0.001 ? [wide, thin, wide]
    : [wide, wide, thin];
  K.many(s, K.mat.brass, collars);
}

// The wheel that shuts something off. Nobody remembers what.
export function valve(K, x, y, z, r = 0.3) {
  K.cyl(r, 0.05, x, y, z, K.mat.brass).rotation.x = Math.PI / 2;
  K.box(r * 2, 0.06, 0.06, x, y, z, K.mat.brass);
  K.box(0.06, r * 2, 0.06, x, y, z, K.mat.brass);
  K.cyl(0.07, 0.22, x, y, z, K.mat.iron).rotation.x = Math.PI / 2;
}

// A lamp in a cage: bracket, bars, and a burning thing inside that needs no
// fuel and is never refilled.
export function cageLamp(K, x, y, z, { warm = true, power = 15, range = 15, arm = 0 } = {}) {
  const gm = warm ? K.mat.glow : K.mat.glowCold;
  if (arm) K.box(Math.abs(arm), 0.07, 0.07, x - arm / 2, y + 0.32, z, K.mat.iron);
  K.box(0.1, 0.34, 0.1, x, y + 0.2, z, K.mat.iron);
  K.cyl(0.15, 0.3, x, y, z, gm);
  // the cage: four uprights and two hoops
  K.many([0.035, 0.42, 0.035], K.mat.iron, [
    [x - 0.17, y, z], [x + 0.17, y, z], [x, y, z - 0.17], [x, y, z + 0.17],
  ]);
  K.box(0.4, 0.04, 0.4, x, y + 0.2, z, K.mat.iron);
  K.box(0.4, 0.04, 0.4, x, y - 0.2, z, K.mat.iron);
  if (warm) K.candle(x, y, z, power, range);
  else K.cold(x, y, z, power, range);
}

// A band of small marks set into stone and lit from inside it. The building is
// labelled everywhere, in a hand nobody living uses.
// `at` must be the mark plane, sitting a hair PROUD of the surface it belongs
// to; `normal` is the direction that surface faces (into the room). Get either
// wrong and the band either buries itself in the stone or hangs in mid-air as a
// row of glowing chips -- which is precisely what it did.
export function glyphBand(K, { axis = "z", at = [0, 1.2, 0], length = 6, cold = false, step = 0.34, normal = 1 }) {
  const [x, y, z] = at;
  const n = Math.floor(length / step);

  // A glyph made of ONE box can only ever look like a rectangle. Each mark is
  // built from two or three strokes instead -- an upright, a bar, a dot -- in a
  // combination chosen deterministically per position, so the band reads as
  // characters rather than as a dashed line. Strokes are grouped by shape so
  // the whole band is still three draw calls.
  const PATTERNS = [
    [["v", 0, 0], ["h", 0.055, 0.02]],
    [["v", -0.02, -0.03], ["v", 0.01, 0.03], ["h", 0.06, 0]],
    [["h", 0.05, 0], ["h", -0.05, 0.01], ["d", 0, -0.03]],
    [["v", -0.01, 0], ["d", 0.07, 0.01]],
    [["h", 0.055, 0], ["h", -0.045, 0], ["v", 0, 0.035]],
    [["d", 0.05, 0], ["v", -0.02, 0]],
    [["v", 0, -0.025], ["h", -0.05, 0.02], ["d", 0.06, 0.02]],
  ];

  const up = [], bar = [], dot = [];
  for (let i = 0; i < n; i++) {
    // irregular on purpose: evenly spaced marks read as decoration, uneven
    // ones read as writing
    if (i % 7 === 3 || i % 11 === 5) continue;
    const d = i * step - length / 2;
    const p = PATTERNS[(i * 2654435761) % PATTERNS.length];
    for (const [kind, dv, du] of p) {
      const px = axis === "z" ? x : x + d + du;
      const pz = axis === "z" ? z + d + du : z;
      const pt = [px, y + dv, pz];
      (kind === "v" ? up : kind === "h" ? bar : dot).push(pt);
    }
  }

  const mat = cold ? K.mat.glowSoftCold : K.mat.glowSoft;
  const flat = axis === "z";
  if (up.length) K.many(flat ? [0.03, 0.105, 0.022] : [0.022, 0.105, 0.03], mat, up);
  if (bar.length) K.many(flat ? [0.03, 0.022, 0.085] : [0.085, 0.022, 0.03], mat, bar);
  if (dot.length) K.many(flat ? [0.03, 0.032, 0.032] : [0.032, 0.032, 0.03], mat, dot);

  // No backing plate. It sat 0.03 behind the marks, which on a wall facing -x
  // put its front face exactly ON the wall plane -- two coplanar surfaces, so
  // it z-fought and flickered. Worse, it was a continuous 0.3 x 12 slab, which
  // in the corridor bridged the course of stone between two rows of niches and
  // welded them into one opening. The marks stand proud of the wall on their
  // own; they do not need something to be cut into.
  void normal;
}

// Motes of light hanging in the air, drifting nowhere. The cheapest possible
// signal that the physics here is not yours.
export function motes(K, { at = [0, 2, 6], spread = [3, 1.5, 4], count = 26, cold = false }) {
  const pts = [];
  // halved and shrunk: at this resolution a mote is 1-2 pixels, and any more of
  // them than this stops reading as dust in the air and starts reading as a
  // scatter of little squares laid over the picture
  const n = Math.max(3, Math.round(count * 0.38));
  for (let i = 0; i < n; i++) {
    pts.push([
      at[0] + (Math.random() - 0.5) * spread[0] * 2,
      at[1] + (Math.random() - 0.5) * spread[1] * 2,
      at[2] + (Math.random() - 0.5) * spread[2] * 2,
    ]);
  }
  K.many([0.022, 0.022, 0.022], cold ? K.mat.glowSoftCold : K.mat.glowSoft, pts);
}

// A grille breathing something out. The steam is static geometry -- at this
// resolution, through this dither, stillness reads as slowness, not as frozen.
// `axis` is the direction the grille's WIDTH runs. Getting this wrong turns a
// vent through a side wall into a slab standing edge-on in the middle of the
// room: w was always the X dimension, so on a wall facing +/-x the whole grille
// jutted 0.3 into the floor space. `normal` points into the room.
export function vent(K, x, y, z, { w = 0.8, h = 0.5, axis = "x", normal = 1 } = {}) {
  // x,y,z is the WALL FACE; the grille is set back into the wall from there, so
  // only its opening shows rather than a box standing on the surface
  const flat = axis === "z";        // mounted on a wall that faces along x
  if (flat) K.box(0.12, h, w, x - 0.06 * normal, y, z, K.mat.dark);
  else K.box(w, h, 0.12, x, y, z - 0.06 * normal, K.mat.dark);

  const bars = [];
  for (let i = 0; i < 5; i++) {
    const by = y - h / 2 + 0.08 + i * (h / 5.5);
    bars.push(flat ? [x + 0.03 * normal, by, z] : [x, by, z + 0.03 * normal]);
  }
  K.many(flat ? [0.05, 0.045, w * 0.92] : [w * 0.92, 0.045, 0.05], K.mat.iron, bars);
  // No steam. It was twenty-two pale cubes hanging in the air, and at this
  // resolution a cube of pale material is a cube of pale material however you
  // arrange it -- these were the blocks in the corridor. What a vent needs to
  // read as a vent is the grille and a stain, not a cloud made of boxes.
  // the stain it has breathed onto the wall above itself, lying ON the surface
  if (flat) K.box(0.012, h * 2.0, w * 1.3, x + 0.012 * normal, y + h * 0.9, z, K.mat.dark);
  else K.box(w * 1.3, h * 2.0, 0.012, x, y + h * 0.9, z + 0.012 * normal, K.mat.dark);
}

// A bundle of cabling sagging between two brackets.
export function cables(K, a, b, { n = 3, sag = 0.35 } = {}) {
  const seg = 5;
  const boxes = [];
  for (let c = 0; c < n; c++) {
    for (let i = 0; i < seg; i++) {
      const t = (i + 0.5) / seg;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag;
      boxes.push([x + (c - 1) * 0.07, y, z + (c - 1) * 0.05]);
    }
  }
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]) / seg;
  K.many([Math.abs(b[0] - a[0]) > 0.01 ? len : 0.05, 0.05, Math.abs(b[2] - a[2]) > 0.01 ? len : 0.05],
    K.mat.dark, boxes);
}

// A machine: a riveted drum, a flywheel, pistons, and hoses going where hoses
// should not go. What it does is never stated.
export function machine(K, x, y, z, { scale = 1, warm = true } = {}) {
  const s = scale;
  K.cyl(0.62 * s, 1.5 * s, x, y + 0.75 * s, z, K.mat.rust);
  K.cyl(0.68 * s, 0.12 * s, x, y + 1.5 * s, z, K.mat.brass);
  K.cyl(0.68 * s, 0.12 * s, x, y + 0.16 * s, z, K.mat.brass);
  // flywheel, on its side, mid-turn forever
  K.cyl(0.5 * s, 0.09 * s, x + 0.8 * s, y + 1.0 * s, z, K.mat.iron).rotation.z = Math.PI / 2;
  K.many([0.06 * s, 0.06 * s, 0.9 * s], K.mat.brass, [
    [x + 0.8 * s, y + 1.0 * s, z, 0], [x + 0.8 * s, y + 1.0 * s, z, 1.05], [x + 0.8 * s, y + 1.0 * s, z, 2.1],
  ]);
  // pistons
  K.many([0.13 * s, 0.72 * s, 0.13 * s], K.mat.brass, [
    [x - 0.34 * s, y + 1.9 * s, z], [x, y + 2.05 * s, z], [x + 0.34 * s, y + 1.8 * s, z],
  ]);
  K.box(1.0 * s, 0.12 * s, 0.4 * s, x, y + 2.35 * s, z, K.mat.iron);
  valve(K, x - 0.5 * s, y + 1.15 * s, z - 0.6 * s, 0.22 * s);
  // a small lit gauge, because someone still reads it
  K.box(0.16 * s, 0.16 * s, 0.06 * s, x + 0.2 * s, y + 1.25 * s, z - 0.62 * s,
    warm ? K.mat.glow : K.mat.glowCold);
}

// A pillar that is not quite vertical, and a floor that has given up under it.
export function leaningPillar(K, x, z, h = 4, tilt = 0.05) {
  K.box(0.5, h, 0.5, x, h / 2, z, K.mat.stone).rotation.z = tilt;
  K.box(0.8, 0.12, 0.8, x, 0.06, z, K.mat.stone);
  K.box(0.7, 0.1, 0.7, x + tilt * h, h - 0.05, z, K.mat.stone);
}

// Something heavy, hanging in the air with nothing holding it up, turned
// slightly the wrong way. One per room at most: it stops being strange if the
// building is full of them.
export function suspended(K, x, y, z, { r = 0.35, cold = false } = {}) {
  K.blob(r, r * 0.8, r, x, y, z, K.mat.brass, 0.6);
  K.many([r * 2.4, 0.035, 0.035], K.mat.brass, [[x, y + r * 0.9, z, 0.5], [x, y - r * 0.9, z, -0.3]]);
  K.box(0.07, 0.07, 0.07, x, y, z, cold ? K.mat.glowCold : K.mat.glow);
  motes(K, { at: [x, y + 0.4, z], spread: [0.5, 0.5, 0.5], count: 7, cold });
}
