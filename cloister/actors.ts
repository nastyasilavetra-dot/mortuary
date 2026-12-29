import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import horseUrl from './horse.glb?url'
import { mesh, rod, turn, bulb, v, ink, carve } from './architecture.ts'
import { lightPass, plateColor } from './drawing.ts'
import { bell, horse } from './places.ts'

const gold = '#ceb580',
  bronze = '#593e28',
  red = '#e32b1e',
  blue = '#788d92',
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

// Each coil is a lathe. Reveal complete angular strips as the linen is fed
// around the bell or wrist, leaving the loose ends until the last pass.
export function wind(bands: T.Group, fraction: number) {
  bands.visible = fraction > 0
  if (!bands.visible) return
  bands.children.forEach((m, i) => {
    if (!(m instanceof T.Mesh)) return
    if (i >= 3) {
      m.visible = fraction > 0.89
      return
    }
    const amount = T.MathUtils.clamp((fraction - i * 0.26) / 0.48, 0, 1)
    const count = m.geometry.index.count
    m.geometry.setDrawRange(0, (Math.round(48 * amount) * count) / 48)
    for (const hem of m.children) hem.visible = amount === 1
  })
}

export async function witness(scene: T.Scene) {
  const rig = new T.Group()
  rig.position.copy(horse)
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
  chime.position
    .copy(bell)
    .sub(horse)
    .add(v(0, 0.176, 0))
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
  rod(rig, bronze, v(0.462, 1.19, 0.072), chime.position, 0.00259).layers.set(2)
  return { skull, rig, chime, wrap, jaw, clapper }
}

// The garment is separate from the visible skin. Fold the linen at its moving grip.
export function figure(scene: T.Scene) {
  const actor = new T.Group()
  scene.add(actor)
  const fabric = '#6b8086'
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
    const m = mesh(body, geo, c)
    m.material = ink(c, 'robe')
    return m
  }
  const robe = drape(
    blue,
    [
      [0.422, 0.122],
      [0.445, 0.139],
      [0.44, 0.165],
      [0.412, 0.35],
      [0.38, 0.59],
      [0.345, 0.81],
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
      [0.365, 1.31],
      [0.37, 1.339],
      [0.306, 1.4],
      [0.24, 1.52],
      [0.203, 1.64],
      [0.195, 1.72],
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
  // Gather the top of the shroud back through itself.
  const knot = carve(
    hood,
    fabric,
    [
      [-0.115, 0.361, 0.021, 0.071],
      [-0.086, 0.428, -0.008, 0.067],
      [-0.092, 0.507, -0.011, 0.042],
      [-0.033, 0.584, -0.036, 0.031],
      [0.026, 0.611, -0.03, 0.017],
      [0.12, 0.594, -0.003, 0.038],
      [0.11, 0.531, 0.014, 0.05],
      [0.067, 0.422, 0.04, 0.061],
      [0.077, 0.378, 0.028, 0.093],
    ],
    1.36,
  )
  knot.material = ink(fabric, 'robe')
  const tuck = carve(
    hood,
    fabric,
    [
      [0.071, 0.365, 0.089, 0.072],
      [0.045, 0.427, 0.067, 0.036],
      [-0.112, 0.46, 0.092, 0.018],
      [-0.147, 0.527, 0.102, 0.026],
      [-0.144, 0.633, 0.122, 0.001],
    ],
    1.45,
  )
  tuck.material = ink(fabric, 'robe')
  const feet = [-1, 1].map((d) => {
    const foot = new T.Group()
    body.add(foot)
    foot.position.z = d * 0.132
    bulb(foot, dark, -0.049, 0.067, 0, 0.164, 0.066, 0.075)
    rod(foot, fabric, v(0.03, 0.064, 0), v(0.046, 0.42, 0), 0.067, 0.114)
    return foot
  })
  // A seam runs back from the crown, so a small turn reads in silhouette.
  const hem = new T.CatmullRomCurve3([
    v(-0.197, 0.169, 0),
    v(-0.119, 0.378, 0),
    v(0, 0.441, 0),
    v(0.147, 0.377, 0),
    v(0.197, 0.205, 0),
    v(0.25, 0.04, 0),
    v(0.354, -0.137, 0),
  ])
  mesh(hood, new T.TubeGeometry(hem, 26, 0.005, 5), '#243437')
  const hand = new T.Group()
  actor.add(hand)
  bulb(hand, bone, 0, 0, 0, 0.09, 0.035, 0.065)
  const digits: { base: T.Group; tip: T.Group }[] = []
  for (let i = 0; i < 4; i++) {
    const l = [0.13, 0.153, 0.143, 0.125][i],
      z = (i - 1.5) * 0.029
    const base = new T.Group()
    base.position.set(-0.037, 0.005, z)
    hand.add(base)
    const tip = new T.Group()
    tip.position.set(-l + 0.068, -0.009, z * 0.12)
    base.add(tip)
    digits.push({ base, tip })
    rod(base, bone, v(), tip.position, 0.018, 0.013)
    bulb(tip, bone, 0, 0, 0, 0.013, 0.013, 0.013)
    rod(tip, bone, v(), v(-0.031, -0.035, 0), 0.013, 0.011)
    bulb(tip, bone, -0.031, -0.035, 0, 0.011, 0.011, 0.011)
  }
  rod(hand, bone, v(0.014, 0, 0.042), v(-0.052, -0.038, 0.081), 0.025, 0.014)
  bulb(hand, bone, -0.052, -0.038, 0.081, 0.014, 0.014, 0.014)
  const cuff = new T.Group()
  hand.add(cuff)
  const markSkin = tattooForearm(hand)
  cuff.position.x = 0.155
  cuff.rotation.z = -Math.PI / 2
  band(cuff, 0.068, -0.022, 0.032, -0.12)
  band(cuff, 0.073, 0.014, 0.033, 0.1)
  band(cuff, 0.076, 0.032, 0.018, -0.07)
  const sleeve = rod(actor, blue, v(0, 0, 0), v(0, 1, 0), 0.082, 0.138, 20)
  const upper = rod(actor, fabric, v(0, 0, 0), v(0, 1, 0), 0.132, 0.162, 20)
  const joint = bulb(actor, blue, 0, 0, 0, 0.14, 0.14, 0.14)
  joint.material = ink(blue, 'robe')
  const to = (o: T.Object3D, a: T.Vector3, b: T.Vector3) => {
    o.position.lerpVectors(a, b, 0.5)
    o.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())
    o.scale.y = a.distanceTo(b)
  }
  const cloth = new T.Group()
  scene.add(cloth)
  sleeve.material = ink(blue, 'robe')
  upper.material = ink(fabric, 'robe')
  // The strip rises into loose corrugations where the fingers gather it.
  const textile = new T.PlaneGeometry(0.57, 0.19, 48, 32)
  const strip = mesh(cloth, textile, red)
  strip.material = ink(red, 'linen')
  const points = textile.attributes.position
  // The short hem follows the same moving vertices as the cloth.
  const stitches = new T.BufferGeometry()
  const stitchPoints = new T.BufferAttribute(new Float32Array(32 * 3), 3)
  stitches.setAttribute('position', stitchPoints)
  const seam = new T.LineSegments(
    stitches,
    new T.LineBasicMaterial({ color: plateColor('night', 0) }),
  )
  cloth.add(seam)
  function fold(k: number, time: number, wet: boolean, clearance: number) {
    // The thumb pinches the cloth well off centre. The long end slips
    // over the edge of the bench and opens out again under its own weight.
    const hanging = Math.min(k, Math.max(0, clearance / 0.407))
    const gust =
      (wet ? 0.07 : 1) * (0.5 + 0.5 * Math.sin(time * 1.19 + 0.52 * Math.sin(time * 0.85))) ** 3
    for (let i = 0; i < points.count; i++) {
      const u = textile.attributes.uv.getX(i),
        w = textile.attributes.uv.getY(i)
      const crease =
        Math.sin(22 * w + 2 * u) + 0.55 * Math.sin(42 * w - u) + 0.4 * Math.sin(8 * u + 6 * w)
      const corner = (1 - u) ** 3 * (0.35 + 0.65 * w)
      const flutter =
        corner *
        (0.024 + 0.018 * Math.sin(5.8 * time + 3 * w - 8 * u) + 0.005 * Math.cos(time * 10 + 6 * w))
      const edge = (w - 0.5) * 0.19
      const tear = (1 - u) ** 18 * 0.008 * (Math.sin(w * 83) + Math.cos(w * 47))
      const run = (u - 0.72) * 0.57 + tear
      const length = Math.abs(run)
      const fan = T.MathUtils.smoothstep(length, 0, 0.215)
      const span = edge * (0.34 + 0.64 * fan)
      const turn = fan * (0.96 + Math.sin(4 * u + time * 1.1) * 0.12)
      const ridge = (0.012 - 0.005 * fan) * crease + 0.47 * gust * flutter
      const reach =
        (wet ? 0.036 : 0.066) * (1 - Math.exp(-length / 0.072)) + length * (wet ? 0.079 : 0.14)
      const drop = Math.sqrt(Math.max(0, length * length - reach * reach))
      const x = Math.sign(run) * reach - span * Math.sin(turn) + ridge * Math.cos(turn)
      const z = span * Math.cos(turn) + ridge * Math.sin(turn)
      const y = (1 - hanging) * (0.01 + gust * flutter + 0.005 * crease) - hanging * drop
      points.setXYZ(
        i,
        T.MathUtils.lerp(run + 0.1254 * (1 - k), x, hanging),
        y,
        T.MathUtils.lerp(edge + 0.009 * Math.sin(7 * u), z, hanging),
      )
    }
    for (let row = 0; row < 32; row++) {
      const pt = row * 49 + 46
      stitchPoints.setXYZ(row, points.getX(pt), points.getY(pt) + 0.001, points.getZ(pt))
    }
    stitchPoints.needsUpdate = true
    stitches.computeBoundingSphere()
    points.needsUpdate = true
    textile.computeVertexNormals()
    textile.computeBoundingSphere()
  }
  return {
    actor,
    body,
    robe,
    hood,
    hand,
    digits,
    cuff,
    cloth,
    strip,
    fold,
    sleeve,
    upper,
    joint,
    to,
    feet,
    markSkin,
  }
}

// A few legible fragments turn away around the wrist. The whole text remains in
// Records and in the observation, including for scripts the local font lacks.
function tattooForearm(hand: T.Group) {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 1024
  const ctx = sheet.getContext('2d')!
  const tattoo = new T.CanvasTexture(sheet)
  tattoo.colorSpace = T.SRGBColorSpace
  tattoo.anisotropy = 4
  const arm = rod(hand, bone, v(0.05, 0, 0), v(0.342, 0, 0), 0.047, 0.081, 48)
  arm.material = lightPass(new T.MeshLambertMaterial({ map: tattoo }), 'bone')
  // Lay the lines down the arm, with the most recent on its upper face.
  let previous = ''
  return (lines: string[]) => {
    const key = JSON.stringify(lines)
    if (key === previous) return
    previous = key
    ctx.save()
    ctx.fillStyle = '#d4bda7'
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.strokeStyle = '#a8907e'
    ctx.lineWidth = 3
    for (let i = 0; i < 20; i++) {
      const y = 120 + 833 * ((i * 0.791) % 1)
      ctx.beginPath()
      ctx.moveTo((i * 432) % 1024, y)
      ctx.quadraticCurveTo(((i * 432) % 1024) + 47, y + 22, ((i * 432) % 1024) + 94, y + 9)
      ctx.stroke()
    }
    ctx.translate(0, 1024)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = dark
    ctx.font = '500 64px "Archivo Variable", Arial, sans-serif'
    for (const [index, line] of [...lines].reverse().entries()) {
      const n = (index % 2 ? 1 : -1) * Math.ceil(index / 2)
      ctx.fillText(line, 36 + ((index * 79) % 92), 790 + n * 91)
      ctx.fillText(line, 36 + ((index * 79) % 92), 790 + n * 91 - 1024)
    }
    ctx.restore()
    tattoo.needsUpdate = true
  }
}
