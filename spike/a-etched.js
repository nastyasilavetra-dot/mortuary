// DIRECTION A -- etched SVG.
// One-point perspective, generated from a projection helper rather than
// hand-written path data, so the same code can draw the other five rooms.
// Everything is line-work and cross-hatch: an engraving in a book about a place
// that keeps careful records.

const NS = "http://www.w3.org/2000/svg";
const VP = { x: 400, y: 215 };   // vanishing point
const F = 560;                    // focal length in px
const HALF_W = 3.4;               // room half-width, world units
const FLOOR = 1.7;
const CEIL = -1.9;
const BACK = 16;

// world -> screen. y grows downward; the camera sits at the origin.
const P = (x, y, z) => [VP.x + (x * F) / z, VP.y + (y * F) / z];
const pts = (...p) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function el(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

// A slab: top face, front face, and optionally the lump of a shrouded body.
function slab(x0, x1, z0, z1, { shroud = false, top = 0.85 } = {}) {
  const g = el("g");
  const tl = P(x0, top, z1), tr = P(x1, top, z1);
  const bl = P(x0, top, z0), br = P(x1, top, z0);
  const fl = P(x0, FLOOR, z0), fr = P(x1, FLOOR, z0);

  g.appendChild(el("polygon", { points: pts(tl, tr, br, bl), fill: "#1a1713", stroke: "#7d7566", "stroke-width": 0.7, opacity: 0.95 }));
  g.appendChild(el("polygon", { points: pts(bl, br, fr, fl), fill: "url(#hatch-mid)", stroke: "#7d7566", "stroke-width": 0.7 }));

  if (shroud) {
    // cloth over a shape: a single swelling curve, no anatomy
    const c = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const headL = c(tl, bl, 0.12), footL = c(tl, bl, 0.95);
    const headR = c(tr, br, 0.12), footR = c(tr, br, 0.95);
    const rise = (P(0, top, z1)[1] - P(0, top - 0.42, z1)[1]);
    const d =
      `M${pts(footL)} C ${headL[0]},${headL[1] - rise * 1.1} ${headR[0]},${headR[1] - rise * 1.1} ${pts(footR)}` +
      ` L${pts(footR)} C ${c(headR, headL, 0.3)[0]},${headR[1] - rise * 0.2} ${c(headL, headR, 0.3)[0]},${headL[1] - rise * 0.2} ${pts(footL)} Z`;
    g.appendChild(el("path", { d, fill: "url(#hatch-fine)", stroke: "#9a917f", "stroke-width": 0.8, opacity: 0.9 }));
    // the fold-line along the ridge, which is what makes cloth read as cloth
    g.appendChild(el("path", {
      d: `M${pts(c(footL, footR, 0.5))} Q ${VP.x + (c(headL, headR, 0.5)[0] - VP.x) * 1.0},${c(headL, headR, 0.5)[1] - rise * 0.8} ${pts(c(headL, headR, 0.5))}`,
      fill: "none", stroke: "#0f0d0b", "stroke-width": 0.6, opacity: 0.5,
    }));
  }
  return g;
}

function candle(x, z, side) {
  const g = el("g", { class: "flicker" });
  const [bx, by] = P(x, -0.55, z);
  const s = F / z;
  g.appendChild(el("circle", { cx: bx, cy: by, r: 0.55 * s, fill: "url(#glow)" }));
  g.appendChild(el("rect", { x: bx - 0.035 * s, y: by, width: 0.07 * s, height: 0.3 * s, fill: "#c9c1b2", opacity: 0.75 }));
  g.appendChild(el("ellipse", { cx: bx, cy: by - 0.05 * s, rx: 0.035 * s, ry: 0.075 * s, fill: "#f0d89a" }));
  // bracket
  g.appendChild(el("path", {
    d: `M${bx + side * 0.09 * s},${by + 0.3 * s} L${bx + side * 0.22 * s},${by + 0.34 * s}`,
    stroke: "#7d7566", "stroke-width": 1, fill: "none",
  }));
  return g;
}

export function render(mount) {
  const svg = el("svg", { viewBox: "0 0 800 450", class: "scene-svg" });
  svg.innerHTML = `
    <defs>
      <pattern id="hatch-fine" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="6" height="6" fill="#14120f"/>
        <line x1="0" y1="0" x2="0" y2="6" stroke="#6f6757" stroke-width="1"/>
      </pattern>
      <pattern id="hatch-mid" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="5" height="5" fill="#111"/>
        <line x1="0" y1="0" x2="0" y2="5" stroke="#57503f" stroke-width="1.4"/>
      </pattern>
      <pattern id="hatch-dense" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
        <rect width="4" height="4" fill="#0e0c0a"/>
        <line x1="0" y1="0" x2="0" y2="4" stroke="#3c372c" stroke-width="1.6"/>
      </pattern>
      <radialGradient id="glow">
        <stop offset="0%" stop-color="#d8a94e" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#d8a94e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="doorglow" cx="50%" cy="70%">
        <stop offset="0%" stop-color="#d8a94e" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#d8a94e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="vignette" cx="50%" cy="48%" r="62%">
        <stop offset="55%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.88"/>
      </radialGradient>
    </defs>`;

  const world = el("g", { class: "parallax" });
  svg.appendChild(world);

  // --- back wall, then the doorway cut into it ---
  const bwTL = P(-HALF_W, CEIL, BACK), bwTR = P(HALF_W, CEIL, BACK);
  const bwBR = P(HALF_W, FLOOR, BACK), bwBL = P(-HALF_W, FLOOR, BACK);
  world.appendChild(el("polygon", { points: pts(bwTL, bwTR, bwBR, bwBL), fill: "url(#hatch-dense)" }));

  const dW = 0.62, dTop = -1.15;
  const dl = P(-dW, FLOOR, BACK), dr = P(dW, FLOOR, BACK);
  const dtl = P(-dW, dTop, BACK), dtr = P(dW, dTop, BACK);
  const archTop = P(0, dTop - 0.5, BACK);
  const doorD = `M${pts(dl)} L${pts(dtl)} Q ${pts(archTop)} ${pts(dtr)} L${pts(dr)} Z`;
  world.appendChild(el("path", { d: doorD, fill: "#0a0908" }));
  world.appendChild(el("path", { d: doorD, fill: "url(#doorglow)", class: "flicker-slow" }));
  world.appendChild(el("path", { d: doorD, fill: "none", stroke: "#9a917f", "stroke-width": 1.1 }));

  // --- floor: flagstone grid, all of it aimed at the vanishing point ---
  const floorG = el("g", { opacity: 0.5 });
  for (let x = -HALF_W; x <= HALF_W + 0.01; x += 0.85) {
    const a = P(x, FLOOR, 2.4), b = P(x, FLOOR, BACK);
    floorG.appendChild(el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#5d5647", "stroke-width": 0.8 }));
  }
  for (const z of [3, 3.8, 4.9, 6.3, 8.2, 10.6, 13.2, BACK]) {
    const a = P(-HALF_W, FLOOR, z), b = P(HALF_W, FLOOR, z);
    floorG.appendChild(el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#5d5647", "stroke-width": 0.8 }));
  }
  world.appendChild(floorG);

  // --- side walls: pilasters marching back, plus the ceiling ribs ---
  const wallG = el("g");
  for (const side of [-1, 1]) {
    const a = P(side * HALF_W, CEIL, 2.4), b = P(side * HALF_W, CEIL, BACK);
    const c = P(side * HALF_W, FLOOR, 2.4), d = P(side * HALF_W, FLOOR, BACK);
    wallG.appendChild(el("polygon", { points: pts(a, b, d, c), fill: "url(#hatch-fine)", opacity: 0.55 }));
    for (const z of [3.2, 4.4, 6.2, 8.8, 12.4]) {
      const t = P(side * HALF_W, CEIL, z), bo = P(side * HALF_W, FLOOR, z);
      wallG.appendChild(el("line", { x1: t[0], y1: t[1], x2: bo[0], y2: bo[1], stroke: "#6f6757", "stroke-width": 1 }));
    }
  }
  for (const z of [3.2, 4.4, 6.2, 8.8, 12.4]) {
    const a = P(-HALF_W, CEIL, z), b = P(HALF_W, CEIL, z);
    wallG.appendChild(el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#4a4437", "stroke-width": 1.2 }));
  }
  world.appendChild(wallG);

  // --- the rows of the occupied dead, far to near ---
  const rows = [
    { z: 12.4, shroud: true }, { z: 9.6, shroud: true }, { z: 7.4, shroud: false },
    { z: 5.6, shroud: true }, { z: 4.3, shroud: true },
  ];
  for (const r of rows) {
    const depth = 1.15;
    world.appendChild(slab(-3.05, -1.45, r.z, r.z + depth, { shroud: r.shroud }));
    world.appendChild(slab(1.45, 3.05, r.z, r.z + depth, { shroud: r.z !== 7.4 }));
  }

  world.appendChild(candle(-HALF_W + 0.05, 5.4, 1));
  world.appendChild(candle(HALF_W - 0.05, 7.8, -1));
  world.appendChild(candle(-HALF_W + 0.05, 11.2, 1));

  // --- your slab: nearest, empty, and counting ---
  const mine = slab(-1.15, 0.75, 2.55, 4.05, { shroud: false });
  mine.setAttribute("class", "mine");
  world.appendChild(mine);
  const tally = el("g", { class: "tally" });
  const [tx, ty] = P(-1.05, 1.2, 2.55);
  const s = F / 2.55;
  for (let i = 0; i < 4; i++) {
    tally.appendChild(el("line", {
      x1: tx + i * 0.11 * s, y1: ty, x2: tx + i * 0.11 * s + 0.015 * s, y2: ty + 0.14 * s,
      stroke: "#9a917f", "stroke-width": 1.6, opacity: 0.8,
    }));
  }
  world.appendChild(tally);

  svg.appendChild(el("rect", { x: 0, y: 0, width: 800, height: 450, fill: "url(#vignette)", "pointer-events": "none" }));
  mount.appendChild(svg);

  // parallax: the near things move more than the far ones, which is the whole trick
  const onMove = (e) => {
    const r = mount.getBoundingClientRect();
    const dx = (e.clientX - r.left) / r.width - 0.5;
    const dy = (e.clientY - r.top) / r.height - 0.5;
    world.setAttribute("transform", `translate(${-dx * 26} ${-dy * 14})`);
  };
  mount.addEventListener("mousemove", onMove);
  return { destroy: () => mount.removeEventListener("mousemove", onMove) };
}
