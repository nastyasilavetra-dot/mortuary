import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import horseUrl from './horse.glb?url'
import { mesh, rod, turn, bulb, v, ink } from './architecture.ts'
import type { Place } from './world.ts'

const gold = '#ffb747',
  bronze = '#804728',
  red = '#fe3524',
  blue = '#213f83',
  bone = '#ffe6cc',
  dark = '#192834'
function ring(p: T.Object3D, r: number, th: number, c: string, x: number, y: number, z: number) {
  return mesh(p, new T.TorusGeometry(r, th, 7, 32), c, x, y, z)
}
export async function witness(scene: T.Scene) {
  const rig = new T.Group()
  rig.position.set(0, 1.89, 2.31)
  scene.add(rig)
  const skull = (await new GLTFLoader().loadAsync(horseUrl)).scene
  skull.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.layers.set(1)
      o.material = ink('#fff7eb', !!o.geometry.attributes.color)
      o.castShadow = o.receiveShadow = true
    }
  })
  skull.rotation.y = Math.PI
  skull.position.set(0, -0.33, -0.27)
  rig.add(skull)
  const jaw = skull.getObjectByName('Mandible')!
  const chime = new T.Group()
  chime.position.set(-0.314, -0.33, -0.675)
  rig.add(chime)
  const shoulder = v(-0.114, -0.186, -0.27)
  rod(rig, bronze, shoulder, chime.position, 0.011).layers.set(1)
  rod(rig, gold, v(-0.06, -0.362, -0.65), chime.position, 0.009).layers.set(1)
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
    32,
  )
  for (const [r, y] of [
    [0.06, -0.113],
    [0.074, -0.156],
    [0.091, -0.181],
  ])
    ring(chime, r, 0.005, bronze, 0, y, 0).rotation.x = Math.PI / 2
  const clapper = bulb(chime, bronze, 0, -0.202, 0, 0.024, 0.025, 0.024)
  const wrap = new T.Group()
  chime.add(wrap)
  for (let i = 0; i < 4; i++)
    ring(wrap, 0.083 + i * 0.004, 0.024, red, 0, -0.145 - i * 0.018, 0).rotation.set(
      1.57,
      0,
      0.09 * i,
    )
  for (const z of [-0.02, 0.02])
    rod(wrap, red, v(-0.08, -0.17, 0), v(-0.127, -0.25, z), 0.028, 0.01)
  // In the eye view show the nearby suspension cord without occluding the lens with bone.
  rod(rig, bronze, v(-0.61, 0.27, -0.51), chime.position, 0.006).layers.set(2)
  return { rig, chime, wrap, jaw, clapper }
}

// A draped placeholder with just one exposed forearm. Hand poses share the cloth anchor.
export function incarnation(scene: T.Scene) {
  const actor = new T.Group()
  scene.add(actor)
  const fabric = '#26385e'
  turn(
    actor,
    blue,
    1.07,
    0,
    0.89,
    [
      [0.41, 0],
      [0.4, 0.06],
      [0.35, 0.6],
      [0.265, 1.02],
      [0.32, 1.31],
      [0.25, 1.5],
      [0.08, 1.53],
    ],
    16,
  )
  for (let i = 0; i < 17; i++) {
    const t = (i * 2 * Math.PI) / 17
    rod(
      actor,
      i % 2 ? fabric : blue,
      v(1.07 + 0.37 * Math.cos(t), 0.04, 0.89 + 0.37 * Math.sin(t)),
      v(1.07 + 0.22 * Math.cos(t), 1.32, 0.89 + 0.22 * Math.sin(t)),
      0.068,
      0.035,
    )
  }
  const hood = new T.Group()
  actor.add(hood)
  hood.position.set(1.05, 1.53, 0.88)
  hood.rotation.y = -1.72
  turn(
    hood,
    fabric,
    0,
    -0.19,
    0,
    [
      [0.35, 0],
      [0.35, 0.04],
      [0.25, 0.19],
      [0.207, 0.39],
      [0.146, 0.51],
      [0.01, 0.58],
    ],
    18,
  )
  bulb(hood, dark, 0, 0.115, 0.165, 0.148, 0.222, 0.095)
  const border = ring(hood, 0.157, 0.014, gold, 0, 0.116, 0.173)
  border.scale.y = 1.38
  border.rotation.x = 0.26
  for (let i = 0; i < 3; i++)
    ring(hood, i * 0.014 + 0.29, 0.007, gold, 0, -0.119 - i * 0.027, 0).rotation.x = 1.57
  const body = new T.Group()
  body.add(...actor.children.slice())
  actor.add(body)
  const hand = new T.Group()
  actor.add(hand)
  bulb(hand, bone, 0, 0, 0, 0.09, 0.035, 0.065)
  for (let i = 0; i < 4; i++) {
    const l = [0.13, 0.153, 0.143, 0.125][i],
      z = (i - 1.5) * 0.029
    rod(hand, bone, v(-0.037, 0.005, z), v(-l + 0.031, -0.004, z * 1.12), 0.018, 0.013)
    rod(hand, bone, v(-l + 0.031, -0.004, z * 1.12), v(-l, -0.039, z * 1.12), 0.013, 0.008)
  }
  rod(hand, bone, v(0.014, 0, 0.042), v(-0.052, -0.038, 0.081), 0.025, 0.014)
  const cuff = new T.Group()
  hand.add(cuff)
  rod(hand, bone, v(0.05, 0, 0), v(0.342, 0, 0), 0.047, 0.081, 20)
  for (let i = 0; i < 7; i++) {
    ring(hand, 0.054 + i * 0.003, 0.0035, dark, 0.09 + i * 0.024, 0, 0).rotation.y = 1.57
    if (i % 2) ring(hand, 0.056 + i * 0.003, 0.002, dark, 0.099 + i * 0.024, 0, 0).rotation.y = 1.57
  }
  for (let i = 0; i < 3; i++)
    ring(cuff, 0.066, 0.018, red, 0.122 + i * 0.028, 0, 0).rotation.y = 1.57
  const sleeve = rod(actor, blue, v(0, 0, 0), v(0, 1, 0), 0.119, 0.183, 16)
  const upper = rod(actor, fabric, v(0, 0, 0), v(0, 1, 0), 0.153, 0.18, 16)
  const to = (o: T.Object3D, a: T.Vector3, b: T.Vector3) => {
    o.position.lerpVectors(a, b, 0.5)
    o.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())
    o.scale.y = a.distanceTo(b)
  }
  const cloth = new T.Group()
  scene.add(cloth)
  const width = 0.235
  for (let i = -6; i <= 6; i++) {
    const f = 0.5 + 0.5 * Math.sin(i * 1.67)
    const a = v(-width, 0.004 + f * 0.018, i * 0.024)
    const b = v(width, 0.008 + 0.012 * f, i * 0.024)
    rod(cloth, i === -5 || i === 5 ? '#ffb55b' : red, a, b, 0.022, 0.022, 7)
  }
  // The contact point doubles as the animation target.
  const where: Record<Place, T.Vector3> = {
    bench: v(0.106, 0.852, 0.235),
    hand: v(0.276, 1.13, 0.858),
    wrist: v(0.205, 1.235, 1.107),
    bell: v(-0.19, 1.394, 1.56),
  }
  const table = v(0.07, 0.773, 0.235)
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
  function draw(t: number, wrap: T.Group) {
    const u = T.MathUtils.clamp((t - since) / 0.65, 0, 1)
    const k = u * u * (3 - 2 * u)
    hand.position.lerpVectors(origin, where[dest], k)
    hand.position.y += 0.085 * Math.sin(k * Math.PI)
    const reach = T.MathUtils.clamp((hand.position.z - 1.1) / 0.46, 0, 1)
    const bend = T.MathUtils.clamp((1.09 - hand.position.y) / 0.24, 0, 1)
    body.position.set(-0.19 - 0.373 * reach - 0.114 * bend, -0.08 * bend, 0.21 * reach)
    const elbow = v(0.888, 1.055, 0.846).add(body.position)
    elbow.lerp(hand.position, 0.285)
    const arm = elbow.clone().sub(hand.position).normalize()
    hand.quaternion.setFromUnitVectors(v(1, 0, 0), arm)
    const joint = hand.position.clone().addScaledVector(arm, 0.306)
    to(sleeve, joint, elbow)
    to(upper, elbow, v(0.891, 1.371, 0.919).add(body.position))
    hood.rotation.x = 0.31 - 0.17 * Math.min(1, (hand.position.y - 0.84) * 2)
    const loc = dest === 'bell' && k < 0.87 ? 'hand' : dest
    wrap.visible = loc === 'bell'
    cuff.visible = loc === 'wrist'
    cloth.visible = !wrap.visible && !cuff.visible
    const held = hand.position.clone().add(v(-0.046, -0.065, 0))
    cloth.position.copy(held)
    let pickup = 1
    if (dest === 'bench' || from === 'bench') {
      pickup = dest === 'bench' ? 1 - k : k
      cloth.position.lerp(table, 1 - pickup)
    }
    cloth.rotation.z = 0.85 * pickup
    cloth.scale.set(1 - 0.42 * pickup, 1, 1 - 0.54 * pickup)
    return u >= 1
  }
  return { move, draw }
}
