// The seven rooms, built from primitives. Each builder receives the kit and the
// small amount of state the renderer is allowed to know (life number, turns
// left, whether the gate is open) and adds meshes and lights to the room group.
//
// House rule: no depicted figures. The shrouds are cloth over shapes and the
// worker in the embalming room is a silhouette at a table -- his eyes tracking
// you is the text's job, and text does it better than geometry could.

const CEIL = "#6b6250";

// floor, ceiling, two side walls and a back wall: the shell every room needs
function shell(K, { w, d, h = 4, z0 = -2, doorAt = null, doorW = 1.6, doorH = 2.4 }) {
  const zc = z0 + d / 2;
  K.box(w + 0.8, 0.4, d, 0, -0.2, zc);            // floor
  K.box(w + 0.8, 0.4, d, 0, h, zc);               // ceiling
  K.box(0.4, h + 0.4, d, -w / 2, h / 2, zc);      // walls
  K.box(0.4, h + 0.4, d, w / 2, h / 2, zc);
  const zb = z0 + d;
  if (doorAt === null) {
    K.box(w + 0.8, h + 0.4, 0.4, 0, h / 2, zb);
  } else {
    // back wall built around the opening rather than cut out of it
    const side = (w - doorW) / 2;
    K.box(side, h + 0.4, 0.4, -(doorW / 2 + side / 2), h / 2, zb);
    K.box(side, h + 0.4, 0.4, doorW / 2 + side / 2, h / 2, zb);
    K.box(doorW, h - doorH, 0.4, 0, doorH + (h - doorH) / 2, zb);
    K.box(doorW + 0.6, h, 0.4, 0, h / 2, zb + 2.4);   // the space beyond, to catch light
  }
  return zb;
}

// ribs give the perspective something to count, which is most of the depth cue
function ribs(K, { w, d, h = 4, z0 = -2, every = 3.2 }) {
  for (let z = z0 + every; z < z0 + d - 0.5; z += every) {
    K.box(0.3, h, 0.3, -w / 2 + 0.3, h / 2, z);
    K.box(0.3, h, 0.3, w / 2 - 0.3, h / 2, z);
    K.box(w - 0.4, 0.3, 0.3, 0, h - 0.15, z);
  }
}

function slabWithBody(K, x, z, shrouded) {
  K.box(1.65, 0.85, 1.25, x, 0.42, z, K.mat.slab);
  if (shrouded) K.blob(0.68, 0.27, 0.56, x, 0.9, z, K.mat.cloth, Math.random() * 0.3);
}

const BUILDERS = {
  // ---------------------------------------------------------------- prep
  prep(K, s) {
    K.fog(0.085); K.ambient(1.1);
    shell(K, { w: 8.4, d: 18, doorAt: 0, doorW: 1.8, doorH: 2.6 });
    ribs(K, { w: 8.4, d: 18 });
    for (const z of [4.3, 5.9, 7.8, 10.1, 13.0]) {
      slabWithBody(K, -2.25, z, true);
      slabWithBody(K, 2.25, z, z !== 7.8);
    }
    K.box(1.9, 0.85, 1.5, -0.15, 0.42, 2.9, K.mat.slab);   // yours, empty, nearest
    K.candle(-3.4, 2.5, 5.4, 15);
    K.candle(3.4, 2.5, 8.2, 13);
    K.candle(-3.4, 2.5, 12.6, 9);
    K.cold(0, 1.4, 17.4, 11);
    K.camera(0, 1.62, 0.6, 0, 1.45, 12);
  },

  // ---------------------------------------------------------------- hall
  hall(K, s) {
    K.fog(0.07); K.ambient(1.0);
    shell(K, { w: 7, d: 22, h: 4.6, z0: -3, doorAt: 0, doorW: 1.7, doorH: 2.7 });
    ribs(K, { w: 7, d: 22, h: 4.6, z0: -3, every: 3.6 });

    // hundreds of plaques, every name worn to a smear. One draw call each side.
    const left = [], right = [];
    for (let z = 0; z < 17; z += 0.62) {
      for (const y of [1.35, 2.0, 2.65, 3.3]) {
        left.push([-3.34, y, z]);
        right.push([3.34, y, z]);
      }
    }
    K.many([0.06, 0.42, 0.42], K.mat.bronze, left);
    K.many([0.06, 0.42, 0.42], K.mat.bronze, right);

    // the side doorways: east to the records office, west to the corridor
    K.box(0.5, 2.5, 1.9, -3.5, 1.25, 8.5, K.mat.dark);
    K.box(0.5, 2.5, 1.9, 3.5, 1.25, 8.5, K.mat.dark);

    // candles that burn without smoke and give no heat
    K.candle(-3.1, 2.9, 2.5, 12);
    K.candle(3.1, 2.9, 6.0, 12);
    K.candle(-3.1, 2.9, 10.0, 11);
    K.candle(3.1, 2.9, 14.0, 9);
    K.cold(0, 1.4, 20.4, 9);
    K.camera(0, 1.62, -1.6, 0, 1.7, 12);
  },

  // -------------------------------------------------------------- office
  office(K, s) {
    K.fog(0.1); K.ambient(1.2);
    shell(K, { w: 4.6, d: 5.4, h: 3.2, z0: -1 });
    // the only door is west, behind and to the left
    K.box(0.5, 2.4, 1.7, -2.3, 1.2, 0.2, K.mat.dark);

    K.box(2.4, 0.16, 1.1, 0.1, 1.12, 3.0, K.mat.wood);     // desk top, standing height
    K.box(2.2, 1.04, 0.9, 0.1, 0.52, 3.0, K.mat.wood);     // desk body
    K.box(1.0, 0.34, 0.06, 0.1, 0.78, 2.53, K.mat.dark);   // the drawer front
    K.box(0.09, 0.09, 0.06, 0.1, 0.78, 2.49, K.mat.bronze); // its handle

    // a ledger the size of a tombstone, open
    K.box(1.5, 0.1, 0.95, 0.1, 1.25, 3.0, K.mat.pale);
    K.box(0.07, 0.13, 0.95, 0.1, 1.31, 3.0, K.mat.wood);   // the spine ridge

    K.box(0.7, 1.9, 0.3, 1.9, 0.95, 4.3, K.mat.wood);      // a shelf of older records
    K.candle(1.2, 1.55, 2.4, 7);
    K.camera(-0.4, 1.6, 0.5, 0.2, 1.2, 3.2);
  },

  // ------------------------------------------------------------ corridor
  corridor(K, s) {
    K.fog(0.1); K.ambient(0.9);
    shell(K, { w: 3.6, d: 17, doorAt: 0, doorW: 1.5, doorH: 2.4 });

    // wall-niches, each holding a body filed like a document
    const niches = [];
    for (let z = 2; z < 14; z += 1.5) {
      for (const y of [0.85, 1.95, 3.05]) {
        niches.push([-1.62, y, z]);
        niches.push([1.62, y, z]);
      }
    }
    K.many([0.5, 0.82, 1.15], K.mat.dark, niches);
    for (let z = 2; z < 14; z += 1.5) {
      K.blob(0.22, 0.26, 0.5, -1.55, 0.85, z, K.mat.cloth);
      K.blob(0.22, 0.26, 0.5, 1.55, 1.95, z, K.mat.cloth);
      if (z % 3 < 1.5) K.blob(0.22, 0.26, 0.5, -1.55, 3.05, z, K.mat.cloth);
    }

    // the stairwell mouth: a cold draft and the smell of rain
    K.box(0.5, 2.4, 1.8, 1.85, 1.2, 9.0, K.mat.dark);
    K.cold(2.3, 1.2, 9.0, 7);

    K.candle(-1.5, 2.8, 4.0, 10);
    K.candle(1.5, 2.8, 11.5, 8);
    K.camera(0, 1.62, 0.4, 0, 1.5, 12);
  },

  // ----------------------------------------------------------- embalming
  embalming(K, s) {
    K.fog(0.095); K.ambient(0.85);
    shell(K, { w: 7, d: 8.5, h: 3.4, z0: -1 });
    K.box(0.5, 2.4, 1.7, 3.5, 1.2, 0.6, K.mat.dark);   // the only exit, east

    // tables, grooved and guttered for what work is done here
    for (const [x, z] of [[-1.9, 3.4], [1.4, 5.4], [-2.1, 6.6]]) {
      K.box(2.0, 0.12, 1.0, x, 0.92, z, K.mat.pale);
      K.box(0.12, 0.9, 0.12, x - 0.85, 0.45, z - 0.4, K.mat.iron);
      K.box(0.12, 0.9, 0.12, x + 0.85, 0.45, z + 0.4, K.mat.iron);
    }
    // a shroud on the near table, half sewn
    K.blob(0.85, 0.16, 0.42, -1.9, 1.05, 3.4, K.mat.cloth);

    // jars of grey fluid on a shelf
    K.box(2.6, 0.1, 0.5, -2.0, 1.85, 7.9, K.mat.wood);
    for (let i = 0; i < 6; i++) K.cyl(0.11, 0.34, -3.0 + i * 0.42, 2.07, 7.9, K.mat.pale);

    // worker no. 42: a silhouette at a table, lit from behind. Never detailed.
    K.box(0.44, 1.05, 0.3, 1.4, 1.42, 6.35, K.mat.dark);
    K.blob(0.17, 0.2, 0.17, 1.4, 2.06, 6.35, K.mat.dark);
    K.box(0.5, 0.12, 0.14, 1.4, 1.5, 6.0, K.mat.dark);   // arms, at the work
    K.candle(1.5, 2.3, 8.0, 6);                           // the light he stands against

    K.candle(-2.6, 2.6, 2.4, 9);
    K.camera(0.3, 1.62, 0.2, -0.3, 1.4, 5.5);
  },

  // --------------------------------------------------------------- stair
  stair(K, s) {
    K.fog(0.12); K.ambient(0.8);
    // a tight well rather than a room: a shaft, a column, and steps around it
    K.box(5.2, 0.4, 5.2, 0, -3.4, 0);
    K.box(0.4, 8, 5.2, -2.4, 0.6, 0);
    K.box(0.4, 8, 5.2, 2.4, 0.6, 0);
    K.box(5.2, 8, 0.4, 0, 0.6, 2.4);
    K.box(5.2, 8, 0.4, 0, 0.6, -2.4);
    K.box(5.2, 0.4, 5.2, 0, 4.6, 0);
    K.cyl(0.42, 8, 0, 0.6, 0, K.mat.stone);   // the newel, worn hollow

    // steps spiralling down, worn hollow in the middle
    const steps = [];
    for (let i = 0; i < 17; i++) {
      const a = i * 0.42, r = 1.35;
      steps.push([Math.cos(a) * r, 1.9 - i * 0.26, Math.sin(a) * r, -a]);
    }
    K.many([1.5, 0.16, 0.62], K.mat.stone, steps);

    K.candle(-1.9, 3.0, -1.9, 7);
    K.cold(0.6, -2.4, 0.9, 13);   // rain on stone, from below
    K.camera(-1.2, 2.5, -1.5, 0.5, -1.2, 0.8);
  },

  // ----------------------------------------------------------- receiving
  receiving(K, s) {
    K.fog(0.075); K.ambient(1.0);
    const zb = shell(K, { w: 9, d: 11, h: 4.2, z0: -1 });

    // the gate: a grid of iron, and the world on the other side of it
    const bars = [];
    for (let x = -1.7; x <= 1.7; x += 0.34) bars.push([x, 1.6, zb - 0.1]);
    K.many([0.1, 3.2, 0.12], K.mat.iron, bars);
    for (const y of [0.3, 1.6, 2.9]) K.box(3.7, 0.12, 0.14, 0, y, zb - 0.1, K.mat.iron);
    K.box(0.34, 3.6, 0.34, -1.95, 1.7, zb - 0.1, K.mat.iron);
    K.box(0.34, 3.6, 0.34, 1.95, 1.7, zb - 0.1, K.mat.iron);
    K.box(0.3, 0.3, 0.2, 1.55, 1.35, zb - 0.28, K.mat.bronze);   // the closed-eye keyhole plate

    // rain, lamplight and the noise of a living city -- brighter once it opens
    K.cold(0, 2.0, zb + 2.2, s.gateUnlocked ? 30 : 15);
    if (s.gateUnlocked) K.cold(0, 1.2, zb + 0.6, 9);

    // corpse-carts, empty, waiting. Traffic here runs strictly one way.
    for (const [x, z, rot] of [[-3.0, 4.2, 0.2], [3.1, 6.4, -0.35], [-2.6, 7.8, 0.1]]) {
      K.box(1.5, 0.5, 0.9, x, 0.72, z, K.mat.wood).rotation.y = rot;
      K.cyl(0.3, 0.12, x - 0.5, 0.32, z, K.mat.iron).rotation.z = Math.PI / 2;
      K.cyl(0.3, 0.12, x + 0.5, 0.32, z, K.mat.iron).rotation.z = Math.PI / 2;
    }

    K.candle(-4.0, 2.8, 3.0, 10);
    K.candle(4.0, 2.8, 6.5, 8);
    K.camera(0, 1.62, 0.3, 0, 1.5, 9);
  },
};

export function buildRoom(id, K, state = {}) {
  const b = BUILDERS[id] || BUILDERS.prep;
  b(K, state);
}
