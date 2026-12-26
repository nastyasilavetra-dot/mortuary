import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const pigments = new Map<string, T.MeshLambertMaterial>()
export function ink(color: string, painted = false) {
  const key = color + painted
  if (!pigments.has(key)) {
    const mat = new T.MeshLambertMaterial({ color, side: T.DoubleSide, vertexColors: painted })
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 seed=fract(gl_FragCoord.xyx*.1031);
        seed+=dot(seed,seed.yzx+33.33);
        float dust=fract((seed.x+seed.y)*seed.z)-.5;
        float stroke=sin(dot(gl_FragCoord.xy,vec2(1.39,1.07))+normal.y*4.);
        float value=dot(outgoingLight,vec3(.26,.63,.11));
        vec3 paper=vec3(.99,.875,.67);
        float light=clamp(sqrt(value)+.064*dust+.022*stroke,0.,1.);
        float band=floor(light*7.+.5)/7.;
        vec3 base=outgoingLight*(.025+band*band)/(.026+value);
        vec3 shade=mix(vec3(.006,.022,.032),vec3(.093,.114,.184),smoothstep(.05,.52,light));
        outgoingLight=mix(shade,base,.36+.64*smoothstep(.15,.75,light));
        outgoingLight=mix(outgoingLight,paper,.16*smoothstep(.66,1.,light));
        outgoingLight*=.99+.095*dust;
        if(abs(dot(normal,normalize(vViewPosition)))<.105)outgoingLight*=.33;
        #include <opaque_fragment>`,
      )
    }
    pigments.set(key, mat)
  }
  return pigments.get(key)!
}
export function mesh(parent: T.Object3D, geo: T.BufferGeometry, c: string, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, ink(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 18, 12)
export function box(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const b = mesh(p, cube, c, x, y, z)
  b.scale.set(w, h, d)
  return b
}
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
// Batch the static stones and foliage by material. Only moving pieces need their own draw calls.
function batch(scene: T.Scene, group: T.Group, shadow: boolean) {
  const byMaterial = new Map<T.Material, T.BufferGeometry[]>()
  group.updateMatrixWorld(true)
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, [])
    byMaterial.get(o.material)!.push(g)
  })
  byMaterial.forEach((geos, mat) => {
    const m = new T.Mesh(mergeGeometries(geos), mat)
    m.receiveShadow = m.castShadow = shadow
    scene.add(m)
  })
}
export function build(scene: T.Scene) {
  const ivory = '#f8dcb6',
    rose = '#c39787',
    slate = '#58616c',
    dark = '#233845',
    gold = '#dc9951'
  const stone = new T.Group(),
    garden = new T.Group()
  let seed = 6481
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Encaustic tiles and bands of inlay.
  box(stone, dark, 0, -0.11, 1, 6, 0.14, 6)
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j < 6; j++) {
      const x = i * 0.63,
        z = j * 0.63
      box(stone, (i + j) % 2 ? slate : '#d4bfa6', x, -0.026, z, 0.622, 0.052, 0.622)
      if ((i + j) % 2) {
        box(stone, rose, x, 0.002, z, 0.23, 0.003, 0.23).rotation.y = Math.PI / 4
        box(stone, slate, x, 0.004, z, 0.17, 0.003, 0.17).rotation.y = Math.PI / 4
      }
    }
  // Two adjoining walks. The inner edges of the pointed arches are actual openings.
  function gallery(x: number, z: number, yaw: number) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    stone.add(g)
    const w = 2.46
    for (let i = -1; i <= 2; i++) {
      const X = w * (i - 0.5)
      box(g, slate, X, 0.21, 0, 0.56, 0.42, 0.6)
      box(g, ivory, X, 0.47, 0, 0.58, 0.1, 0.61)
      turn(
        g,
        ivory,
        X,
        0,
        0,
        [
          [0.27, 0.5],
          [0.26, 0.56],
          [0.2, 0.61],
          [0.195, 0.69],
          [0.16, 0.74],
          [0.16, 2.23],
          [0.22, 2.29],
          [0.22, 2.4],
          [0.31, 2.55],
        ],
        12,
      )
      for (let j = 0; j < 8; j++) {
        const t = (j * Math.PI) / 4
        rod(
          g,
          rose,
          v(X + 0.162 * Math.cos(t), 0.64, 0.162 * Math.sin(t)),
          v(X + 0.162 * Math.cos(t), 2.4, 0.162 * Math.sin(t)),
          0.036,
        )
      }
      for (const h of [0.59, 0.73, 2.18, 2.27, 2.49])
        box(
          g,
          h === 2.27 ? gold : ivory,
          X,
          h,
          0,
          h > 2.4 ? 0.63 : 0.43,
          0.04,
          h > 2.4 ? 0.63 : 0.43,
        )
      if (i === 2) break
      const cx = i * w
      box(g, rose, cx, 0.105, 0, w, 0.21, 0.34)
      box(g, ivory, cx, 0.24, 0, w, 0.06, 0.42)
      box(g, ivory, cx, 0.76, 0, w, 0.12, 0.45)
      box(g, slate, cx, 0.665, 0, w, 0.07, 0.35)
      for (let k = -4; k <= 4; k++) {
        turn(
          g,
          ivory,
          cx + k * 0.218,
          0.27,
          0,
          [
            [0.084, 0],
            [0.06, 0.062],
            [0.089, 0.12],
            [0.047, 0.19],
            [0.033, 0.29],
            [0.079, 0.36],
          ],
          8,
        )
      }
      const path = (dir: number, edge: number) =>
        Array.from({ length: 18 }, (_, k) => {
          const t = k / 17
          return v(cx + dir * (1.02 * (1 - t * t) + edge * (1 - t)), 2.48 + 1.57 * t + edge, 0)
        })
      for (const dir of [-1, 1]) {
        const line = path(dir, 0)
        const shape = new T.Shape(line.map((q) => new T.Vector2(q.x, q.y)))
        shape.lineTo(cx, 5.3)
        shape.lineTo(cx + (dir * w) / 2, 5.3)
        shape.lineTo(cx + (dir * w) / 2, 2.48)
        mesh(
          g,
          new T.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false }),
          slate,
          0,
          0,
          -0.17,
        )
        for (const edge of [0, 0.11, 0.16]) {
          const curve = new T.CatmullRomCurve3(path(dir, edge))
          mesh(
            g,
            new T.TubeGeometry(curve, 20, edge ? 0.023 : 0.07, 7, false),
            edge === 0.11 ? gold : ivory,
            0,
            0,
            0.189,
          )
        }
      }
    }
  }
  gallery(0, -1.38, 0)
  gallery(2.46, 1.08, -Math.PI / 2)
  // Slab bench with carved feet and vermilion lozenges.
  for (const x of [-0.84, 0.84]) {
    box(stone, slate, x, 0.28, 0.12, 0.22, 0.56, 0.47)
    for (const h of [0.07, 0.51]) box(stone, ivory, x, h, 0.12, 0.33, 0.13, 0.59)
    for (const side of [-1, 1])
      rod(stone, rose, v(x + side * 0.105, 0.12, 0.35), v(x + side * 0.105, 0.51, 0.35), 0.05)
  }
  box(stone, dark, 0, 0.57, 0.12, 2.35, 0.14, 0.54)
  box(stone, rose, 0, 0.65, 0.12, 2.53, 0.075, 0.64)
  box(stone, ivory, 0, 0.71, 0.12, 2.6, 0.085, 0.69)
  for (let k = -10; k <= 10; k++)
    box(stone, k % 2 ? gold : rose, k * 0.106, 0.57, 0.398, 0.058, 0.058, 0.012).rotation.z = 0.785
  for (const d of [-1, 1]) box(stone, dark, 0, 0.754, 0.12 + d * 0.27, 2.54, 0.003, 0.008)
  for (let k = 0; k < 2; k++) {
    const g = new T.Group()
    g.position.set(k ? 2.46 : 0, 0, k ? 1.3 : -1.38)
    g.rotation.y = k ? -Math.PI / 2 : 0
    garden.add(g)
    // Terraces and irregular cypresses cut against an ivory sky.
    for (let i = 0; i < 50; i++) {
      const x = rand() * 34 - 17,
        z = -3 - rand() * 11,
        h = rand() * 5 + 1.3,
        r = 0.29 + rand() * 0.54
      const c = ['#234e45', '#54725c', '#193f42', '#738668'][i % 4]
      rod(g, c, v(x, -2, z), v(x, h - 1.5, z), r * 0.8, 0.002, 7)
      for (let j = 0; j < 12; j++) {
        const f = j / 12
        const b = mesh(
          g,
          new T.IcosahedronGeometry(1, 0),
          c,
          x + (rand() - 0.5) * r * 0.37,
          f * h - 1.96,
          z,
        )
        b.scale.set(r * (1 - f * 0.79), 0.26 + h * 0.18, r * (1 - f * 0.72))
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = rand() * 64 - 32,
        z = -17 - rand() * 12,
        h = rand() * 10
      box(g, rose, x, h / 2 - 3, z, 2, h, 2)
      if (i % 3 === 0) mesh(g, new T.ConeGeometry(1.52, 3, 5), slate, x, h - 1.5, z)
    }
    box(g, '#517366', 0, -2.5, -6, 38, 0.33, 14)
    // A few trails of leaves and poppies catch the light on the sill.
    for (let i = 0; i < 26; i++) {
      const x = rand() * 6 - 3,
        y = 0.76 + rand() * 0.34,
        z = rand() * 0.38 - 0.1
      rod(g, dark, v(x, 0.78, z), v(x - 0.16, y, z), 0.006)
      for (let j = 0; j < 8; j++) {
        const a = mesh(
          g,
          new T.IcosahedronGeometry(1, 0),
          j % 2 ? '#2d5146' : '#73934e',
          x - rand() * 0.24,
          y - rand() * 0.28,
          z,
        )
        a.scale.set(0.052, 0.104, 0.026)
        a.rotation.z = rand() * 3
      }
      if (i % 3 === 0)
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 0.4
          const b = mesh(
            g,
            new T.IcosahedronGeometry(0.042, 0),
            '#fe4929',
            x - 0.16 + 0.045 * Math.cos(a),
            y + 0.045 * Math.sin(a),
            z + 0.04,
          )
          b.scale.z = 0.5
        }
    }
  }
  batch(scene, stone, true)
  batch(scene, garden, false)
  scene.background = new T.Color('#ffe9c2')
  scene.fog = new T.FogExp2('#ffedc9', 0.063)
  const sun = new T.DirectionalLight(0xffe2bd, 3.6)
  sun.position.set(4, 5, -4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, bottom: -5, top: 5, near: 0.1, far: 16 })
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.0002
  const bounce = new T.DirectionalLight(0xfff6ed, 1.38)
  bounce.position.set(-5, 3, 2)
  scene.add(bounce, sun, new T.HemisphereLight(0xfff3ec, 0xb197b5, 1.47))
}
