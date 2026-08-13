// The seven rooms, built from primitives. Each builder receives the kit and the
// small amount of state the renderer is allowed to know (life number, turns
// left, whether the gate is open) and adds meshes and lights to the room group.
//
// House rule: no depicted figures. The shrouds are cloth over shapes and the
// worker in the embalming room is a silhouette at a table -- his eyes tracking
// you is the text's job, and text does it better than geometry could.

import { pipe, valve, cageLamp, glyphBand, motes, vent, cables, machine, leaningPillar, suspended } from "./props.js";

// floor, ceiling, two side walls and a back wall: the shell every room needs
function shell(K, { w, d, h = 4, z0 = -2, doorAt = null, doorW = 1.6, doorH = 2.4, sides = true }) {
  const zc = z0 + d / 2;
  K.box(w + 0.8, 0.4, d, 0, -0.2, zc);            // floor
  K.box(w + 0.8, 0.4, d, 0, h, zc);               // ceiling
  if (sides) {                                    // a room with niches builds its own
    K.box(0.4, h + 0.4, d, -w / 2, h / 2, zc);
    K.box(0.4, h + 0.4, d, w / 2, h / 2, zc);
  }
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
    K.fog(0.085); K.ambient(1.4);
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

    // Plumbing for the trade: a main run down the ceiling with drop-lines over
    // every slab, so each of the dead has a tap of its own.
    pipe(K, [-0.1, 3.72, 2], [-0.1, 3.72, 16], 0.13, K.mat.rust);
    pipe(K, [-3.6, 3.5, 3], [3.6, 3.5, 3], 0.08);
    for (const z of [4.3, 5.9, 7.8, 10.1, 13.0]) {
      pipe(K, [-2.25, 3.6, z], [-2.25, 2.5, z], 0.05, K.mat.brass);
      pipe(K, [2.25, 3.6, z], [2.25, 2.5, z], 0.05, K.mat.brass);
    }
    valve(K, -0.1, 3.4, 6.6, 0.26);
    valve(K, -0.1, 3.4, 11.4, 0.22);
    cables(K, [-3.5, 3.3, 9.4], [3.5, 3.3, 9.4], { n: 3, sag: 0.5 });

    // the building labels itself, in a hand nobody living uses
    glyphBand(K, { axis: "z", at: [-3.98, 1.05, 8], length: 11, normal: 1 });
    glyphBand(K, { axis: "z", at: [3.98, 1.05, 9], length: 9, cold: true, normal: -1 });

    vent(K, 4.0, 1.1, 6.0, { w: 0.9, h: 0.6, axis: "z", normal: -1 });

    // caged lamps instead of open flame -- they burn, but nothing is consumed
    cageLamp(K, -3.35, 2.5, 5.4, { power: 17, range: 16, arm: 0.45 });
    cageLamp(K, 3.35, 2.5, 8.2, { power: 15, range: 15, arm: -0.45 });
    cageLamp(K, -3.35, 2.5, 12.6, { power: 11, range: 14, arm: 0.45 });
    K.cold(0, 1.4, 17.4, 13);

    // one thing in the room that is simply floating, and shouldn't be
    suspended(K, 1.5, 2.35, 4.6, { r: 0.3 });
    motes(K, { at: [0, 2.2, 9], spread: [3.2, 1.1, 5], count: 30 });

    K.camera(0, 1.62, 0.6, 0, 1.45, 12);
    K.drift(0.18, 0.55);
  },

  // ---------------------------------------------------------------- hall
  hall(K, s) {
    K.fog(0.07); K.ambient(1.55);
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

    // The hall is the ceremonial face of an industrial building: the pipework
    // is still here, it has just been given brass collars and made to look
    // deliberate. A censer hangs in the middle of the room off nothing at all.
    pipe(K, [-3.2, 4.3, -2], [-3.2, 4.3, 18], 0.1, K.mat.brass);
    pipe(K, [3.2, 4.3, -2], [3.2, 4.3, 18], 0.1, K.mat.brass);
    for (const z of [1.5, 5.0, 9.0, 13.0]) {
      pipe(K, [-3.2, 4.3, z], [-3.2, 3.1, z], 0.05, K.mat.brass);
      pipe(K, [3.2, 4.3, z], [3.2, 3.1, z], 0.05, K.mat.brass);
    }
    glyphBand(K, { axis: "z", at: [-3.28, 0.72, 8], length: 15, cold: true, normal: 1 });
    glyphBand(K, { axis: "z", at: [3.28, 0.72, 8], length: 15, cold: true, normal: -1 });
    glyphBand(K, { axis: "x", at: [0, 3.9, 18.78], length: 4, normal: -1 });

    suspended(K, 0, 2.7, 7.5, { r: 0.42, cold: true });
    motes(K, { at: [0, 2.4, 8], spread: [2.6, 1.3, 7], count: 34, cold: true });
    leaningPillar(K, -2.9, 16.2, 4.6, 0.045);
    leaningPillar(K, 2.9, 16.2, 4.6, -0.03);

    // lamps that burn without smoke and give no heat
    cageLamp(K, -3.1, 2.9, 2.5, { power: 14, range: 15 });
    cageLamp(K, 3.1, 2.9, 6.0, { power: 14, range: 15 });
    cageLamp(K, -3.1, 2.9, 10.0, { power: 13, range: 14 });
    cageLamp(K, 3.1, 2.9, 14.0, { power: 11, range: 13 });
    K.cold(0, 1.4, 20.4, 11);
    K.camera(0, 1.62, -1.6, 0, 1.7, 12);
    K.drift(0.3, 1.0);   // long room: needs more travel before parallax reads
  },

  // -------------------------------------------------------------- office
  office(K, s) {
    K.fog(0.1); K.ambient(1.5);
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
    // The office runs on pneumatics: brass tubes swallow the paperwork into the
    // ceiling and take it somewhere nobody in this building has ever been.
    pipe(K, [1.75, 1.4, 4.5], [1.75, 3.2, 4.5], 0.11, K.mat.brass);
    pipe(K, [1.75, 3.05, 4.5], [1.75, 3.05, 2.2], 0.11, K.mat.brass);
    pipe(K, [-1.9, 2.2, 4.4], [-1.9, 3.2, 4.4], 0.09, K.mat.brass);
    K.box(0.34, 0.3, 0.34, 1.75, 1.28, 4.5, K.mat.rust);   // the intake mouth
    K.box(0.24, 0.06, 0.24, 1.75, 1.46, 4.5, K.mat.iron);
    valve(K, 1.75, 2.35, 4.5, 0.19);
    cables(K, [-2.1, 2.9, 1.2], [2.1, 2.9, 1.2], { n: 4, sag: 0.22 });
    glyphBand(K, { axis: "x", at: [0, 2.75, 4.18], length: 3.4, normal: -1 });

    // a lamp on a jointed arm, dragged over whatever is being read
    cageLamp(K, 1.05, 1.72, 2.5, { power: 9, range: 9, arm: 0.55 });
    cageLamp(K, -1.6, 2.5, 4.2, { power: 6, range: 8 });
    motes(K, { at: [0.3, 1.9, 3.2], spread: [1.4, 0.7, 1.4], count: 12 });
    K.camera(-0.4, 1.6, 0.5, 0.2, 1.2, 3.2);
    K.drift(0.11, 0.3);   // cramped: close walls turn a little motion into a lot
  },

  // ------------------------------------------------------------ corridor
  corridor(K, s) {
    K.fog(0.082); K.ambient(1.25);
    shell(K, { w: 3.6, d: 17, doorAt: 0, doorW: 1.5, doorH: 2.4, sides: false });

    // Wall-niches, each holding a body filed like a document.
    //
    // These used to be solid boxes centred at 1.62 -- a wall face is at 1.60,
    // so they stood 0.23 PROUD of it, with the shrouds sticking out 0.27 in
    // front of that. Lit from the side they read as cubes stuck to the wall.
    // Without CSG there is no hole to cut, so the recess is faked the way a
    // relief does it: a dark plate flush with the wall, a stone lip around it
    // that catches the light, and only the end of the shroud showing.
    // The side walls are built here rather than by shell(), with real holes in
    // them, because a niche faked as a plate on the front of a solid wall can
    // never contain anything -- everything put "in" it ends up standing proud
    // of the stone, which is how the bodies became blocks twice over.
    //
    // Wall runs x 1.60..2.00. Niches are voids in that slab; the bands and
    // mullions left over ARE the wall, and their 0.4 depth becomes the sides of
    // each recess for free.
    const ROWS = [0.85, 1.95, 3.05], NW = 1.18, NH = 0.86, PITCH = 1.5;
    const zs = [];
    for (let z = 2; z < 14; z += PITCH) zs.push(z);

    // The wall is a grid of solid blocks with the niches as the holes between
    // them. Courses and mullions must NOT overlap: both are 0.4 deep at the
    // same x, so any overlap gives two coplanar faces on the wall surface, and
    // coplanar faces z-fight -- which is the flicker along the line between the
    // rows of niches. Splitting the mullions to sit strictly between the
    // courses means no two solids ever share a plane.
    const COURSES = [[-0.2, 0.42], [1.28, 1.52], [2.38, 2.62], [3.48, 4.2]];
    const ROWSPAN = [[0.42, 1.28], [1.52, 2.38], [2.62, 3.48]];
    const gaps = [[-2, zs[0] - NW / 2]];
    for (let i = 0; i < zs.length - 1; i++) gaps.push([zs[i] + NW / 2, zs[i + 1] - NW / 2]);
    gaps.push([zs[zs.length - 1] + NW / 2, 15]);

    // The stairwell mouth is a real opening in the right wall, taking over one
    // whole niche column. It used to be a dark box sunk INTO the wall across the
    // mullion between two niches, which ate the stone between them and joined
    // them into one opening -- the two that melted together.
    const DOOR = { side: 1, col: zs[4], yTop: 2.38 };
    const dz0 = DOOR.col - NW / 2, dz1 = DOOR.col + NW / 2;

    for (const side of [-1, 1]) {
      const x = side * 1.8;
      for (const [y0, y1] of COURSES) {
        if (side === DOOR.side && y0 < DOOR.yTop) {   // course runs into the doorway
          K.box(0.4, y1 - y0, dz0 + 2, x, (y0 + y1) / 2, (-2 + dz0) / 2);
          K.box(0.4, y1 - y0, 15 - dz1, x, (y0 + y1) / 2, (dz1 + 15) / 2);
        } else {
          K.box(0.4, y1 - y0, 17, x, (y0 + y1) / 2, 6.5);
        }
      }
      for (const [a, b] of gaps) {
        for (const [y0, y1] of ROWSPAN) K.box(0.4, y1 - y0, b - a, x, (y0 + y1) / 2, (a + b) / 2);
      }
    }

    // The back of each recess, and nothing in it.
    //
    // Three attempts at showing the occupants: stuck to the front of the wall,
    // recessed properly, then recessed and enlarged and lit to separate from
    // the stone. All three were either invisible or a block. A niche in a side
    // wall is seen almost edge-on from anywhere down the corridor, so there is
    // no size that is both readable and not protruding. The dark openings do
    // the work, and the room's text already says what is filed in them.
    const backs = [];
    for (const z of zs) for (const y of ROWS) for (const side of [-1, 1]) {
      // no niche behind the doorway; the two lowest rows of that column are gone
      if (side === DOOR.side && z === DOOR.col && y < DOOR.yTop) continue;
      backs.push([side * 1.98, y, z]);
    }
    K.many([0.04, NH, NW], K.mat.dark, backs);

    // beyond the doorway: a cold draft and the smell of rain. The dark sits
    // OUTSIDE the wall now (x 2.03-2.53), not inside it, so it cannot swallow
    // any stone -- it is only what you see through the opening.
    K.box(0.5, 2.6, NW, 2.28, 1.09, DOOR.col, K.mat.dark);
    K.cold(2.5, 1.2, DOOR.col, 11);

    // Only the hooks that hold nothing. The lantern that used to hang here was
    // the unidentifiable glowing cube: a bare emissive cylinder on a bracket too
    // thin to read at this resolution, so it was a light with no lamp around it.
    // The three caged lamps already light this corridor and they read as lamps.
    K.many([0.08, 0.2, 0.08], K.mat.iron,
      [3.2, 5.0, 8.2, 10.4, 13.2].map((z) => [1.62, 2.6, z]));

    // The corridor is the building's spine: everything that has to get from one
    // end to the other runs along its ceiling, badly, and has been repaired
    // more than once by someone who did not care how it looked.
    pipe(K, [-1.0, 3.68, 0], [-1.0, 3.68, 16], 0.12, K.mat.rust);
    pipe(K, [-0.6, 3.5, 0], [-0.6, 3.5, 16], 0.07, K.mat.brass);
    pipe(K, [0.9, 3.6, 0], [0.9, 3.6, 16], 0.09);
    for (const z of [3.5, 8.0, 12.5]) valve(K, -1.0, 3.35, z, 0.2);
    cables(K, [-1.5, 3.2, 2.0], [-1.5, 3.2, 6.0], { n: 3, sag: 0.3 });
    cables(K, [-1.5, 3.2, 6.0], [-1.5, 3.2, 10.0], { n: 3, sag: 0.3 });
    vent(K, -1.6, 0.11, 4.0, { w: 0.62, h: 0.4, axis: "z", normal: 1 });

    // each niche is labelled from inside the stone
    glyphBand(K, { axis: "z", at: [-1.58, 2.62, 8], length: 12, cold: true, step: 0.5, normal: 1 });
    glyphBand(K, { axis: "z", at: [1.58, 1.52, 8], length: 12, cold: true, step: 0.5, normal: -1 });

    cageLamp(K, -1.35, 2.8, 3.0, { power: 16, range: 14 });
    cageLamp(K, 1.35, 2.8, 7.5, { power: 14, range: 13 });
    cageLamp(K, -1.35, 2.8, 12.5, { power: 12, range: 12 });
    motes(K, { at: [0, 2.0, 7], spread: [1.2, 1.0, 5], count: 18 });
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
    K.candle(1.5, 2.3, 8.0, 12);                          // the light he stands against

    // This is the machine room. Whatever the pump does, it does it to the
    // bodies, and it has hoses running to every table to do it with.
    machine(K, -2.7, 0, 7.4, { scale: 1.05 });
    pipe(K, [-2.7, 2.5, 7.0], [-2.7, 2.5, 3.4], 0.07, K.mat.brass);
    pipe(K, [-2.7, 2.5, 3.4], [-1.9, 2.5, 3.4], 0.07, K.mat.brass);
    pipe(K, [-1.9, 2.5, 3.4], [-1.9, 1.35, 3.4], 0.05, K.mat.brass);
    pipe(K, [-2.7, 2.8, 7.4], [1.4, 2.8, 7.4], 0.06, K.mat.brass);
    pipe(K, [1.4, 2.8, 7.4], [1.4, 2.8, 5.4], 0.06, K.mat.brass);
    pipe(K, [1.4, 2.8, 5.4], [1.4, 1.3, 5.4], 0.05, K.mat.brass);
    pipe(K, [-3.2, 3.2, 1], [-3.2, 3.2, 8], 0.11, K.mat.rust);
    cables(K, [-3.0, 2.9, 5.6], [3.0, 2.9, 5.6], { n: 4, sag: 0.4 });
    vent(K, 3.3, 0.8, 7.4, { w: 1.0, h: 0.6, axis: "z", normal: -1 });
    valve(K, 3.2, 2.0, 7.9, 0.3);

    // the jars are lit from within, which is not how jars work
    K.many([0.1, 0.16, 0.1], K.mat.glowCold,
      [0, 1, 2, 3, 4, 5].map((i) => [-3.0 + i * 0.42, 2.05, 7.9]));
    glyphBand(K, { axis: "x", at: [0, 0.35, 7.28], length: 5, cold: true, normal: -1 });

    cageLamp(K, -2.6, 2.7, 2.4, { power: 16, range: 13 });
    cageLamp(K, 2.7, 2.7, 4.6, { power: 12, range: 12 });
    motes(K, { at: [-1.0, 1.8, 5.5], spread: [2.6, 0.9, 2.6], count: 22, cold: true });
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

    // A chain hoist runs the full drop of the well, for whatever has to be
    // brought up from the bottom. Pipes follow the spiral because there was
    // nowhere else to put them.
    pipe(K, [0, 4.2, 0], [0, -3.0, 0], 0.06, K.mat.iron);
    K.many([0.055, 0.3, 0.055], K.mat.iron,
      [3.6, 2.9, 2.2, 1.5, 0.8, 0.1, -0.6, -1.3, -2.0].map((y) => [0.5, y, -0.5]));
    K.box(0.45, 0.3, 0.45, 0.5, -2.4, -0.5, K.mat.rust);      // the hook block
    pipe(K, [-2.15, 3.6, -1.6], [-2.15, -2.6, -1.6], 0.09, K.mat.rust);
    pipe(K, [2.15, 2.4, 1.6], [2.15, -2.6, 1.6], 0.07, K.mat.brass);
    valve(K, -2.15, 1.0, -1.6, 0.24);
    glyphBand(K, { axis: "z", at: [-2.18, 1.9, 0], length: 3.6, cold: true, normal: 1 });
    vent(K, 2.2, -1.4, -0.6, { w: 0.6, h: 0.4, axis: "z", normal: -1 });

    cageLamp(K, -1.9, 3.2, -1.9, { power: 17, range: 12 });
    cageLamp(K, 1.8, 0.6, 1.8, { power: 13, range: 10 });
    K.cold(0.6, -2.6, 0.9, 26, 14);    // rain on stone, from below
    // the motes here fall upward, which is the only clue that the drop is wrong
    motes(K, { at: [0, 0.4, 0], spread: [1.9, 2.6, 1.9], count: 26, cold: true });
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
    // The loading floor: the most industrial room in the building, because it
    // is the only one that has to move weight. A boiler, a crane, and enough
    // pipework that the gate looks like an afterthought bolted to the end.
    machine(K, -3.6, 0, 6.4, { scale: 1.35 });
    pipe(K, [-3.6, 3.9, 6.4], [-3.6, 3.9, 1.0], 0.15, K.mat.rust);
    pipe(K, [-3.6, 3.9, 1.0], [3.6, 3.9, 1.0], 0.15, K.mat.rust);
    pipe(K, [3.6, 3.9, 1.0], [3.6, 3.9, 8.0], 0.12, K.mat.rust);
    pipe(K, [-2.0, 4.1, 2.5], [-2.0, 4.1, 9.5], 0.07, K.mat.brass);
    valve(K, 3.6, 3.5, 4.2, 0.34);
    valve(K, -3.6, 3.5, 3.0, 0.28);
    cables(K, [-4.2, 3.4, 3.4], [4.2, 3.4, 3.4], { n: 5, sag: 0.55 });
    vent(K, -4.3, 1.0, 4.0, { w: 1.2, h: 0.7, axis: "z", normal: 1 });
    vent(K, 4.3, 1.0, 8.2, { w: 1.0, h: 0.6, axis: "z", normal: -1 });

    // a crane rail across the ceiling, with its trolley parked over the gate
    K.box(0.28, 0.28, 9.5, 0.6, 4.05, 5.5, K.mat.iron);
    K.box(0.9, 0.42, 0.7, 0.6, 3.75, 8.6, K.mat.rust);
    K.many([0.05, 1.3, 0.05], K.mat.iron, [[0.45, 2.9, 8.6], [0.75, 2.9, 8.6]]);
    K.box(0.5, 0.3, 0.4, 0.6, 2.15, 8.6, K.mat.iron);

    glyphBand(K, { axis: "x", at: [0, 3.9, zb - 0.22], length: 5, cold: true, normal: -1 });
    glyphBand(K, { axis: "z", at: [-4.28, 2.2, 5], length: 7, normal: 1 });
    motes(K, { at: [0, 2.0, 7], spread: [3.4, 1.2, 3.4], count: 26, cold: true });

    // warm fill near the camera so the near half of the room is legible too
    cageLamp(K, -4.2, 3.0, 1.8, { power: 22, range: 17, arm: 0.5 });
    cageLamp(K, 4.2, 3.0, 4.4, { power: 19, range: 16, arm: -0.5 });
    cageLamp(K, -4.2, 3.0, 7.6, { power: 15, range: 15, arm: 0.5 });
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
    // The city is the same building material as the Mortuary, just louder:
    // pipework strung between the houses, cables across the street, signage
    // burning in a script you cannot read, and something adrift above it all.
    for (let i = 0; i < 4; i++) {
      const z = 4 + i * 5.5;
      cables(K, [-5.4, 6.2 + (i % 2), z], [5.4, 6.0 + (i % 2), z], { n: 3, sag: 0.9 });
    }
    pipe(K, [-5.3, 2.4, 3], [-5.3, 2.4, 21], 0.12, K.mat.rust);
    pipe(K, [5.3, 3.0, 5], [5.3, 3.0, 23], 0.1, K.mat.rust);
    for (const z of [7.5, 14.0, 19.5]) valve(K, -5.3, 2.4, z, 0.24);
    vent(K, 5.5, 1.2, 9.0, { w: 1.0, h: 0.7, axis: "z", normal: -1 });

    glyphBand(K, { axis: "z", at: [-5.46, 4.6, 9], length: 5, normal: 1 });
    glyphBand(K, { axis: "z", at: [5.46, 5.2, 15], length: 4, cold: true, normal: -1 });
    glyphBand(K, { axis: "x", at: [0, 3.2, -3.08], length: 3.4, cold: true, normal: 1 });  // over the door you left by

    suspended(K, 2.2, 5.4, 12.0, { r: 0.5 });
    motes(K, { at: [0, 3.0, 12], spread: [5, 2.4, 9], count: 40 });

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
