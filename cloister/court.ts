import * as T from 'three'
import { floor, fountain, jetAngle } from './places.ts'
import { batch, v, turn, mesh, carve, bulb, ink } from './architecture.ts'
import { flat, plateColor } from './drawing.ts'

const tau = Math.PI * 2
const stone = '#d9d9d9'
const chalk = '#ffffff'

export function courtyard(scene: T.Scene) {
  const group = new T.Group()
  // Leave the high horizon open. The tiled walk ends in white sky.
  const ground = mesh(group, new T.CircleGeometry(11, 80), '#e1e1e1', 0, floor, 0)
  ground.material = ink('#e1e1e1', 'paving')
  ground.rotation.x = -Math.PI / 2
  const { x, z } = fountain
  const around = (r: number, h: number, a: number) =>
    v(x + r * Math.cos(a), h + floor, z + r * Math.sin(a))
  turn(
    group,
    chalk,
    x,
    floor,
    z,
    [
      [1.12, -0.06],
      [1.15, 0.07],
      [1.05, 0.11],
      [1.005, 0.18],
      [1.06, 0.23],
      [1.06, 0.29],
      [1.01, 0.32],
      [0.9, 0.32],
      [0.88, 0.175],
      [0, 0.16],
    ],
    44,
  )
  const pool = mesh(group, new T.CircleGeometry(0.91, 42), stone, x, floor + 0.242, z)
  pool.material = flat('water', 0.21)
  pool.rotation.x = -Math.PI / 2

  // A hollow crown, open to the sky. The four shorter streams fall back
  // into the pool. One thread slips past the lip and strikes the pebble.
  turn(
    group,
    stone,
    x,
    floor,
    z,
    [
      [0.38, 0.205],
      [0.38, 0.31],
      [0.27, 0.38],
      [0.126, 0.52],
      [0.12, 0.92],
      [0.216, 1.075],
      [0.324, 1.15],
      [0.438, 1.24],
      [0.45, 1.32],
      [0.404, 1.34],
      [0.37, 1.29],
      [0, 1.29],
    ],
    28,
  )
  for (let j = 0; j < 5; j++) {
    const a = jetAngle + (tau * (j + 0.5)) / 5
    const joint = (r: number, h: number, w: number): [number, number, number, number] => {
      const pt = around(r, h, a)
      return [pt.x, pt.y, pt.z, w]
    }
    carve(
      group,
      chalk,
      [
        joint(0.154, 0.27, 0.12),
        joint(0.216, 0.54, 0.082),
        joint(0.167, 0.82, 0.06),
        joint(0.241, 1.07, 0.083),
        joint(0.384, 1.19, 0.12),
        joint(0.474, 1.39, 0.071),
        joint(0.45, 1.638, 0.009),
      ],
      1,
      9,
    )
  }
  const drop = bulb(group, chalk, x, floor + 1.44, z, 0.104, 0.23, 0.104)
  drop.material = flat('water', 0.35)
  const rills = rushes(scene)
  batch(scene, group, true)
  let blocked = true
  const drops = Array.from({ length: 5 }, (_, i) => (u: number, offset = 0) => {
    const a = (i * tau) / 5 + jetAngle
    return around(
      0.444 + (i === 0 ? 0.906 : 0.295) * u,
      1.314 - (i === 0 ? (blocked ? 1.23 : 1.31) : 1.07) * u * u,
      a + offset,
    )
  })
  const beads = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), flat('water', 0.21), 20)
  beads.frustumCulled = false
  scene.add(beads)
  const matrix = new T.Matrix4()
  const rain = new T.BufferGeometry()
  const geometry = new T.BufferAttribute(new Float32Array(5 * (16 + 17) * 6), 3)
  rain.setAttribute('position', geometry)
  const threads = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({ color: plateColor('water', 0.98) }),
  )
  threads.frustumCulled = false
  scene.add(threads)
  const jets = drops.map((point) => {
    const stream = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, j) => point(j / 12))),
        24,
        0.022,
        6,
      ),
      flat('water', 0.44),
    )
    scene.add(stream)
    return stream
  })
  return (t: number, onStone: boolean) => {
    if (blocked !== onStone) {
      blocked = onStone
      jets[0].scale.y = (blocked ? 1.23 : 1.31) / 1.23
      jets[0].position.y = (1.314 + floor) * (1 - jets[0].scale.y)
    }
    let index = 0,
      bead = 0
    function line(p: T.Vector3, q: T.Vector3) {
      geometry.setXYZ(index++, p.x, p.y, p.z)
      geometry.setXYZ(index++, q.x, q.y, q.z)
    }
    for (const [i, point] of drops.entries()) {
      const a = (i * tau) / 5 + jetAngle
      for (let j = 0; j < 4; j++) {
        const u = (a + 2.08 * t + j * 0.25) % 1
        const r = 0.02 + 0.008 * Math.cos(a * 9 + j)
        matrix.makeScale(r, r * (1 + 2.4 * u), r).setPosition(point(u, 0.046 * Math.cos(3 * a + j)))
        beads.setMatrixAt(bead++, matrix)
      }
      for (let j = 0; j < 16; j++) {
        const u = (j / 16 + t * 1.94 + a) % 1
        const path = (s: number) => point(s, 0.032 * Math.sin(j * 17 + a))
        line(path(u), path(Math.min(1, u + 0.048)))
      }
      const p = point(1),
        wave = (t * 1.06 + a) % 1
      const at = (k: number) => {
        const r = 0.026 + wave * (i === 0 ? 0.093 : 0.174),
          a = (k * tau) / 17
        return v(p.x + r * Math.cos(a), p.y + 0.005, p.z + r * Math.sin(a))
      }
      for (let j = 0; j < 17; j++) line(at(j), at(j + (wave > 0.7 ? 0.4 : 1)))
    }
    beads.instanceMatrix.needsUpdate = true
    geometry.needsUpdate = true
    rills(t)
  }
}

// Small clusters of thick reeds bend as one at the foot of the pillars.
function rushes(scene: T.Scene) {
  const tufts: T.Group[] = []
  for (const [x, z, size] of [
    [-4.97, -1.91, 0.78],
    [-4.31, -2.24, 0.41],
    [-3.9, -5.34, 0.48],
    [-5.3, 4.3, 0.68],
    [2.98, 6.45, 0.51],
    [-4.16, 6.2, 0.78],
  ]) {
    const tuft = new T.Group()
    tuft.position.set(x, floor, z)
    scene.add(tuft)
    for (let j = 0; j < 9; j++) {
      const dx = Math.sin(j * 23 + 0.37) * 0.25,
        dz = Math.cos(j * 3 + 0.4) * 0.17
      const h = 0.43 + 0.53 * Math.sin(j * 1.37 + 1) ** 2
      const w = 0.027 + 0.027 * Math.sin(j * 17) ** 2
      carve(
        tuft,
        '#727272',
        [
          [dx * 0.41, 0, dz, w * 0.56],
          [dx * 0.88, h * 0.62, dz, w],
          [dx * 1.8, h, dz + dx, 0.001],
        ],
        0.5,
        6,
      )
    }
    tuft.scale.setScalar(size)
    tufts.push(tuft)
  }
  return (t: number) =>
    tufts.forEach(
      (tuft, i) => (tuft.rotation.z = 0.094 * Math.sin(t * 1.36 + i) + 0.04 * Math.sin(t * 2.35)),
    )
}
