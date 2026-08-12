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

    // a drain channel down the centre of the floor, because of what is done here
    K.box(0.34, 0.06, 17, 0, 0.02, 7.5, K.mat.dark);
    K.many([0.3, 0.05, 0.3], K.mat.iron,
      [3.5, 6.5, 9.5, 12.5, 15.5].map((z) => [0, 0.06, z]));

    // sconces under each candle, and a working table of tools by the near wall
    for (const [x, z] of [[-3.55, 5.4], [3.55, 8.2], [-3.55, 12.6]]) {
      K.box(0.3, 0.14, 0.3, x, 2.3, z, K.mat.iron);
      K.box(0.12, 0.5, 0.12, x, 2.6, z, K.mat.pale);
    }
    K.box(1.6, 0.1, 0.7, -3.0, 0.95, 2.4, K.mat.wood);
    for (let i = 0; i < 5; i++) K.box(0.06, 0.05, 0.42, -3.6 + i * 0.3, 1.03, 2.4, K.mat.iron);
    K.box(0.5, 0.34, 0.4, -2.5, 1.17, 2.4, K.mat.pale);    // a basin

    // shroud folds: a second, smaller swell so the cloth is not one smooth lump
    for (const z of [4.3, 5.9, 10.1, 13.0]) {
      K.blob(0.3, 0.13, 0.34, -2.25, 1.1, z - 0.28, K.mat.cloth, 0.4);
      K.blob(0.3, 0.13, 0.34, 2.25, 1.1, z + 0.24, K.mat.cloth, -0.3);
    }

    K.candle(-3.4, 2.5, 5.4, 15);
    K.candle(3.4, 2.5, 8.2, 13);
    K.candle(-3.4, 2.5, 12.6, 9);
    K.cold(0, 1.4, 17.4, 11);
    K.camera(0, 1.62, 0.6, 0, 1.45, 12);
    K.drift(0.18, 0.55);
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

    // a few have been re-scratched over the damage, in the same patient hand,
    // more than once -- those catch the light differently from the smears
    const rescratched = [];
    for (let i = 0; i < left.length; i += 7) rescratched.push([left[i][0] - 0.02, left[i][1], left[i][2]]);
    for (let i = 3; i < right.length; i += 9) rescratched.push([right[i][0] + 0.02, right[i][1], right[i][2]]);
    K.many([0.05, 0.36, 0.36], K.mat.pale, rescratched);

    // sconces between the plaque courses, and a bench for whoever still mourns
    for (const z of [1.5, 5.0, 9.0, 13.0]) {
      K.box(0.26, 0.12, 0.26, -3.2, 2.75, z, K.mat.iron);
      K.box(0.26, 0.12, 0.26, 3.2, 2.75, z, K.mat.iron);
    }
    K.box(0.5, 0.12, 2.2, -2.6, 0.55, 6.0, K.mat.wood);
    K.box(0.14, 0.5, 0.14, -2.6, 0.28, 5.1, K.mat.wood);
    K.box(0.14, 0.5, 0.14, -2.6, 0.28, 6.9, K.mat.wood);
    K.box(0.42, 0.6, 0.42, 2.7, 0.3, 3.4, K.mat.iron);     // an alms box, long unopened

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
    K.drift(0.3, 1.0);   // long room: needs more travel before parallax reads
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

    // the desk's clutter: receipts in the drawer's country, an inkwell, a stool
    K.many([0.3, 0.012, 0.22], K.mat.pale, [
      [-0.55, 1.21, 2.85, 0.2], [-0.5, 1.22, 3.1, -0.3], [-0.62, 1.23, 2.98, 0.6],
      [0.95, 1.21, 3.25, -0.5], [1.0, 1.22, 3.15, 0.1],
    ]);
    K.cyl(0.07, 0.16, 0.85, 1.28, 2.75, K.mat.iron);       // inkwell
    K.box(0.02, 0.24, 0.02, 0.85, 1.44, 2.75, K.mat.pale); // and its pen
    K.cyl(0.22, 0.1, -0.5, 0.55, 2.2, K.mat.wood);         // the clerk's stool
    K.box(0.06, 0.5, 0.06, -0.5, 0.25, 2.2, K.mat.wood);

    // shelves of older records, packed tight
    K.box(0.7, 1.9, 0.3, 1.9, 0.95, 4.3, K.mat.wood);      // a shelf of older records
    K.many([0.5, 0.28, 0.06], K.mat.pale, [
      [1.9, 1.62, 4.3], [1.9, 1.28, 4.3], [1.9, 0.94, 4.3], [1.9, 0.6, 4.3],
    ]);
    K.box(1.1, 0.06, 0.34, -1.7, 2.1, 3.6, K.mat.wood);    // a high shelf, hard to reach
    K.many([0.16, 0.3, 0.24], K.mat.pale, [
      [-2.0, 2.28, 3.6], [-1.8, 2.28, 3.6], [-1.55, 2.28, 3.6, 0.3],
    ]);
    K.candle(1.2, 1.55, 2.4, 8);
    K.candle(-1.6, 2.4, 4.2, 5);
    K.camera(-0.4, 1.6, 0.5, 0.2, 1.2, 3.2);
    K.drift(0.11, 0.3);   // cramped: close walls turn a little motion into a lot
  },

  // ------------------------------------------------------------ corridor
  corridor(K, s) {
    K.fog(0.082); K.ambient(1.25);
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

    // every body is tagged at the ankle. The tags are numbered, not named.
    const tags = [];
    for (let z = 2; z < 14; z += 1.5) {
      tags.push([-1.42, 0.7, z + 0.42], [1.42, 1.8, z + 0.42]);
    }
    K.many([0.12, 0.16, 0.02], K.mat.pale, tags);

    // the stairwell mouth: a cold draft and the smell of rain
    K.box(0.5, 2.4, 1.8, 1.85, 1.2, 9.0, K.mat.dark);
    K.box(0.16, 2.5, 0.16, 1.62, 1.25, 8.1, K.mat.stone);   // its jamb
    K.box(0.16, 2.5, 0.16, 1.62, 1.25, 9.9, K.mat.stone);
    K.cold(2.3, 1.2, 9.0, 9);

    // a lantern on a hook, and the hooks that hold nothing
    K.box(0.1, 0.4, 0.1, -1.5, 2.5, 6.4, K.mat.iron);
    K.cyl(0.14, 0.22, -1.5, 2.22, 6.4, K.mat.pale);
    K.many([0.08, 0.2, 0.08], K.mat.iron,
      [3.2, 5.0, 8.2, 10.4, 13.2].map((z) => [1.62, 2.6, z]));

    K.candle(-1.5, 2.8, 3.0, 15);
    K.candle(1.5, 2.8, 7.5, 13);
    K.candle(-1.5, 2.8, 12.5, 11);
    K.camera(0, 1.62, 0.4, 0, 1.5, 12);
    K.drift(0.14, 0.45);   // narrow: the walls are already close
  },

  // ----------------------------------------------------------- embalming
  embalming(K, s) {
    K.fog(0.08); K.ambient(1.25);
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

    // jars of grey fluid on a shelf, and a second rank above them
    K.box(2.6, 0.1, 0.5, -2.0, 1.85, 7.9, K.mat.wood);
    for (let i = 0; i < 6; i++) K.cyl(0.11, 0.34, -3.0 + i * 0.42, 2.07, 7.9, K.mat.pale);
    K.box(2.6, 0.1, 0.5, -2.0, 2.6, 7.9, K.mat.wood);
    for (let i = 0; i < 5; i++) K.cyl(0.13, 0.26, -2.9 + i * 0.5, 2.78, 7.9, K.mat.pale);

    // gutters cut into the floor beneath the tables, running to a single drain
    for (const x of [-1.9, 1.4, -2.1]) K.box(0.2, 0.05, 7.5, x, 0.02, 4.2, K.mat.dark);
    K.box(0.5, 0.06, 0.5, 0, 0.03, 0.6, K.mat.iron);
    K.many([0.06, 0.04, 0.44], K.mat.dark,
      [-0.16, 0, 0.16].map((x) => [x, 0.07, 0.6]));

    // spools of waxed thread, and the shrouds not yet used
    K.cyl(0.09, 0.14, 0.95, 1.05, 5.0, K.mat.pale);
    K.cyl(0.09, 0.14, 1.15, 1.05, 5.15, K.mat.pale);
    K.box(1.0, 0.34, 0.7, -3.0, 1.05, 5.6, K.mat.cloth);
    K.box(0.95, 0.3, 0.66, -3.0, 1.36, 5.62, K.mat.cloth);

    // hooks along the wall, holding aprons that are not being worn
    K.many([0.08, 0.18, 0.08], K.mat.iron,
      [2.0, 3.2, 4.4].map((z) => [3.3, 2.5, z]));
    K.many([0.14, 0.7, 0.3], K.mat.cloth,
      [2.0, 3.2].map((z) => [3.28, 1.95, z]));

    // worker no. 42: a silhouette at a table, lit from behind. Never detailed.
    K.box(0.44, 1.05, 0.3, 1.4, 1.42, 6.35, K.mat.dark);
    K.blob(0.17, 0.2, 0.17, 1.4, 2.06, 6.35, K.mat.dark);
    K.box(0.5, 0.12, 0.14, 1.4, 1.5, 6.0, K.mat.dark);   // arms, at the work
    K.candle(1.5, 2.3, 8.0, 10);                          // the light he stands against

    K.candle(-2.6, 2.6, 2.4, 14);
    K.candle(2.7, 2.6, 4.6, 10);
    K.camera(0.3, 1.62, 0.2, -0.3, 1.4, 5.5);
    K.drift(0.2, 0.6);
  },

  // --------------------------------------------------------------- stair
  stair(K, s) {
    K.fog(0.075); K.ambient(1.4);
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
    // worn hollow in the middle: a paler inlay where centuries of feet landed
    K.many([0.62, 0.04, 0.34], K.mat.slab, steps.map((s) => [s[0] * 0.82, s[1] + 0.1, s[2] * 0.82, s[3]]));
    // an iron handrail spiralling with them, bracket by bracket
    K.many([0.09, 0.42, 0.09], K.mat.iron, steps.filter((_, i) => i % 2 === 0)
      .map((s) => [s[0] * 1.42, s[1] + 0.45, s[2] * 1.42, s[3]]));
    K.many([0.5, 0.07, 0.07], K.mat.iron, steps.filter((_, i) => i % 2 === 0)
      .map((s) => [s[0] * 1.42, s[1] + 0.68, s[2] * 1.42, s[3]]));

    K.candle(-1.9, 3.2, -1.9, 15);
    K.candle(1.8, 0.6, 1.8, 11);       // one further down, so the well has a middle
    K.cold(0.6, -2.6, 0.9, 22);        // rain on stone, from below
    K.camera(-1.2, 2.5, -1.5, 0.5, -1.0, 0.8);
    K.drift(0.16, 0.35);
  },

  // ----------------------------------------------------------- receiving
  receiving(K, s) {
    K.fog(0.05); K.ambient(1.5);
    // The gate was previously hung in front of a SOLID back wall, so there was
    // nothing bright behind it and the bars had nothing to be a silhouette
    // against -- which is why this room read as flat. It needs a real opening.
    const zb = shell(K, { w: 9, d: 11, h: 4.4, z0: -1, doorAt: 0, doorW: 4.2, doorH: 3.4 });
    ribs(K, { w: 9, d: 11, h: 4.4, z0: -1, every: 3.4 });

    // the gate itself: uprights, three courses of crossbar, hinges, and a
    // keyhole plate cast in the shape of a closed eye
    const bars = [];
    for (let x = -1.9; x <= 1.9; x += 0.31) bars.push([x, 1.65, zb - 0.12]);
    K.many([0.1, 3.3, 0.12], K.mat.iron, bars);
    for (const y of [0.35, 1.65, 2.95]) K.box(4.1, 0.13, 0.15, 0, y, zb - 0.12, K.mat.iron);
    K.box(0.34, 3.7, 0.34, -2.1, 1.75, zb - 0.12, K.mat.iron);
    K.box(0.34, 3.7, 0.34, 2.1, 1.75, zb - 0.12, K.mat.iron);
    for (const y of [0.5, 1.7, 2.9]) {
      K.box(0.5, 0.22, 0.2, -2.1, y, zb - 0.3, K.mat.iron);
      K.box(0.5, 0.22, 0.2, 2.1, y, zb - 0.3, K.mat.iron);
    }
    K.box(0.42, 0.42, 0.16, 1.5, 1.4, zb - 0.3, K.mat.bronze);
    K.blob(0.17, 0.075, 0.06, 1.5, 1.4, zb - 0.4, K.mat.dark);   // the closed eye
    K.box(0.06, 0.16, 0.06, 1.5, 1.33, zb - 0.42, K.mat.dark);

    // rain, falling through the opening in the light
    const rain = [];
    for (let i = 0; i < 90; i++) {
      rain.push([-2.0 + Math.random() * 4.0, 0.4 + Math.random() * 3.2, zb + 0.5 + Math.random() * 2.4]);
    }
    K.many([0.014, 0.34, 0.014], K.mat.pale, rain);

    // wet floor inside the gate: puddles that hold the cold light
    K.many([1.0, 0.02, 0.7], K.mat.pale, [
      [-0.9, 0.02, zb - 1.4, 0.3], [1.1, 0.02, zb - 2.2, -0.2], [0.1, 0.02, zb - 0.7, 0.1],
    ]);
    K.box(0.4, 0.05, 9, 0, 0.02, 4.5, K.mat.dark);        // the drain, running out under the gate

    // the intake desk, where the dead are signed for
    K.box(1.8, 0.14, 0.8, -3.2, 1.05, 2.2, K.mat.wood);
    K.box(1.6, 0.95, 0.7, -3.2, 0.5, 2.2, K.mat.wood);
    K.box(0.8, 0.06, 0.55, -3.2, 1.15, 2.2, K.mat.pale);   // its ledger, waiting
    K.cyl(0.13, 0.24, -2.6, 1.26, 2.2, K.mat.pale);        // a lamp on it

    // chains and hooks from the vault, for lifting what comes in heavy
    K.many([0.05, 1.5, 0.05], K.mat.iron, [
      [-2.4, 3.4, 5.5], [-2.1, 3.6, 5.5], [2.6, 3.5, 7.2], [2.9, 3.3, 7.2],
    ]);
    K.many([0.16, 0.3, 0.06], K.mat.iron, [[-2.25, 2.6, 5.5], [2.75, 2.7, 7.2]]);

    // corpse-carts, empty, waiting. Traffic here runs strictly one way.
    for (const [x, z, rot] of [[-3.2, 4.6, 0.2], [3.3, 6.4, -0.35], [-2.8, 8.0, 0.1], [3.5, 3.2, 0.5]]) {
      K.box(1.5, 0.5, 0.9, x, 0.72, z, K.mat.wood).rotation.y = rot;
      K.box(1.3, 0.3, 0.1, x, 1.0, z - 0.42, K.mat.wood).rotation.y = rot;
      K.cyl(0.3, 0.12, x - 0.5, 0.32, z, K.mat.iron).rotation.z = Math.PI / 2;
      K.cyl(0.3, 0.12, x + 0.5, 0.32, z, K.mat.iron).rotation.z = Math.PI / 2;
      K.box(0.08, 0.08, 1.1, x, 0.95, z + 0.6, K.mat.wood).rotation.y = rot;
    }

    // the city on the other side -- the reason the bars are worth looking at.
    // A lit wall is not the same as a glowing opening; this one shines itself.
    K.box(4.0, 3.4, 0.08, 0, 1.75, zb + 2.1, K.mat.glowCold);
    K.cold(0, 2.2, zb + 2.4, s.gateUnlocked ? 46 : 30);
    if (s.gateUnlocked) K.cold(0, 1.2, zb + 0.5, 16);
    // warm fill near the camera so the near half of the room is legible too
    K.candle(-4.2, 3.0, 1.8, 20);
    K.candle(4.2, 3.0, 4.4, 17);
    K.candle(-4.2, 3.0, 7.6, 13);
    K.camera(0, 1.62, 0.3, 0, 1.5, 9);
    K.drift(0.26, 0.85);
  },

  // ------------------------------------------------------------- outside
  // Not a room in world.js -- the escape text ends the life immediately, so
  // this is the last thing a life that got out ever sees. It was invisible
  // before: escaping left the camera standing in the receiving room.
  outside(K, s) {
    // The brightest place in the game, and the only one that is meant to be.
    // Everything before it is a mortuary lit by three candles; this is a city.
    K.fog(0.026); K.ambient(3.4);
    K.box(26, 0.4, 46, 0, -0.2, 12, K.mat.slab);          // wet cobbles, catching lamplight

    // cobbles: a grid of slightly proud stones, so the street has a surface
    const stones = [];
    for (let z = 1; z < 26; z += 1.3) {
      for (let x = -5.5; x <= 5.5; x += 1.3) {
        stones.push([x + (z % 2.6 < 1.3 ? 0.35 : 0), 0.01, z, 0.05 * ((x * z) % 3)]);
      }
    }
    K.many([1.15, 0.05, 1.15], K.mat.stone, stones);

    // the Mortuary at your back, its gate standing open behind you
    K.box(22, 10, 0.6, 0, 5, -3.4, K.mat.stone);
    K.box(4.2, 3.4, 0.5, 0, 1.7, -3.0, K.mat.dark);       // the doorway you came out of

    // a street of shut buildings -- stone, not black, or they read as nothing
    for (let i = 0; i < 8; i++) {
      const z = 2 + i * 4.3;
      K.box(5, 7 + (i % 3) * 2.4, 3.8, -8.0 - (i % 2) * 0.7, 3.5, z, K.mat.stone);
      K.box(5, 6 + (i % 4) * 2.1, 3.8, 8.0 + (i % 2) * 0.7, 3.0, z, K.mat.stone);
    }
    // a few windows still lit, which is what makes a city feel inhabited
    const windows = [];
    for (let i = 0; i < 8; i++) {
      const z = 2 + i * 4.3;
      if (i % 2) windows.push([-5.5, 2.4 + (i % 3), z - 0.9]);
      if (i % 3) windows.push([5.5, 3.0 + (i % 2) * 1.6, z + 0.8]);
    }
    K.many([0.14, 0.9, 0.7], K.mat.glow, windows);

    // rain, properly falling
    const rain = [];
    for (let i = 0; i < 260; i++) {
      rain.push([-9 + Math.random() * 18, 0.3 + Math.random() * 7, 1 + Math.random() * 24]);
    }
    K.many([0.016, 0.42, 0.016], K.mat.pale, rain);

    // puddles, holding the lamps
    K.many([1.6, 0.02, 1.1], K.mat.pale, [
      [-1.8, 0.04, 5.5, 0.2], [2.4, 0.04, 9.0, -0.3], [-0.6, 0.04, 14.0, 0.1],
      [3.0, 0.04, 18.5, 0.4], [-3.2, 0.04, 21.0, -0.2],
    ]);

    // street lamps: the globes shine in their own right, and the light they
    // throw reaches far enough to actually be a street
    for (const [x, z] of [[-3.6, 5.0], [3.6, 10.5], [-3.6, 16.5], [3.6, 22.0]]) {
      K.box(0.2, 4.4, 0.2, x, 2.2, z, K.mat.iron);
      K.box(0.5, 0.1, 0.5, x, 4.4, z, K.mat.iron);
      K.cyl(0.3, 0.46, x, 4.15, z, K.mat.glow);
      K.candle(x, 4.15, z, 130, 34);
    }

    // The street carries the instruments of every way freedom ends here.
    // Razorvine furring a wall, floor to roof -- in Sigil even the ivy collects debts.
    const vine = [];
    for (let i = 0; i < 120; i++) {
      vine.push([-5.4 + Math.random() * 0.25, 0.3 + Math.random() * 6.2, 8 + Math.random() * 8, Math.random() * 3]);
    }
    K.many([0.1, 0.34, 0.1], K.mat.dark, vine);
    // an open sewer grate, exactly where you would not look
    K.box(1.5, 0.06, 1.5, 1.9, 0.03, 11.5, K.mat.dark);
    K.many([0.1, 0.06, 1.3], K.mat.iron,
      [-0.45, 0, 0.45].map((d) => [1.9 + d, 0.09, 11.5]));
    // and a corpse-cart, returning empty on the night run
    K.box(1.6, 0.55, 1.0, -2.4, 0.75, 23.0, K.mat.wood).rotation.y = 0.4;
    K.cyl(0.32, 0.12, -2.9, 0.34, 23.0, K.mat.iron).rotation.z = Math.PI / 2;
    K.cyl(0.32, 0.12, -1.9, 0.34, 23.0, K.mat.iron).rotation.z = Math.PI / 2;

    // Sigil, curving overhead like the inside of a ring: the thing worth
    // looking up at, which is what kills you in one of the five endings
    const ring = [];
    for (let i = 0; i < 150; i++) {
      const a = -0.5 + (i / 150) * 2.2;
      ring.push([Math.cos(a) * 34 - 4, 22 + Math.sin(a) * 18, 8 + (i % 9) * 3.4]);
    }
    // it glows on its own; no lamp on earth reaches the far side of the ring
    K.many([2.4, 1.8, 2.4], K.mat.glowCold, ring);
    K.cold(0, 20, 16, 400, 70);          // the city's own sky-glow, coming down
    K.candle(0, 6, 9, 120, 40);          // and a warm wash over the near street

    K.camera(0, 1.62, 0.6, 0.4, 3.6, 16);
    K.drift(0.34, 1.2);   // outside is the one place with room to move
  },
};

export function buildRoom(id, K, state = {}) {
  const b = BUILDERS[id] || BUILDERS.prep;
  b(K, state);
}
