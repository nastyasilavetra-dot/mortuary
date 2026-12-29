import * as T from 'three'
import { figure, wind } from './actors.ts'
import { ink, mesh, v } from './architecture.ts'
import {
  bell,
  climb,
  ease,
  flights,
  floorHeight,
  opening,
  route,
  splash,
  stand,
  stones,
  sunPoint,
  table,
} from './places.ts'
import { start, type State, type Site, type Pebble } from './world.ts'
import type { View } from './client.ts'

type Exchange = View['events'][number]
const up = v(0, 1, 0)
const turn = (p: T.Vector3, angle: number) => p.applyAxisAngle(up, angle)
const angle = (a: number, b: number, u: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u
const rest: Record<Site, number> = { bench: -0.46, fountain: -0.37, stairs: -1.38 }
const easeIn = (u: number, from: number, to: number) => ease((u - from) / (to - from))
const reach = (t: number) => easeIn(t, 0.02, 0.4) * (1 - easeIn(t, 0.61, 0.99))

function palm(s: State) {
  const full = s.linen === 'hand' || s.pebble === 'hand'
  if (s.at === 'bench' && !full)
    return s.linen === 'bench' ? v(0.29, 0.851, 0.625) : v(0.46, 0.823, 0.806)
  // Lift what is held just above the near edge, clear of the slab.
  const hand = full
    ? s.at === 'bench'
      ? v(-0.614, 1.272, 0.052)
      : v(-0.578, 1.082, 0.23)
    : v(-0.236, 0.884, 0.395)
  return stand[s.at].clone().add(turn(hand, rest[s.at]))
}
const toGrasp = (point: T.Vector3) => point.clone().add(v(0.078, 0.075, 0.024))
const stoneAt = (position: Pebble, hand: T.Vector3) =>
  position === 'hand' ? hand.clone().add(v(-0.05, -0.056, 0)) : stones[position].clone()

function subjectOf(s: State, e?: Exchange) {
  if (!e?.focus) return
  const hand = palm(s)
  return {
    bell,
    horse: v(0, 1.6, 2.05),
    fountain: splash,
    opening,
    sun: sunPoint,
    stairs: e.code === 'examined' || e.code === 'looked' ? opening : stand.stairs,
    skin: hand,
    bench: table,
    linen: s.linen === 'bench' ? table : s.linen === 'bell' ? bell : hand,
    pebble: stoneAt(s.pebble, hand),
  }[e.focus]
}

// A glance would finish before the witness had read the sentence. Hold the
// head and shoulders on the subject until the next exchange. The settled
// pose comes from the event, so still frames and a reload agree with motion.
function attention(s: State, subject?: T.Vector3, e?: Exchange) {
  const listening = e?.code === 'listened'
  if (!subject || !(listening || e?.code === 'examined' || e?.code === 'looked'))
    return { active: false, body: 0, neck: 0, tilt: 0, ear: 0, lean: 0 }
  const { x, y, z } = subject.clone().sub(stand[s.at])
  const yaw = angle(rest[s.at], Math.atan2(z, -x), 1) - rest[s.at]
  const tilt = Math.atan2(1.7 - y, Math.hypot(x, z))
  const neutral = s.at === 'bench' ? 0.2 : 0.09
  return {
    active: true,
    body: yaw * 0.55,
    neck: T.MathUtils.clamp(yaw * 0.42, -0.96, 0.96),
    tilt: listening ? -0.07 : T.MathUtils.clamp(tilt * 0.79, -0.49, 0.63) - neutral,
    ear: listening ? 0.24 : 0,
    lean: T.MathUtils.smoothstep(-tilt, 0.04, 0.25) * 0.19,
  }
}

// Each exchange is a bounded animation of an already resolved action. Reloads,
// skipped animations and reduced motion evaluate its last frame directly.
function action(before: State, after: State, e?: Exchange) {
  const path = route(before.at, after.at)
  const leaving = e?.code === 'departed'
  const walked = path ? path.seconds + 0.38 : 0
  const duration = leaving
    ? walked + flights * 0.255
    : walked ||
      (e?.code === 'pebble'
        ? 1.42
        : e?.code === 'moved'
          ? before.linen === 'bell' || after.linen === 'bell'
            ? 1.54
            : 1.22
          : e?.code === 'water' || e?.code === 'touched'
            ? 1.34
            : e?.code === 'idle' || e?.code === 'unknown'
              ? 0.48
              : 0.87)
  const subject = subjectOf(before, e)
  const gaze = attention(after, subject, e)
  return { before, after, e, path, walked, duration, leaving, subject, gaze }
}

export function incarnation(scene: T.Scene) {
  const {
    actor,
    body,
    hood,
    robe,
    hand,
    feet,
    upper,
    sleeve,
    joint,
    cuff,
    digits,
    cloth,
    strip,
    fold,
    markSkin,
    to,
  } = figure(scene)
  const rock = mesh(scene, new T.DodecahedronGeometry(0.121), '#3c494e')
  rock.scale.set(1.02, 0.36, 0.8)
  const geometry = robe.geometry
  const vertices = geometry.attributes.position
  const pattern = vertices.clone()
  const damp = ink('#a22219', 'wet')
  const dry = strip.material
  let wet = false
  const ground = new T.Mesh(
    new T.CircleGeometry(1, 36),
    new T.MeshBasicMaterial({
      color: new T.Color(0.53, 1, 1),
      transparent: true,
      premultipliedAlpha: true,
      blending: T.MultiplyBlending,
      depthWrite: false,
    }),
  )
  scene.add(ground)
  ground.castShadow = ground.receiveShadow = false
  ground.rotation.x = -Math.PI / 2
  const shoulder = new T.Vector3()
  let motion = action(start(), start())
  let previousGaze = motion.gaze
  let ended = false
  function cue(
    before: State,
    after: State,
    e: Exchange | undefined,
    marks: string[],
    expired: boolean,
  ) {
    previousGaze = ended ? attention(before) : motion.gaze
    motion = action(before, after, e)
    ended = expired
    markSkin(marks)
    return motion.duration
  }
  function draw(elapsed: number, wrap: T.Group, air: number) {
    const { before, after, path, walked, duration, e, leaving } = motion
    const t = T.MathUtils.clamp(elapsed / duration, 0, 1)
    const u = reach(t)
    const intent = e?.intent
    const picked = e?.code === 'pebble'
    const failed = e?.code === 'unknown' || e?.code === 'refused'
    const travelling = !!path || leaving
    const climbing = leaving && elapsed >= walked
    const travel = climbing
      ? climb((elapsed - walked) / (duration - walked))
      : path?.sample((elapsed - 0.17) / path.seconds)
    const at = travel?.feet ?? stand[after.at]
    const { subject, gaze } = motion
    const settle = travelling ? easeIn(elapsed, 0, 0.32) : easeIn(t, 0, 0.53)
    const follow = (part: 'neck' | 'tilt' | 'ear' | 'lean') =>
      T.MathUtils.lerp(previousGaze[part], gaze[part], settle)
    const initial = rest[before.at] + previousGaze.body
    let facing = angle(initial, rest[after.at] + gaze.body, settle)
    const gait = travel?.stride ?? 0
    const step = travel?.phase ?? 0
    const phase = step * Math.PI
    if (travel) {
      facing = angle(initial, travel.yaw, settle)
      if (!leaving) facing = angle(facing, rest[after.at], easeIn(elapsed, walked - 0.41, walked))
    } else if (subject && e?.focus !== 'skin' && !gaze.active) {
      const direction = Math.atan2(subject.z - at.z, at.x - subject.x)
      facing = angle(facing, direction, u * (failed ? 0.36 : 0.78))
    }
    const exhausted = ended ? easeIn(t, 0.68, 1) : 0
    actor.visible = ground.visible = !(leaving && t === 1)
    body.position.copy(at)
    body.rotation.y = facing
    const local = (p: T.Vector3) => turn(p, facing).add(body.position)
    const bob = gait * 0.037 * Math.sin(phase * 2)
    const sway = gait * 0.041 * Math.cos(phase)
    const breath = (0.007 * Math.sin(1.75 * air) + 0.003 * Math.cos(2.3 * air)) * (1 - exhausted)
    const stance = local(v(0, 0, sway))
    ground.position.copy(at)
    ground.position.y += 0.007
    ground.scale.set(0.54 + 0.074 * gait, 0.39, 1)
    ground.visible &&= !climbing && Math.abs(floorHeight(at.x, at.z) - at.y) < 0.03

    // A planted foot travels backwards relative to the moving pelvis. The free
    // foot comes through under the hem and clears the next stair.
    for (const [i, foot] of feet.entries()) {
      const lead = phase + i * Math.PI
      const lift = Math.max(0, Math.sin(lead)) * gait
      foot.position.x = (0.05 + gait * (climbing ? 0.13 : 0.277)) * Math.cos(lead)
      foot.position.y = (climbing ? 0.157 : 0.092) * lift
      if (climbing) foot.position.y -= (1 - lift) * (step % 1) * 0.094
      foot.rotation.z = 0.21 * lift
    }

    const from = palm(before)
    const end = palm(after)
    let handAt = from.clone().lerp(end, ease(t))
    let curl = 0
    let turnWrist = 0
    const changing = before.linen !== after.linen
    const anchor = before.linen !== 'hand' ? before.linen : after.linen
    const winding = changing && (anchor === 'bell' || anchor === 'wrist')
    const progress = winding ? easeIn(t, 0.3, 0.71) : easeIn(t, 0.38, 0.62)
    const fraction = (place: State['linen']) =>
      (before.linen === place ? 1 - progress : 0) + (after.linen === place ? progress : 0)
    const reachBell = bell.clone().add(v(0.158, 0.024, 0.012))
    if (travelling) {
      const carrying = after.linen === 'hand' || after.pebble === 'hand'
      const walking = local(
        v(
          carrying ? -0.51 : -0.29 + 0.245 * Math.cos(phase),
          (carrying ? 1.07 : 0.87) + 0.052 * Math.cos(phase) + bob,
          0.355 + sway,
        ),
      )
      const stride =
        easeIn(elapsed, 0, 0.34) * (leaving ? 1 : 1 - easeIn(elapsed, duration - 0.36, duration))
      handAt.lerp(walking, stride)
    } else if (changing) {
      const contact =
        anchor === 'bell'
          ? reachBell
          : anchor === 'wrist'
            ? local(v(-0.64, 1.32, 0.207))
            : v(0.29, 0.847, 0.625)
      const approach = easeIn(t, 0, winding ? 0.33 : 0.45)
      const withdraw = easeIn(t, winding ? 0.67 : 0.55, 1)
      handAt = from.lerp(contact, approach).lerp(end, withdraw)
      handAt.y += 0.071 * Math.sin(Math.PI * (approach + withdraw)) * (withdraw > 0 ? -1 : 1)
      if (anchor === 'bell') {
        const a = fraction('bell') * 2 * Math.PI
        handAt.z += 0.128 * u * Math.sin(a)
        handAt.x -= 0.055 * u * (1 - Math.cos(a))
        handAt.y += 0.033 * u * Math.sin(a * 2)
        turnWrist = u * Math.sin(a) * 0.64
      } else if (anchor === 'wrist') turnWrist = -1.91 * u
    } else if (picked) {
      const a = before.pebble === 'hand' ? after.pebble : before.pebble
      const b = after.pebble === 'hand' ? before.pebble : after.pebble
      const aim = stoneAt(a, from).lerp(stoneAt(b, end), easeIn(t, 0.38, 0.61))
      handAt.lerp(toGrasp(aim), u)
      curl = u
    } else if (
      e?.focus &&
      (e.code === 'touched' || intent === 'dip linen' || intent === 'wring linen')
    ) {
      const touch = {
        horse: v(0.419, 1.45, 1.669),
        bench: v(0.34, 0.828, 0.65),
        linen:
          after.linen === 'bell'
            ? reachBell
            : after.linen === 'bench'
              ? v(0.23 - 0.27 * t, 0.823, 0.67)
              : local(v(-0.62, 1.18, 0.11)),
        fountain: splash
          .clone()
          .add(intent === 'dip linen' ? v(0.056, 0.588, -0.022) : v(-0.099, 0.41, -0.017)),
        bell: reachBell,
        pebble: toGrasp(stoneAt(after.pebble, end)),
        skin: local(v(-0.49, 1.38, 0.08)),
        stairs: stones.stairs.clone().add(v(0.035, 0.061, 0)),
      }
      if (!failed && e.focus !== 'opening' && e.focus !== 'sun') {
        handAt.lerp(touch[e.focus], u)
        if (intent === 'drink')
          handAt.lerp(
            local(v(-0.26, 1.625, 0.08)),
            easeIn(t, 0.48, 0.73) * (1 - easeIn(t, 0.79, 1)),
          )
        if (intent === 'wring linen') {
          turnWrist = u * Math.sin(t * 14)
          handAt.y -= 0.146 * u
        }
      }
    } else if (intent === 'point' && subject) {
      const pivot = local(v(-0.09, 1.37, 0.23))
      handAt.lerp(subject.clone().sub(pivot).setLength(0.68).add(pivot), u)
    } else if (e?.code === 'gesture' && (intent === 'wave' || intent === 'gesture')) {
      handAt.lerp(local(v(-0.49, 1.61, 0.34 + Math.sin(t * 17) * 0.19)), u)
      turnWrist = -1.07 * u
    } else if (e?.focus === 'skin') {
      handAt.lerp(local(v(-0.654, 1.427, 0.075)), u)
      turnWrist = -1.14 * u
    } else if (failed) {
      if (e?.focus === 'bell' && after.at === 'bench') handAt.lerp(reachBell, 0.81 * u)
      else handAt.lerp(local(v(-0.55, 1.064, 0.3)), 0.62 * u)
    } else if (e?.code === 'listened') {
      handAt.lerp(local(v(-0.27, 1.589, 0.34)), 0.83 * u)
    }
    handAt.y += breath * (travelling ? 1 : 0.23)
    if (exhausted) {
      const restHand =
        after.at === 'bench' ? v(0.413, 0.824, 0.778) : local(v(-0.379, 0.149, 0.293))
      handAt.lerp(restHand, exhausted)
    }

    // Deform the robe from a rest pattern, keeping the hem on the floor when
    // the hips fold. The head, shoulder and elbow follow the same bend.
    const low = ease((at.y + 0.88 - handAt.y) / 0.72)
    const upward = !travelling && (e?.focus === 'sun' || e?.focus === 'opening')
    const bow =
      !travelling && !upward && (intent === 'bow' || e?.code === 'examined')
        ? u * (intent === 'bow' ? 0.52 : 0.18)
        : 0
    const sink =
      0.66 * low + 0.17 * bow + (after.at === 'bench' ? 0.34 : 0.19) * exhausted - bob - breath
    const preliminary = local(v(-0.064, 1.364 - sink, 0.138))
    const distance = handAt.distanceTo(preliminary)
    const lean = handAt
      .clone()
      .sub(preliminary)
      .setY(0)
      .normalize()
      .multiplyScalar(Math.min(0.48, Math.max(0, distance - 0.837)) + 0.045 * low)
    const foldTo = turn(lean.clone(), -facing)
    foldTo.x -= 0.055 * gait + bow * 0.37 + 0.195 * exhausted + follow('lean')
    foldTo.z += sway
    for (let i = 0; i < vertices.count; i++) {
      const y = pattern.getY(i)
      const k = ease((y - 0.1) / 1.28)
      const skirt = ease((0.89 - y) / 0.721) * gait
      const z = pattern.getZ(i)
      vertices.setXYZ(
        i,
        pattern.getX(i) * (1 + 0.29 * low) +
          foldTo.x * k +
          skirt * (0.126 + z * 0.34 * Math.cos(phase)),
        y - sink * k + skirt * (0.05 - 0.048 * Math.sin(phase) * z),
        z + foldTo.z * k + skirt * 0.049 * Math.cos(phase),
      )
    }
    vertices.needsUpdate = true
    geometry.computeVertexNormals()
    const nod = !travelling && intent === 'nod' ? Math.sin(t * 2 * Math.PI) * u * 0.36 : 0
    hood.position.set(foldTo.x, 1.48 - sink, foldTo.z)
    hood.rotation.z =
      (after.at === 'bench' ? 0.2 : 0.09) + 0.37 * low + nod + bow + 0.52 * exhausted + breath * 2
    if (upward && !gaze.active) hood.rotation.z -= 0.51 * u
    hood.rotation.z += follow('tilt') * (1 - exhausted)
    hood.rotation.y = follow('neck') * (1 - exhausted)
    hood.rotation.x =
      follow('ear') + (e?.code === 'listened' ? 0.1 * u : -0.045 * gait * Math.cos(phase))
    shoulder.copy(local(v(-0.064, 1.364, 0.138).add(foldTo)))
    shoulder.y -= sink
    // Two-link arm. Resolve the elbow towards a pole outside the ribcage.
    const span = handAt.clone().sub(shoulder)
    const axis = span.clone().normalize()
    const pole = turn(v(0.89, -0.691, 0.41), facing)
    pole.addScaledVector(axis, -axis.dot(pole)).normalize()
    const elbow = shoulder
      .clone()
      .addScaledVector(span, 0.46)
      .addScaledVector(pole, Math.sqrt(Math.max(0.008, 0.4 ** 2 - (0.46 * span.length()) ** 2)))
    const arm = elbow.clone().sub(handAt).normalize()
    hand.position.copy(handAt)
    hand.quaternion.setFromUnitVectors(v(1, 0, 0), arm)
    hand.rotateX(turnWrist)
    to(sleeve, handAt.clone().addScaledVector(arm, 0.288), elbow)
    to(upper, elbow, shoulder)
    joint.position.copy(elbow)
    wind(wrap, fraction('bell'))
    wind(cuff, fraction('wrist'))
    const taken = fraction('hand')
    cloth.visible = fraction('bench') > 0 || (taken > 0 && actor.visible)
    const held = handAt
      .clone()
      .addScaledVector(arm, -0.081)
      .add(v(0, -0.045, 0))
    const pickup = winding ? 1 : taken
    const soaked = t < 0.5 ? before.damp : after.damp
    if (wet !== soaked) {
      wet = soaked
      for (const obj of [wrap, cuff, cloth])
        obj.traverse((m) => {
          if (m instanceof T.Mesh && (m.material === dry || m.material === damp))
            m.material = wet ? damp : dry
        })
    }
    if (cloth.visible) {
      cloth.position.copy(table).lerp(held, pickup)
      const free = before.at !== 'bench' || after.at !== 'bench' || travelling
      const clearance = free
        ? 1
        : cloth.position.y - table.y + 0.41 * T.MathUtils.smoothstep(cloth.position.z, 0.926, 1.122)
      fold(pickup, air, wet, clearance)
      cloth.rotation.set(0.18 * turnWrist, pickup * facing, 0)
      cloth.scale.setScalar(winding ? taken : 1)
    }
    const carryRock = (t < 0.5 ? before : after).pebble === 'hand'
    rock.visible = !carryRock || actor.visible
    rock.position
      .copy(stoneAt(before.pebble, handAt))
      .lerp(stoneAt(after.pebble, handAt), easeIn(t, 0.38, 0.61))
    rock.rotation.y = 0.5 * easeIn(t, 0.38, 0.61) * Number(picked)
    const grip = Math.max(curl, taken, Number(carryRock))
    digits.forEach(({ base, tip }, i) => {
      const clenched = Math.max(grip, intent === 'point' && i !== 3 ? u : 0)
      base.rotation.z = clenched * (0.82 - i * 0.073)
      tip.rotation.z = clenched * (0.83 - i * 0.041)
    })
    return {
      at: stance,
      onStone: (t < 0.5 ? before : after).pebble === 'under',
      finished: t >= 1,
      step: travelling ? Math.floor(step) + (climbing ? 20 : 0) : 0,
      climbing,
    }
  }
  return { cue, draw }
}
