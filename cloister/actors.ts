import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import horseUrl from './horse.glb?url'
import { mesh, rod, turn, bulb, v, ink } from './architecture.ts'
import type { Place } from './world.ts'

const gold = '#ceb580',
  bronze = '#593e28',
  red = '#e32b1e',
  blue = '#415458',
  bone = '#d3b699',
  dark = '#192834'
function ring(p: T.Object3D, r: number, th: number, c: string, x: number, y: number, z: number) {
  const hoop = mesh(p, new T.TorusGeometry(r, th, 9, 44), c, x, y, z)

  return hoop
}
function band(parent: T.Group, radius: number, y: number, width: number, tilt: number) {
  const spool = turn(
    parent,
    red,
    0,
    y,
    0,
    [
      [radius - 0.006, -width],
      [radius, -width],
      [radius + 0.002, 0],
      [radius, width],
      [radius - 0.006, width],
    ],
    48,
  )
  spool.material = ink(red, 'linen')
  spool.rotation.z = tilt
  for (const d of [-1, 1]) {
    const hem = ring(spool, radius + 0.001, 0.0013, '#912822', 0, d * (width - 0.004), 0)
    hem.rotation.x = Math.PI / 2
  }
  return spool
}

export async function witness(scene: T.Scene) {
  const rig = new T.Group()
  rig.position.set(0, 1.89, 2.31)
  scene.add(rig)
  const skull = (await new GLTFLoader().loadAsync(horseUrl)).scene
  skull.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.layers.set(1)
      o.material = ink('#fff9ed', 'bone', !!o.geometry.attributes.color)
      o.castShadow = o.receiveShadow = true
    }
  })
  skull.rotation.y = Math.PI - 0.62
  skull.position.set(0, -0.33, -0.27)
  rig.add(skull)
  const jaw = skull.getObjectByName('Mandible')!
  const chime = new T.Group()
  chime.position.set(-0.37, -0.244, -1.023)
  rig.add(chime)
  const shoulder = v(0.04, -0.217, -0.375)
  rod(rig, bronze, shoulder, chime.position, 0.011).layers.set(1)
  const fitting = v(0.176, -0.308, -0.596)
  rod(rig, bronze, fitting, chime.position, 0.005).layers.set(1)
  for (const anchor of [shoulder, fitting]) {
    for (const u of [0.78, 0.81, 0.84, 0.97]) {
      const centre = anchor.clone().lerp(chime.position, u)
      const dir = anchor.clone().sub(chime.position).normalize()
      const crimp = rod(
        rig,
        gold,
        centre.clone().addScaledVector(dir, -0.005),
        centre.clone().addScaledVector(dir, 0.005),
        0.012,
      )
      crimp.layers.set(1)
    }
  }
  ring(chime, 0.03, 0.007, gold, 0, -0.021, 0)
  turn(
    chime,
    gold,
    0,
    -0.054,
    0,
    [
      [0.007, 0],
      [0.044, -0.01],
      [0.057, -0.04],
      [0.066, -0.09],
      [0.09, -0.12],
      [0.092, -0.136],
      [0.084, -0.136],
      [0.06, -0.102],
      [0.009, -0.014],
    ],
    64,
  ).material = ink(gold, 'brass')
  for (const [r, y] of [
    [0.052, -0.087],
    [0.055, -0.095],
    [0.06, -0.113],
    [0.074, -0.156],
    [0.091, -0.181],
  ])
    ring(chime, r, 0.0028, bronze, 0, y, 0).rotation.x = Math.PI / 2
  for (let j = 0; j < 30; j++) {
    const a = (j * Math.PI) / 15
    const at = (r: number, h: number) => v(r * Math.cos(a), h, r * Math.sin(a))
    rod(chime, bronze, at(0.064, -0.124), at(0.068, -0.143), 0.0007, 0.0022, 5)
  }
  ring(chime, 0.09, 0.002, gold, 0, -0.19, 0).rotation.x = Math.PI / 2
  const clapper = bulb(chime, bronze, 0, -0.202, 0, 0.024, 0.025, 0.024)
  const wrap = new T.Group()
  chime.add(wrap)
  band(wrap, 0.093, -0.176, 0.026, 0.055)
  band(wrap, 0.099, -0.186, 0.027, -0.104)
  band(wrap, 0.107, -0.195, 0.024, 0.08)
  for (const d of [-1, 1]) {
    const end = mesh(wrap, new T.PlaneGeometry(0.047, 0.127, 6, 12), red, -0.103, -0.235, 0.033 * d)
    end.material = ink(red, 'linen')
    end.rotation.set(0.21 * d, 0.92, -0.29)
  }
  // In the eye view show the nearby suspension cord without occluding the lens with bone.
  rod(rig, bronze, v(-0.97, 1.041, 0.2595), chime.position, 0.006).layers.set(2)
  return { skull, rig, chime, wrap, jaw, clapper }
}

// A draped placeholder with just one exposed forearm. Hand poses share the cloth anchor.
export function incarnation(scene: T.Scene) {
  const actor = new T.Group()
  scene.add(actor)
  const fabric = '#344342'
  const body = new T.Group()
  actor.add(body)
  // Cut the drape in rings with irregular folds gathered at the neck.
  function drape(c: string, profile: number[][], depth: number) {
    const geo = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      120,
    )
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        y = pos.getY(i)
      const a = Math.atan2(x, z) + 0.18 * y
      const f =
        1 +
        (0.052 * Math.sin(13 * a) + 0.035 * Math.cos(22 * a + 1) + 0.043 * Math.sin(8 * a)) *
          (1.7 - y * 0.6)
      pos.setXYZ(i, x * f, y, z * depth * f)
    }
    geo.computeVertexNormals()
    const m = mesh(body, geo, c, 0.87, 0, 1.4)
    m.material = ink(c, 'linen')
    return m
  }
  drape(
    blue,
    [
      [0.49, 0],
      [0.45, 0.33],
      [0.32, 1.02],
      [0.34, 1.34],
      [0.315, 1.416],
      [0.23, 1.5],
      [0.12, 1.55],
    ],
    0.89,
  )
  const hood = drape(
    fabric,
    [
      [0.363, 1.31],
      [0.37, 1.339],
      [0.306, 1.4],
      [0.24, 1.52],
      [0.21, 1.72],
      [0.18, 1.827],
      [0.137, 1.88],
      [0.07, 1.912],
      [0.001, 1.92],
    ],
    0.96,
  )
  // Rotate about the neck, never expose a face.
  hood.geometry.translate(0, -1.48, 0)
  hood.position.y = 1.48
  const hand = new T.Group()
  actor.add(hand)
  bulb(hand, bone, 0, 0, 0, 0.09, 0.035, 0.065)
  const digits: T.Group[] = []
  for (let i = 0; i < 4; i++) {
    const l = [0.13, 0.153, 0.143, 0.125][i],
      z = (i - 1.5) * 0.029
    rod(hand, bone, v(-0.037, 0.005, z), v(-l + 0.031, -0.004, z * 1.12), 0.018, 0.013)
    const joint = new T.Group()
    joint.position.set(-l + 0.031, -0.004, z * 1.12)
    hand.add(joint)
    digits.push(joint)
    bulb(joint, bone, 0, 0, 0, 0.013, 0.013, 0.013)
    rod(joint, bone, v(), v(-0.031, -0.035, 0), 0.013, 0.011)
    bulb(joint, bone, -0.031, -0.035, 0, 0.011, 0.011, 0.011)
  }
  rod(hand, bone, v(0.014, 0, 0.042), v(-0.052, -0.038, 0.081), 0.025, 0.014)
  bulb(hand, bone, -0.052, -0.038, 0.081, 0.014, 0.014, 0.014)
  const cuff = new T.Group()
  hand.add(cuff)
  rod(hand, bone, v(0.05, 0, 0), v(0.342, 0, 0), 0.047, 0.081, 20)
  for (let i = 0; i < 7; i++) {
    ring(hand, 0.0515 + i * 0.00279, 0.0023, dark, 0.09 + i * 0.024, 0, 0).rotation.y = 1.57
    if (i % 2)
      ring(hand, 0.0526 + i * 0.00279, 0.0015, dark, 0.099 + i * 0.024, 0, 0).rotation.y = 1.57
  }
  cuff.position.x = 0.155
  cuff.rotation.z = -Math.PI / 2
  band(cuff, 0.068, -0.022, 0.032, -0.12)
  band(cuff, 0.073, 0.014, 0.033, 0.1)
  band(cuff, 0.076, 0.032, 0.018, -0.07)
  const sleeve = rod(actor, blue, v(0, 0, 0), v(0, 1, 0), 0.119, 0.183, 16)
  const upper = rod(actor, fabric, v(0, 0, 0), v(0, 1, 0), 0.153, 0.18, 16)
  const to = (o: T.Object3D, a: T.Vector3, b: T.Vector3) => {
    o.position.lerpVectors(a, b, 0.5)
    o.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())
    o.scale.y = a.distanceTo(b)
  }
  const cloth = new T.Group()
  scene.add(cloth)
  sleeve.material = ink(blue, 'linen')
  upper.material = ink(fabric, 'linen')
  // The strip rises into loose corrugations where the fingers gather it.
  const textile = new T.PlaneGeometry(0.57, 0.19, 48, 32)
  const strip = mesh(cloth, textile, red)
  strip.material = ink(red, 'linen')
  const points = textile.attributes.position
  // Two running seams follow the cloth mesh as it gathers.
  const stitches = new T.BufferGeometry()
  const stitchPoints = new T.BufferAttribute(new Float32Array(2 * 24 * 2 * 3), 3)
  stitches.setAttribute('position', stitchPoints)
  const seam = new T.LineSegments(stitches, new T.LineBasicMaterial({ color: '#eba589' }))
  cloth.add(seam)
  function fold(k: number, time: number) {
    const gust = (0.5 + 0.5 * Math.sin(time * 1.19 + 0.52 * Math.sin(time * 0.85))) ** 3
    for (let i = 0; i < points.count; i++) {
      const u = textile.attributes.uv.getX(i),
        w = textile.attributes.uv.getY(i)
      const crease =
        Math.sin(22 * w + 2 * u) + 0.55 * Math.sin(42 * w - u) + 0.4 * Math.sin(8 * u + 6 * w)
      const corner = (1 - u) ** 3 * (0.35 + 0.65 * w)
      const flutter =
        corner *
        (0.024 + 0.018 * Math.sin(5.8 * time + 3 * w - 8 * u) + 0.005 * Math.cos(time * 10 + 6 * w))
      const fall = Math.abs(u - 0.72)
      points.setXYZ(
        i,
        (u - 0.5) * 0.57 - 0.13 * k,
        0.01 + gust * flutter + (0.005 + 0.012 * k) * crease - k * fall * fall * 0.42,
        (w - 0.5) * 0.19 * (1 - 0.59 * k) + 0.009 * Math.sin(7 * u),
      )
    }
    let index = 0
    for (const row of [1, 31])
      for (let j = 0; j < 48; j++) {
        const pt = row * 49 + j
        stitchPoints.setXYZ(index++, points.getX(pt), points.getY(pt) + 0.001, points.getZ(pt))
      }
    stitchPoints.needsUpdate = true
    stitches.computeBoundingSphere()
    points.needsUpdate = true
    textile.computeVertexNormals()
    textile.computeBoundingSphere()
  }
  // The contact point doubles as the animation target.
  const where: Record<Place, T.Vector3> = {
    bench: v(0.29, 0.839, 0.625),
    hand: v(0.15, 1.166, 1.164),
    wrist: v(0.064, 1.215, 1.255),
    bell: v(-0.198, 1.476, 1.284),
  }
  const table = v(0.112, 0.757, 0.625)
  hand.position.copy(where.bench)
  const origin = hand.position.clone()
  let since = -5,
    from: Place = 'bench',
    dest: Place = 'bench'
  function move(t: number, next: Place) {
    origin.copy(hand.position)
    from = dest
    dest = next
    since = t
  }
  function draw(t: number, wrap: T.Group, time: number) {
    const u = T.MathUtils.clamp((t - since) / 0.65, 0, 1)
    const k = u * u * (3 - 2 * u)
    hand.position.lerpVectors(origin, where[dest], k)
    hand.position.y += 0.085 * Math.sin(k * Math.PI)
    const reach = T.MathUtils.clamp((hand.position.z - 1.1) / 0.46, 0, 1)
    const bend = T.MathUtils.clamp((1.09 - hand.position.y) / 0.24, 0, 1)
    body.position.set(-0.083 * reach - 0.028 * bend, -0.046 * bend, -0.08 * bend)
    const elbow = v(0.74, 1.025, 1.2).add(body.position)
    elbow.lerp(hand.position, 0.285)
    const arm = elbow.clone().sub(hand.position).normalize()
    hand.quaternion.setFromUnitVectors(v(1, 0, 0), arm)
    const joint = hand.position.clone().addScaledVector(arm, 0.306)
    to(sleeve, joint, elbow)
    to(upper, elbow, v(0.84, 1.371, 1.32).add(body.position))
    hood.rotation.z = 0.29 - 0.17 * Math.min(1, (hand.position.y - 0.84) * 2)
    const loc = (dest === 'bell' || dest === 'wrist') && k < 0.87 ? 'hand' : dest
    wrap.visible = loc === 'bell'
    cuff.visible = loc === 'wrist'
    cloth.visible = !wrap.visible && !cuff.visible
    const held = hand.position.clone().add(v(-0.072, -0.047, 0))
    cloth.position.copy(held)
    let pickup = 1
    if (dest === 'bench' || from === 'bench') {
      pickup = dest === 'bench' ? 1 - k : k
      cloth.position.lerp(table, 1 - pickup)
    }
    const grip = cloth.visible ? pickup : 0
    digits.forEach((digit, i) => (digit.rotation.z = grip * (1.17 - i * 0.09)))
    fold(pickup, time)
    cloth.rotation.z = 0.36 * pickup
    cloth.scale.set(1 - 0.42 * pickup, 1, 1)
    return u >= 1
  }
  return { move, draw }
}
