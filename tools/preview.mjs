// Software preview of a room, so the geometry can be inspected without a
// browser. Projects every primitive from the room's own camera and prints a
// depth-sorted character map, then ranks objects by how much BRIGHT screen area
// they take -- which is what "there are random cubes in this room" means in
// numbers.
//
//   node tools/preview.mjs corridor
//
// Written after six consecutive bugs where the geometry was individually
// correct but wrong relative to something else: a gate in front of a wall, a
// jaw under a skull, niches standing proud of the stone, and a cloud of steam
// made of pale cubes. Every one of them was visible here in one second.
const ROOM = process.argv[2] || "corridor";

const LETTER = {
  stone: ".", slab: "b", cloth: "C", iron: "i", wood: "w", bronze: "z",
  brass: "r", rust: "u", pale: "P", dark: " ", glow: "G", glowCold: "g", clothDim: "B",
  glowSoft: "s", glowSoftCold: "c",
};
// how bright each material tends to read on screen
const BRIGHT = { clothDim: 1, cloth: 3, pale: 3, slab: 2, stone: 1, brass: 2, bronze: 2, glow: 4, glowCold: 4, glowSoft: 3, glowSoftCold: 3 };

const objs = [];
let cam = null, look = null;
const add = (kind, mat, pos, half) => objs.push({ kind, mat: mat || "stone", pos, half });

const K = {
  mat: new Proxy({}, { get: (t, k) => ({ name: String(k) }) }),
  box: (w, h, d, x, y, z, m) => { add("box", m?.name, [x, y, z], [w / 2, h / 2, d / 2]); return { rotation: {} }; },
  blob: (rx, ry, rz, x, y, z, m) => { add("blob", m?.name, [x, y, z], [rx, ry, rz]); return { rotation: {} }; },
  cyl: (r, h, x, y, z, m) => { add("cyl", m?.name, [x, y, z], [r, h / 2, r]); return { rotation: {} }; },
  many: (s, m, ts) => ts.forEach((t) => add("inst", m?.name, [t[0], t[1], t[2]], [s[0] / 2, s[1] / 2, s[2] / 2])),
  candle: (x, y, z) => add("light", "glow", [x, y, z], [0.06, 0.06, 0.06]),
  cold: (x, y, z) => add("light", "glowCold", [x, y, z], [0.06, 0.06, 0.06]),
  camera: (px, py, pz, lx, ly, lz) => { cam = [px, py, pz]; look = [lx, ly, lz]; },
  fog: () => {}, ambient: () => {}, drift: () => {},
};

const { buildRoom } = await import("../js/render/rooms.js");
buildRoom(ROOM, K, { life: 3, turnsLeft: 12, gateUnlocked: true });

// --- camera basis ---
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fwd = norm(sub(look, cam));
const right = norm(cross(fwd, [0, 1, 0]));
const up = cross(right, fwd);

const W = 104, H = 40, FOV = (58 * Math.PI) / 180, ASPECT = 16 / 9;
const grid = Array.from({ length: H }, () => new Array(W).fill(null));
const tanF = Math.tan(FOV / 2);

for (const o of objs) {
  const xs = [], ys = [], zs = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const p = sub([o.pos[0] + sx * o.half[0], o.pos[1] + sy * o.half[1], o.pos[2] + sz * o.half[2]], cam);
    const d = dot(p, fwd);
    if (d < 0.15) { zs.push(null); continue; }
    xs.push(dot(p, right) / (d * tanF * ASPECT));
    ys.push(dot(p, up) / (d * tanF));
    zs.push(d);
  }
  const depths = zs.filter((z) => z !== null);
  if (!xs.length || !depths.length) continue;
  const x0 = Math.max(0, Math.floor(((Math.min(...xs) + 1) / 2) * W));
  const x1 = Math.min(W - 1, Math.ceil(((Math.max(...xs) + 1) / 2) * W));
  const y0 = Math.max(0, Math.floor(((1 - Math.max(...ys)) / 2) * H));
  const y1 = Math.min(H - 1, Math.ceil(((1 - Math.min(...ys)) / 2) * H));
  const depth = Math.min(...depths);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const cell = grid[j][i];
    if (!cell || depth < cell.depth) grid[j][i] = { depth, o };
  }
}

console.log(`=== ${ROOM} from camera [${cam}] looking at [${look}] ===`);
console.log("+" + "-".repeat(W) + "+");
for (const row of grid) {
  console.log("|" + row.map((c) => (c ? LETTER[c.o.mat] ?? "?" : " ")).join("") + "|");
}
console.log("+" + "-".repeat(W) + "+");

// which BRIGHT things occupy the most screen area? those are what reads as blocks
const area = new Map();
for (const row of grid) for (const c of row) {
  if (!c) continue;
  const b = BRIGHT[c.o.mat] || 0;
  if (b < 2) continue;
  const key = `${c.o.mat} ${c.o.kind} at [${c.o.pos.map((v) => v.toFixed(2))}] size ${c.o.half.map((v) => (v * 2).toFixed(2))}`;
  area.set(key, (area.get(key) || 0) + 1);
}
console.log("\nbrightest things by screen area (these are what read as blocks):");
[...area.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  .forEach(([k, v]) => console.log(`  ${String(v).padStart(4)} cells  ${k}`));
