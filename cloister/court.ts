import * as T from 'three'
import { batch, v, turn, mesh, rod } from './architecture.ts'

// The low walk continues past the frame. Only draw joints here and there.
export function courtyard(scene: T.Scene) {
  const masonry = new T.Group(),
    floor = -0.344,
    tau = Math.PI * 2
  const salt = '#e4e1d8',
    stone = '#a7b0ad',
    dark = '#48575b'
  let seed = 7419
  const dice = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const circle = (x: number, y: number, z: number, r: number, a: number) =>
    v(x + r * Math.cos(a), y, z + r * Math.sin(a))
  const ground = mesh(masonry, new T.CircleGeometry(82, 80), '#faf7ed', 0, floor, 0)
  ground.rotation.x = -Math.PI / 2
  const tracks: number[] = [],
    colors: number[] = []
  function mark(a: T.Vector3, b: T.Vector3, k: number) {
    tracks.push(...a.toArray(), ...b.toArray())
    for (const x of [k, k + 0.1 * dice()]) colors.push(x * 0.96, x, x)
  }
  function scratch(x: number, z: number, x2: number, z2: number, tone: number) {
    mark(v(x, floor + 0.004, z), v(x2, floor + 0.004, z2), tone)
  }
  for (let j = -11; j < 12; j++) {
    const z = j * 1.23 + 0.18
    for (let i = -6; i < 5; i++) {
      const x = i * 1.91 + (j % 2) * 0.9
      if (dice() < 0.73)
        scratch(x - 0.13, z, x + 0.37 + 1.69 * dice(), z + 0.016 * dice(), 0.23 + dice() * 0.32)
      if (dice() < 0.46)
        scratch(x, z - 0.04, x + 0.028 * dice(), z + 0.32 + 1.06 * dice(), 0.26 + 0.29 * dice())
      if (dice() < 0.44)
        for (let m = 0; m < 11; m++) {
          const off = 0.026 * m + 0.016 * dice()
          scratch(
            x + off,
            z + 0.025 * dice(),
            x + off + 0.14 * dice(),
            z + 0.024 + dice() * 0.09,
            0.19 + 0.26 * dice(),
          )
        }
    }
  }
  function foot(x: number, z: number, r: number) {
    for (let i = 0; i < 85; i++) {
      const d = r * (dice() * 2 - 1),
        w = Math.sqrt(r * r - d * d)
      scratch(
        x - w - 0.12 * dice(),
        z + d,
        x + w + 0.14 + dice() * 0.52,
        z + d + 0.05,
        0.05 + dice() * 0.36,
      )
    }
  }
  for (const [x, z] of [
    [-5.4, -2.03],
    [-3.9, -5.47],
    [-2.4, -8.91],
    [-4.2, 9.84],
    [-4.92, 5.03],
  ]) {
    turn(
      masonry,
      z < -5.5 || x < -5.58 ? salt : stone,
      x,
      floor,
      z,
      [
        [0.4, 0],
        [0.4, 0.08],
        [0.31, 0.1],
        [0.28, 0.23],
        [0.27, 0.26],
        [0.19, 0.29],
      ],
      10,
    )
    foot(x, z, 0.36)
    // Broken, slanting washes at the base of each pier. They lose pressure
    // towards the open court, leaving the far paving almost white.
    const count = 80
    for (let i = 0; i < count; i++) {
      const u = i / count,
        side = (u - 0.5) * 0.48
      const len = 1.04 + 0.46 * dice() + Math.sin(u * 3.14) * 0.91
      scratch(x - side, z + side, x - side + len, z + side + len * 0.71, 0.21 + 0.33 * dice())
    }
  }
  // Rounded stone throat under the first steps, set into the same paving.
  turn(
    masonry,
    salt,
    1.94,
    floor,
    0.022,
    [
      [1.21, 0],
      [1.21, 0.21],
      [1.18, 0.24],
      [1.15, 0.26],
      [0, 0.26],
    ],
    36,
  )

  const x = -4.11,
    z = -3.28
  const around = (r: number, h: number, a: number) => circle(x, h + floor, z, r, a)
  foot(x, z, 1.12)
  turn(
    masonry,
    salt,
    x,
    floor,
    z,
    [
      [1.17, 0],
      [1.17, 0.064],
      [1.14, 0.085],
      [1.04, 0.085],
      [1, 0.11],
      [0.98, 0.23],
      [1.032, 0.242],
      [1.03, 0.29],
      [1.018, 0.3],
      [0.9, 0.3],
      [0.89, 0.21],
    ],
    32,
  )
  turn(
    masonry,
    '#c9cfca',
    x,
    floor,
    z,
    [
      [0.324, 0.18],
      [0.324, 0.28],
      [0.215, 0.31],
      [0.146, 0.4],
      [0.111, 0.49],
      [0.11, 0.57],
      [0.144, 0.58],
      [0.135, 0.65],
      [0.085, 0.72],
      [0.073, 1.01],
      [0.125, 1.08],
      [0.225, 1.14],
      [0.344, 1.18],
      [0.43, 1.257],
      [0.45, 1.292],
      [0.45, 1.32],
      [0.425, 1.32],
      [0.387, 1.253],
      [0, 1.253],
    ],
    24,
  )
  turn(
    masonry,
    salt,
    x,
    floor,
    z,
    [
      [0.09, 1.25],
      [0.085, 1.39],
      [0.064, 1.45],
      [0.105, 1.5],
      [0.042, 1.63],
      [0.015, 1.72],
      [0, 1.73],
    ],
    10,
  )
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24
    rod(masonry, salt, around(0.129, 1.085, a), around(0.435, 1.27, a), 0.011, 0.017, 5)
    mark(around(0.9, 0.302, a), around(1.045, 0.301, a), 0.09)
  }
  const lake = mesh(masonry, new T.CircleGeometry(0.91, 54), dark, x, floor + 0.239, z)
  lake.rotation.x = -Math.PI / 2
  for (let j = 0; j < 116; j++) {
    const a = tau * dice(),
      r = 0.34 + 0.54 * dice(),
      p = around(r, 0.245, a)
    mark(p, p.clone().add(v(0.14 * dice(), 0, 0.015)), 0.36 + dice() * 0.46)
  }
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0x34454a }),
    20,
  )
  beads.frustumCulled = false
  scene.add(beads)
  const matrix = new T.Matrix4()
  // One jet overshoots the basin. Its ink, moving drops and impact
  // all use the same landing point described to the incarnation.
  const drops: ((u: number, offset?: number) => T.Vector3)[] = []
  const pebble = around(1.35, 0.035, 0.13)
  const rock = mesh(masonry, new T.DodecahedronGeometry(0.128), dark, pebble.x, pebble.y, pebble.z)
  rock.scale.set(1.1, 0.36, 0.8)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.13
    const point = (u: number, offset = 0) =>
      around(
        0.444 + (i === 0 ? 0.906 : 0.295) * u,
        1.314 - (i === 0 ? 1.23 : 1.07) * u * u,
        a + offset,
      )
    for (let j = 0; j < 16; j++) {
      const t = j / 16
      if (j < 15) {
        const p = point(t),
          q = point(t + 0.058)
        mark(p, q, 0.034 + 0.07 * dice())
        mark(p.clone().add(v(0.011, 0, 0.005)), q.clone().add(v(0.011, 0, 0.005)), 0.089)
      }
    }
    drops.push(point)
  }
  const rain = new T.BufferGeometry()
  const data = new T.BufferAttribute(new Float32Array(5 * (9 + 17) * 6), 3)
  rain.setAttribute('position', data)
  const threads = new T.LineSegments(rain, new T.LineBasicMaterial({ color: 0xffffff }))
  threads.frustumCulled = false
  scene.add(threads)
  function water(t: number) {
    let idx = 0
    function segment(a: T.Vector3, b: T.Vector3) {
      data.setXYZ(idx++, a.x, a.y, a.z)
      data.setXYZ(idx++, b.x, b.y, b.z)
    }
    let drop = 0
    for (const [i, point] of drops.entries()) {
      const a = (i * tau) / 5 + 0.13
      for (let j = 0; j < 4; j++) {
        const u = (a + 2.08 * t + j * 0.25) % 1
        const size = 0.012 + 0.007 * Math.cos(a * 9 + j)
        const pt = point(u, 0.048 * Math.cos(3 * a + j))
        matrix.makeScale(size, size * (1 + 2.4 * u), size).setPosition(pt)
        beads.setMatrixAt(drop++, matrix)
      }
      for (let j = 0; j < 9; j++) {
        const u = (j / 9 + t * 1.94 + a) % 1
        const path = (s: number) => point(s, 0.022 * Math.sin(j * 17 + a))
        segment(path(u), path(Math.min(1, u + 0.021)))
      }
      const hit = point(1),
        wave = (t * 1.06 + a) % 1
      const ripple = (j: number) =>
        circle(hit.x, hit.y, hit.z, 0.016 + wave * (i === 0 ? 0.052 : 0.141), (tau * j) / 17)
      for (let j = 0; j < 17; j++) segment(ripple(j), ripple(j + (wave > 0.7 ? 0.46 : 1)))
    }
    beads.instanceMatrix.needsUpdate = true
    data.needsUpdate = true
  }

  batch(scene, masonry, false)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(tracks, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
      }),
    ),
  )
  const breeze = rushes(scene, dice, floor)
  return (t: number) => {
    water(t)
    breeze(t)
  }
}

// Seed heads share the bend of their own stem. The gust moves from one
// seam to the next. Bend is zero at the root, even on the tallest culms.
function rushes(scene: T.Scene, rand: () => number, floor: number) {
  const pos: number[] = [],
    attributes: number[] = [],
    col: number[] = []
  function sprig(x: number, z: number, height: number, count: number) {
    for (let i = 0; i < count; i++) {
      const seed = i % 7 === 0
      const h = height * (seed ? 0.81 + rand() * 0.52 : 0.21 + rand() * 0.59)
      const a = rand() * 6.28
      const origin = v(x + (rand() - 0.5) * 0.63 * height, floor, z + (rand() - 0.5) * 0.3 * height)
      const lean = v(Math.cos(a), 0, Math.sin(a)).multiplyScalar((seed ? 0.35 : 0.93) * rand() * h)
      const phase = rand() * 6.28,
        strength = (0.64 + 0.65 * rand()) * h
      const on = (u: number) =>
        origin
          .clone()
          .addScaledVector(lean, u * u)
          .add(v(-h * u * 0.067, h * u * (1 - (seed ? 0.035 : 0.39) * u * u), 0))
      const shade = 0.049 + 0.34 * rand() ** 2
      function push(p: T.Vector3, t: number) {
        pos.push(...p.toArray())
        attributes.push(t * t * strength, phase, x + 0.23 * z)
        col.push(shade * 0.84, shade, shade * 1.02)
      }
      function line(p: T.Vector3, q: T.Vector3, u: number, w: number, start: number, end: number) {
        const left = z > 3 ? v(0.44, 0, 0.9) : v(0.71, 0, -0.71)
        const a = p.clone().addScaledVector(left, -start),
          b = p.clone().addScaledVector(left, start)
        const c = q.clone().addScaledVector(left, -end),
          d = q.clone().addScaledVector(left, end)
        push(a, u)
        push(b, u)
        push(c, w)
        push(c, w)
        push(b, u)
        push(d, w)
      }
      const width = (seed ? 0.009 : 0.009 + rand() * 0.017) * height
      for (let k = 0; k < 6; k++) {
        const u = k / 6,
          w = (k + 1) / 6
        line(on(u), on(w), u, w, width * (1 - 0.8 * u * u), width * (1 - (seed ? 0.5 : 1) * w * w))
      }
      if (seed) {
        for (let k = 0; k < 11; k++) {
          const t = 0.81 + k * 0.016
          const p = on(t),
            q = on(t + 0.068).addScaledVector(v(k % 2 ? -1 : 1, 0, 0.37), h * 0.036 * (1 - k / 17))
          line(p, q, t, t + 0.068, 0.014 * height, 0.0002)
        }
      }
    }
  }
  for (const [x, z, h, n] of [
    [-4.91, -1.88, 0.74, 55],
    [-4.38, -1.92, 0.33, 27],
    [-4.64, -4.3, 0.55, 22],
    [-3.92, -5.49, 0.41, 28],
    [-4.23, -5.5, 0.24, 12],
    [-2.21, -8.42, 0.48, 31],
    [-3.31, -2.45, 0.27, 17],
    [-6.18, 1.45, 0.77, 62],
    [-4.04, 8.27, 0.83, 42],
    [-4.45, 7.68, 0.37, 25],
    [-5.99, 6.84, 0.35, 15],
    [-5.1, 4.31, 0.82, 40],
    [-2.82, -0.26, 0.27, 18],
  ])
    sprig(x, z, h, n)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('wind', new T.Float32BufferAttribute(attributes, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  const time = { value: 0 }
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader =
      'attribute vec3 wind; uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   float t=time+wind.z*.32;
   float gust=pow(.5+.5*sin(t*1.19+.52*sin(t*.85)),2.);
   float flex=.078*sin(t*2.5+wind.y*.32)+.24*gust+.032*sin(t*6.2+wind.y)*gust;
   transformed+=wind.x*vec3(-flex,-.55*flex*flex,.22*flex);
  `,
      )
  }
  scene.add(new T.Mesh(g, material))
  return (t: number) => {
    time.value = t
  }
}
