// Shared measurements, in metres, for the floor, props, walking paths and sound.
import * as T from 'three'
import type { Site, Pebble } from './world.ts'

const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const floor = -0.344
export const fountain = p(-4.11, floor, -3.28)
export const jetAngle = 0.37
export const splash = fountain
  .clone()
  .add(p(1.35 * Math.cos(jetAngle), 0, 1.35 * Math.sin(jetAngle)))
export const stones: Record<Exclude<Pebble, 'hand'>, T.Vector3> = {
  under: splash.clone().add(p(0, 0.037, 0)),
  aside: splash.clone().add(p(-0.15, 0.037, 0.45)),
  bench: p(-0.335, 0.795, 0.756),
  // The first slab is flush with the landing. Rest the stone on the first
  // raised tread, where the horse can see it above the edge of the bench.
  stairs: p(1.44, 0.167, -0.955),
}
export const table = p(0.112, 0.757, 0.625)
export const bell = p(-0.102, 1.476, 1.259)
export const horse = p(0, 1.89, 2.31)
export const sunPoint = p(7.19, 9.29, -20.18)
export const stand: Record<Site, T.Vector3> = {
  bench: p(0.972, -0.012, 1.46),
  stairs: p(1.64, -0.012, -0.06),
  fountain: p(-2.125, floor, -2.736),
}
const bend = [p(1.53, 0, 1.29), p(1.84, 0, 0.77), p(1.82, 0, 0.28)]
const court = [p(1.01, 0, -0.231), p(0.42, 0, -0.52), p(-0.41, 0, -0.987), p(-1.66, 0, -1.95)]
const flat = (point: T.Vector3) => p(point.x, 0, point.z)
export const ease = (t: number) => {
  const u = T.MathUtils.clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
export function floorHeight(x: number, z: number) {
  const r = Math.hypot(x, z - 2.48)
  return -0.012 - 0.171 * ease((r - 3.006) / 0.19) - 0.161 * ease((r - 3.29) / 0.18)
}
export const rise = (i: number) => 0.128 * i + 0.031 * Math.max(0, i - 1)
export const stair = (i: number) => {
  const a = -0.12 - 0.067 * (i + 0.47)
  return p(-3.46 + 5.21 * Math.cos(a), rise(i), 0.26 + 5.21 * Math.sin(a))
}

export function route(from: Site, to: Site) {
  if (from === to) return
  const forward = from === 'bench' || (from === 'stairs' && to === 'fountain')
  const via = [
    ...(from === 'bench' || to === 'bench' ? bend : []),
    ...(from !== 'stairs' && to !== 'stairs' ? [flat(stand.stairs)] : []),
    ...(from === 'fountain' || to === 'fountain' ? court : []),
  ]
  const curve = new T.CatmullRomCurve3([
    flat(stand[from]),
    ...(forward ? via : via.reverse()),
    flat(stand[to]),
  ])
  const length = curve.getLength()
  const steps = Math.max(2, Math.round(length / 0.665))
  return {
    seconds: 0.21 + length / 1.86,
    sample(t: number) {
      const u = T.MathUtils.clamp(t, 0, 1)
      // Ease only the two ends of the walk, leaving a steady stride in the middle.
      const ramp = Math.min(0.25, 0.7 / length)
      const d =
        (u < ramp
          ? (0.5 * u * u) / ramp
          : u > 1 - ramp
            ? 1 - ramp - (0.5 * (1 - u) ** 2) / ramp
            : u - ramp / 2) /
        (1 - ramp)
      const feet = curve.getPointAt(d)
      feet.y = floorHeight(feet.x, feet.z)
      const tangent = curve.getTangentAt(d)
      return {
        feet,
        phase: d * steps,
        yaw: Math.atan2(tangent.z, -tangent.x),
        stride: Math.min(1, u / ramp, (1 - u) / ramp),
      }
    },
  }
}

export const thresholdStep = 15
export const opening = stair(thresholdStep).add(p(0, 1.3, 0))
export const flights = thresholdStep + 3
export function climb(u: number) {
  const phase = T.MathUtils.clamp(u, 0, 1) * flights
  const feet = stair(Math.max(0, phase - 1))
  if (phase < 1) feet.lerp(stand.stairs, 1 - phase)
  const fraction = phase % 1
  if (phase > 1) feet.y += (ease(fraction) - fraction) * (phase < 2 ? 0.128 : 0.159)
  return { feet, phase, yaw: -Math.PI / 2 + 0.12 + 0.067 * phase, stride: Math.min(1, phase) }
}

// The witness never moves. Tuck the reverse view close to the shoulder
// as the stair narrows between the finger and thumb.
export const skullCenter = p(0.03, 1.51, 1.77)
export function shoulder(feet: T.Vector3) {
  const direction = feet.clone().sub(horse).setY(0).normalize()
  const right = p(-direction.z, 0, direction.x)
  const far = T.MathUtils.smoothstep(feet.distanceTo(horse), 2.02, 4.68)
  const narrow = T.MathUtils.smoothstep(feet.y, rise(9), rise(14))
  const camera = feet
    .clone()
    .addScaledVector(direction, 0.08 + 0.69 * far - 0.385 * narrow)
    .addScaledVector(right, 0.94 - 0.371 * far - 0.237 * narrow)
  camera.y += 1.826 + 0.074 * far - 0.118 * narrow
  return camera
}

// Keep the full height from the fingertips to the bench on a short,
// wide canvas. A taller frame can afford more floor and sky.
export function frame(aspect: number, reverse = false) {
  const width = reverse ? Math.tan(T.MathUtils.degToRad(35)) : 1
  const ratio = T.MathUtils.clamp(aspect, 0.64, reverse ? 1.58 : 1.36)
  return {
    fov: T.MathUtils.radToDeg(2 * Math.atan(width / ratio)),
    tilt: -0.187 + 0.064 * T.MathUtils.smoothstep(aspect, 1.1, 1.36),
  }
}
