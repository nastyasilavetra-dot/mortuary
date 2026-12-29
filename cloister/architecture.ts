import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { flat, lightPass, type Plate } from './drawing.ts'
import { floor, stair, rise, flights, thresholdStep, sunPoint } from './places.ts'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const pigments = new Map<string, T.MeshLambertMaterial>()

// Colour names here specify the reflectance of the unprinted object.
// Its plate determines which ink shares its shadows with black.
export function ink(color: string, surface: Plate = 'stone', painted = false) {
  const key = color + surface + painted
  if (!pigments.has(key)) {
    const material = new T.MeshLambertMaterial({ color, side: T.DoubleSide, vertexColors: painted })
    pigments.set(key, lightPass(material, surface))
  }
  return pigments.get(key)!
}
export function mesh(parent: T.Object3D, geo: T.BufferGeometry, c: string, x = 0, y = 0, z = 0) {
  const m = new T.Mesh<T.BufferGeometry, T.Material>(geo, ink(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const sphere = new T.SphereGeometry(1, 18, 12)
export function bulb(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const b = mesh(p, sphere, c, x, y, z)
  b.scale.set(w, h, d)
  return b
}
export function rod(
  p: T.Object3D,
  c: string,
  a: T.Vector3,
  b: T.Vector3,
  r: number,
  end = r,
  n = 10,
) {
  const m = mesh(p, new T.CylinderGeometry(end, r, a.distanceTo(b), n), c)
  m.position.lerpVectors(a, b, 0.5)
  m.quaternion.setFromUnitVectors(v(0, 1), b.clone().sub(a).normalize())
  return m
}
export function turn(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  sides = 16,
) {
  return mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      sides,
    ),
    c,
    x,
    y,
    z,
  )
}
// Batch the static stones by material. Only moving pieces need their own draw calls.
export function batch(scene: T.Scene, group: T.Group, shadow: boolean) {
  const byMaterial = new Map<T.Material, T.BufferGeometry[]>()
  group.updateMatrixWorld(true)
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    g.deleteAttribute('uv')
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, [])
    byMaterial.get(o.material)!.push(g)
  })
  byMaterial.forEach((geos, mat) => {
    const m = new T.Mesh(mergeGeometries(geos), mat)
    m.receiveShadow = m.castShadow = shadow
    scene.add(m)
  })
}

// A single tapered form, with a continuous cross-section through the bends.
// Each station gives the centre and the radius at a joint.
type Joint = [number, number, number, number]
export function carve(p: T.Object3D, c: string, joints: Joint[], width = 1, sides = 12) {
  const curve = new T.CatmullRomCurve3(joints.map(([x, y, z]) => v(x, y, z)))
  const spans = joints.length - 1
  const length = curve.getLength()
  const segments = spans * 6
  const geo = new T.TubeGeometry(curve, segments, 1, sides)
  const pos = geo.attributes.position
  for (let i = 0; i <= segments; i++) {
    const u = i / segments,
      t = curve.getUtoTmapping(u, u * length) * spans
    const j = Math.min(Math.floor(t), spans - 1)
    const r = T.MathUtils.lerp(joints[j][3], joints[j + 1][3], T.MathUtils.smoothstep(t - j, 0, 1))
    const center = curve.getPointAt(u)
    for (let a = 0; a <= sides; a++) {
      const k = i * (sides + 1) + a
      const q = v().fromBufferAttribute(pos, k).sub(center).multiplyScalar(r)
      q.z *= width
      q.add(center)
      pos.setXYZ(k, q.x, q.y, q.z)
    }
  }
  geo.computeVertexNormals()
  // The first and last radial vertices coincide. Their normals must agree,
  // or the joins print as a dark zipper on the rounded stone.
  const normals = geo.attributes.normal
  for (let i = 0; i <= segments; i++) {
    const k = i * (sides + 1)
    const n = v()
      .fromBufferAttribute(normals, k)
      .add(v().fromBufferAttribute(normals, k + sides))
      .normalize()
    normals.setXYZ(k, n.x, n.y, n.z)
    normals.setXYZ(k + sides, n.x, n.y, n.z)
  }
  return mesh(p, geo, c)
}

const chalk = '#ffffff',
  limestone = '#dbdbdb'

// Each column roots in a splayed knuckle. The next bone arches out of it.
// Large holes and the worn joint take the place of the old tracery.
function walk(
  group: T.Group,
  x: number,
  z: number,
  yaw: number,
  count: number,
  span: number,
  height: number,
) {
  const run = new T.Group()
  group.add(run)
  run.rotation.y = -yaw
  run.position.set(x, floor, z)
  const thick = span * 0.092
  for (let i = 0; i <= count; i++) {
    const center = i * span
    const h = height + Math.sin(3.3 * i + 1) * 0.065
    turn(
      run,
      limestone,
      center,
      0,
      0,
      [
        [thick * 1.5, -2.5],
        [thick * 1.5, 0.14],
        [thick * 1.21, 0.25],
        [thick, 0.38],
        [thick * 0.77, 0.56],
        [thick * 0.7, h * 0.58],
        [thick * 0.82, h - 0.25],
        [thick * 1.31, h],
        [thick * 1.12, h + 0.19],
        [0, h + 0.31],
      ],
      22,
    )
    for (const side of [-1, 1]) {
      const offset = center + thick * side * 0.7
      carve(
        run,
        chalk,
        [
          [offset + side * 0.23, 0.008, 0.07, 0.115],
          [offset + side * 0.16, 0.25, 0.086, 0.14],
          [offset, 0.54, 0.074, 0.1],
          [offset - side * 0.036, h * 0.64, 0.075, 0.068],
          [offset + side * 0.055, h - 0.18, 0.067, 0.115],
          [offset + side * 0.08, h, 0.067, 0.14],
        ],
        1,
        8,
      )
    }
    // An eye through the heavy end of the bone.
    const joint = mesh(
      run,
      new T.TorusGeometry(thick * 1.14, thick * 0.54, 9, 22),
      chalk,
      center,
      h + 0.25,
      0,
    )
    joint.scale.set(0.9, 1.12, 1.42)
    if (i === count) break
    const r = span * 0.5
    carve(
      run,
      limestone,
      [
        [center + 0.2, h, 0.012, thick * 0.83],
        [center + 0.41, h + 0.66, 0.018, thick * 1.11],
        [center + r * 0.59, h + 1.13, -0.032, thick * 1.18],
        [center + r, h + 1.27, -0.01, thick * 0.92],
        [center + r * 1.44, h + 1.03, 0.04, thick * 1.11],
        [center + span - 0.46, h + 0.63, 0, thick],
        [center + span - 0.19, h, 0, thick * 0.78],
      ],
      1.15,
    )
    carve(run, chalk, [
      [center + 0.04, h + 0.76, -0.012, 0.01],
      [center + 0.43, h + 1.13, 0.02, 0.155],
      [center + r, h + 1.54, 0.036, 0.138],
      [center + span - 0.43, h + 1.13, 0.01, 0.17],
      [center + span - 0.07, h + 0.72, 0, 0.014],
    ])
  }
}

// The outer fingers of a monument fold back. The forefinger and thumb
// meet above the landing, leaving a real opening for the last footfalls.
function threshold(group: T.Group) {
  const palm = new T.Group()
  const end = stair(thresholdStep)
  palm.position.copy(end)
  palm.rotation.y = 0.54
  group.add(palm)
  palm.position.y += 0.206
  palm.position.z -= 0.11
  palm.position.x += 0.09
  const finger = (j: Joint[], depth = 1.24) => {
    const part = carve(palm, chalk, j, depth, 20)
    part.material = ink(chalk, 'coral')
    return part
  }
  // Index, thumb and the three tucked fingers.
  finger([
    [-0.35, -0.45, -0.11, 0.035],
    [-1.04, -0.21, -0.04, 0.465],
    [-1.27, 0.32, 0.075, 0.433],
    [-1.21, 0.91, 0.127, 0.31],
    [-1.03, 1.42, 0.1, 0.315],
    [-0.92, 1.74, 0.08, 0.379],
    [-0.76, 2.01, 0.04, 0.307],
    [-0.31, 2.51, -0.08, 0.277],
    [-0.14, 2.62, -0.14, 0.302],
    [0.212, 2.67, -0.18, 0.217],
    [0.485, 2.56, -0.175, 0.212],
    [0.608, 2.482, -0.171, 0.152],
    [0.664, 2.397, -0.17, 0.042],
  ])
  finger([
    [0.04, -0.65, -0.14, 0.04],
    [0.736, -0.199, -0.253, 0.553],
    [1.051, 0.37, -0.318, 0.443],
    [1.228, 0.96, -0.317, 0.347],
    [1.153, 1.23, -0.289, 0.352],
    [1.118, 1.575, -0.266, 0.271],
    [1.004, 1.852, -0.209, 0.297],
    [0.937, 2.172, -0.173, 0.294],
    [0.849, 2.315, -0.168, 0.265],
    [0.687, 2.399, -0.16, 0.201],
    [0.561, 2.395, -0.153, 0.056],
  ])
  const fingertips = flat('coral', 0.464)
  for (let i = 0; i < 3; i++) {
    const x = -1.327 - i * 0.452,
      h = 1.91 - i * 0.387,
      r = 1 - 0.07 * i
    finger(
      [
        [-1.1, -0.29, -0.04, 0.2],
        [x - 0.12, 0.36, 0.035, 0.32 * r],
        [x - 0.22, h - 0.46, -0.07, 0.265 * r],
        [x - 0.192, h - 0.05, -0.11, 0.3 * r],
        [x - 0.091, h + 0.203, 0.141, 0.247 * r],
        [x + 0.022, h + 0.16, 0.455, 0.282 * r],
        [x + 0.151, h - 0.17, 0.72, 0.216 * r],
        [x + 0.214, h - 0.43, 0.79, 0.22 * r],
        [x + 0.234, h - 0.616, 0.814, 0.176 * r],
        [x + 0.237, h - 0.723, 0.791, 0.158 * r],
        [x + 0.236, h - 0.821, 0.771, 0.042 * r],
      ],
      1.15,
    )
    const nail = bulb(palm, chalk, x + 0.301, h - 0.582, 0.977, 0.133 * r, 0.167 * r, 0.079 * r)
    nail.material = fingertips
    nail.rotation.z = 0.082
    nail.rotation.y = 0.242
  }
  // Heel of the palm hangs over the lower walk.
  finger(
    [
      [-2.496, 0.215, 0, 0.06],
      [-1.972, 0.11, 0.02, 0.342],
      [-1.46, -0.079, -0.01, 0.441],
      [-0.56, -0.282, -0.004, 0.347],
      [0.47, -0.34, -0.28, 0.286],
      [1, -0.24, -0.374, 0.056],
    ],
    1.91,
  )
  const nail = bulb(palm, chalk, 0.948, 2.142, 0.143, 0.15, 0.215, 0.06)
  nail.material = flat('coral', 0.491)
  nail.rotation.z = 0.576
  nail.rotation.y = 0.272
  const inner = bulb(palm, chalk, 0.387, 2.635, 0.053, 0.214, 0.121, 0.059)
  inner.rotation.z = -0.388
  inner.material = nail.material
  const abyss = new T.Shape()
  abyss.moveTo(-1.18, -0.164)
  abyss.lineTo(-1.265, 0.584)
  abyss.lineTo(-0.835, 1.865)
  abyss.lineTo(-0.163, 2.679)
  abyss.lineTo(0.478, 2.62)
  abyss.lineTo(0.922, 2.047)
  abyss.lineTo(1.18, 1.304)
  abyss.lineTo(1.056, -0.22)
  abyss.closePath()
  const passage = mesh(palm, new T.ShapeGeometry(abyss), chalk, 0, 0, -0.046)
  const surface = passage.geometry.attributes.position
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i)
    surface.setZ(i, -0.366 * T.MathUtils.smoothstep(x, 0.02, 0.84))
  }
  passage.material = flat('night', 0)
  passage.material.side = T.FrontSide
}

function staircase(group: T.Group) {
  // Floating treads follow the very same radial centreline as the soles.
  for (let j = 0; j < flights; j++) {
    const a = -j * 0.067 - 0.12,
      b = a - 0.067,
      y = rise(j)
    const polar = (r: number, t: number, dy = 0) =>
      v(-3.46 + r * Math.cos(t), y + dy, 0.26 + r * Math.sin(t))
    const coords: number[] = []
    const quad = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
      for (const p of [a, b, c, a, c, d]) coords.push(...p.toArray())
    }
    const r = 4.38,
      R = 6.41,
      h = j < 3 ? -y - 0.355 : -0.398
    quad(polar(r, a), polar(R, a), polar(R, b), polar(r, b))
    quad(polar(r, a), polar(r, a, h), polar(R, a, h), polar(R, a))
    quad(polar(r, a), polar(r, b), polar(r, b, h + 0.104), polar(r, a, h))
    quad(polar(R, a), polar(R, a, h), polar(R, b, h + 0.104), polar(R, b))
    quad(polar(r, a, h), polar(r, b, h + 0.104), polar(R, b, h + 0.104), polar(R, a, h))
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.computeVertexNormals()
    mesh(group, geo, chalk)
  }
}

function dais(group: T.Group) {
  turn(
    group,
    limestone,
    0,
    0,
    2.48,
    [
      [3.38, -0.36],
      [3.38, -0.204],
      [3.36, -0.183],
      [3.1, -0.183],
      [3.1, -0.018],
      [3.08, -0.012],
    ],
    96,
  )
  const disc = mesh(group, new T.CircleGeometry(3.1, 96), chalk, 0, -0.012, 2.48)
  disc.material = ink(chalk, 'paving')
  disc.rotation.x = -Math.PI / 2
  // A flat slab rests across two short, bifurcated roots.
  for (const side of [-1, 1]) {
    const x = 0.84 * side
    carve(group, limestone, [
      [x * 1.31, -0.04, 0.62, 0.224],
      [x * 1.19, 0.144, 0.61, 0.19],
      [x, 0.357, 0.57, 0.128],
      [x * 0.96, 0.53, 0.57, 0.225],
      [x, 0.665, 0.57, 0.31],
    ])
    carve(group, chalk, [
      [x * 0.37, -0.07, 0.55, 0.17],
      [x * 0.53, 0.225, 0.55, 0.122],
      [x * 0.7, 0.38, 0.55, 0.1],
      [x, 0.49, 0.57, 0.159],
    ])
  }
  const deck = turn(
    group,
    chalk,
    0,
    0,
    0.57,
    [
      [0, 0.554],
      [0.9, 0.554],
      [0.977, 0.598],
      [1, 0.664],
      [1, 0.718],
      [0.986, 0.748],
      [0.968, 0.756],
      [0, 0.756],
    ],
    80,
  )
  const pos = deck.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const k = Math.hypot(x, z) / Math.max(0.00001, Math.pow(x ** 4 + z ** 4, 0.25))
    pos.setXYZ(i, 1.4 * x * k, pos.getY(i), 0.372 * z * k)
  }
  deck.geometry.computeVertexNormals()
}

export function build(scene: T.Scene) {
  const g = new T.Group()
  walk(g, -5.63, -2.38, -1.35, 1, 3.77, 1.81)
  walk(g, -4.33, 8.68, -1.67, 2, 4.1, 2.02)
  walk(g, -4.33, 8.68, -0.073, 3, 4.46, 2.41)
  walk(g, 7.01, 6.62, -1.33, 3, 3.8, 1.83)
  dais(g)
  staircase(g)
  threshold(g)
  batch(scene, g, true)
  scene.background = new T.Color('#ffffff')
  const radius = 3.78
  const disk = new T.Mesh(new T.CircleGeometry(radius, 96), flat('sun', 1))
  const daylight = []
  const sunPos = disk.geometry.attributes.position
  for (let i = 0; i < sunPos.count; i++) daylight.push(0.5 + sunPos.getY(i) / (radius * 2), 1, 1)
  disk.geometry.setAttribute('color', new T.Float32BufferAttribute(daylight, 3))
  disk.material.vertexColors = true
  disk.position.copy(sunPoint)
  disk.onBeforeRender = (_renderer, _scene, camera) => {
    disk.quaternion.copy(camera.quaternion)
    disk.updateMatrixWorld()
  }
  scene.add(disk)
  const sun = new T.DirectionalLight(0xffffff, 3.06)
  sun.position.set(5.4, 8, -4.85)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, bottom: -8, top: 8, near: 0.1, far: 26 })
  sun.shadow.normalBias = 0.008
  sun.shadow.bias = -0.00017
  const bounce = new T.DirectionalLight(0xffffff, 0.517)
  bounce.position.set(-5.6, 1.45, 2.46)
  scene.add(sun, bounce, new T.HemisphereLight(0xffffff, 0x545454, 0.216))
}
