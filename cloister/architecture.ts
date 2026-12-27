import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import limestone from './paint/limestone.webp'
import ivory from './paint/ivory.webp'
import flax from './paint/flax.webp'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const pigments = new Map<string, T.MeshLambertMaterial>()
type Surface = 'stone' | 'bone' | 'linen' | 'brass' | 'plain'
const sheets = new Map<Surface, T.Texture>()
export async function loadPaint() {
  const loader = new T.TextureLoader()
  await Promise.all(
    (
      [
        ['stone', limestone],
        ['bone', ivory],
        ['linen', flax],
      ] as const
    ).map(async ([key, url]) => {
      const map = await loader.loadAsync(url)
      map.wrapS = map.wrapT = T.MirroredRepeatWrapping
      map.anisotropy = 4
      map.colorSpace = T.SRGBColorSpace
      sheets.set(key, map)
    }),
  )
}

// Static architecture is batched in room coordinates. Bone retains its local
// coordinates as the jaw turns. Linen follows the cut of the individual pieces.
export function ink(color: string, surface: Surface = 'plain', painted = false) {
  const key = color + surface + painted
  if (!pigments.has(key)) {
    const mat = new T.MeshLambertMaterial({ color, side: T.DoubleSide, vertexColors: painted })
    const map = sheets.get(surface === 'brass' ? 'bone' : surface)
    mat.customProgramCacheKey = () => surface
    mat.onBeforeCompile = (s) => {
      if (map) {
        s.uniforms.wash = { value: map }
        const varying = 'varying vec3 grainAt; varying vec3 grainNormal; varying vec2 thread;\n'
        s.vertexShader =
          varying +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
 #include <begin_vertex>
 grainAt=position*${surface === 'bone' ? '2.9' : surface === 'brass' ? '9.' : '0.53'}+vec3(.43,.27,.36);
 grainAt+=.046*sin(grainAt.zxy*8.+2.*grainAt.yzx)+.012*sin(grainAt.yzx*19.);
 grainNormal=normal; thread=uv;
 `,
          )
        s.fragmentShader =
          varying +
          'uniform sampler2D wash;\n' +
          s.fragmentShader
            .replace(
              '#include <map_fragment>',
              `
 vec3 axis=pow(abs(grainNormal),vec3(5.));
 axis/=max(dot(axis,vec3(1.)),.001);
 vec3 paint=${
   surface === 'linen'
     ? 'texture2D(wash,thread).rgb'
     : `
 texture2D(wash,grainAt.zy).rgb*axis.x+
 texture2D(wash,grainAt.xz).rgb*axis.y+
 texture2D(wash,grainAt.xy).rgb*axis.z`
 };
 vec3 veil=texture2D(wash,grainAt.xy*.53+grainAt.zz*vec2(.38,.53)+.87).rgb;
 diffuseColor.rgb*=mix(paint,veil,${surface === 'stone' ? '.30' : '0.'})*1.32;
 float tooth=dot(paint,vec3(.27,.56,.17));
 `,
            )
            .replace(
              '#include <normal_fragment_maps>',
              `
 #include <normal_fragment_maps>
 normal=normalize(normal-vec3(dFdx(tooth),dFdy(tooth),0.)*.73);
 `,
            )
      }
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 ${
   surface === 'brass'
     ? `
 vec3 r=reflect(-normalize(vViewPosition),normal);
 float window=pow(max(0.,dot(r,normalize(vec3(-.53,.69,.45)))),8.);
 float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 float gild=smoothstep(.38,.57,tooth);
 outgoingLight*=.70+.54*gild;
 outgoingLight+=vec3(1.,.68,.28)*(.20*rim+.68*window+.31*smoothstep(.85,.88,window))*(.25+gild);
 `
     : ''
 }
 float l=dot(outgoingLight,vec3(.26,.63,.11));
 vec3 seed=fract(gl_FragCoord.xyx*.1031);
 seed+=dot(seed,seed.yzx+33.33);
 float dust=fract((seed.x+seed.y)*seed.z)-.5;
 float stroke=sin(dot(gl_FragCoord.xy,vec2(1.46,1.03))+normal.y*4.);
 float tone=sqrt(l)+.031*dust+.007*stroke;
 float stopTone=floor(8.*tone+.5)/8.;
 outgoingLight*=mix(1.,(stopTone*stopTone+.03)/(l+.03),.37);
 outgoingLight=outgoingLight*vec3(.99,.98,.94);
 outgoingLight*=mix(vec3(.52,.70,.92),vec3(1.07,1.,.97),smoothstep(.025,.28,l));
 outgoingLight+=vec3(.002,.003,.006);
 outgoingLight*=1.+.16*dust+.052*stroke;
 float contour=abs(dot(normal,normalize(vViewPosition)));
 outgoingLight*=mix(.32,1.,smoothstep(.04,.17,contour));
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
    const m = new T.Mesh(
      mergeGeometries(geos),
      ink('#' + (mat as T.MeshLambertMaterial).color.getHexString(), 'stone'),
    )
    m.receiveShadow = m.castShadow = shadow
    scene.add(m)
  })
}
export function build(scene: T.Scene) {
  const stone = new T.Group(),
    ivory = '#f5f1e4',
    ash = '#c4c6bf',
    slate = '#778282'
  let seed = 574
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // A drawing contains marks for things the mason has not built.
  const points: number[] = [],
    tint: number[] = []
  function pen(a: T.Vector3, b: T.Vector3, ink = 0.28) {
    points.push(...a.toArray(), ...b.toArray())
    for (const c of [ink, ink + 0.08 * rand()]) tint.push(c * 0.94, c, c * 0.97)
  }
  function stroke(path: T.Vector3[], ink = 0.16) {
    for (let i = 1; i < path.length; i++) pen(path[i - 1], path[i], ink)
  }
  // The quill doubles back and catches in a few places. These extra marks
  // occupy real depth and taper independently along each length of masonry.
  let scratch = 186
  const dip = () => (scratch = Math.imul(scratch, 16807) >>> 0) / 4294967296
  function quill(path: T.Vector3[], width: number) {
    const edge = new T.CatmullRomCurve3(path)
    const phase = 6.28 * dip(),
      start = 0.03 + 0.52 * dip(),
      length = 0.19 + 0.25 * dip()
    const g = new T.TubeGeometry(edge, 48, 1, 4)
    const pos = g.attributes.position
    for (let i = 0; i <= 48; i++) {
      const t = i / 48
      const p = edge.getPointAt(t)
      const pressure = Math.max(0, 1 - (Math.abs(t - start - length * 0.5) * 2) / length)
      const w =
        width *
        (0.047 + 0.13 * Math.sin(phase + 11 * t) ** 8 + pressure ** 0.64) *
        (0.65 + 0.5 * dip())
      const drift = 0.011 * Math.sin(t * 7 + phase) + 0.007 * Math.cos(t * 21 + phase)
      for (let k = 0; k < 5; k++) {
        const j = i * 5 + k
        const pt = v()
          .fromBufferAttribute(pos, j)
          .lerp(p, 1 - w)
        pos.setXYZ(j, pt.x + drift, pt.y + 0.007 * Math.sin(phase + t * 15), pt.z - drift * 0.62)
      }
    }
    mesh(stone, g, '#394449')
  }
  function curve(path: T.Vector3[], r: number, col = ash) {
    mesh(stone, new T.TubeGeometry(new T.CatmullRomCurve3(path), 20, r, 6, false), col)
  }
  function hoop(x: number, y: number, z: number, r: number, a: number, b: number, d = 0.15) {
    stroke(
      Array.from({ length: 73 }, (_, j) =>
        v(x + r * Math.cos(a + ((b - a) * j) / 72), y, z + r * Math.sin(a + ((b - a) * j) / 72)),
      ),
      d,
    )
  }
  function pier(x: number, z: number, floor: number, h: number, r: number, full: boolean) {
    const top = floor + h
    if (full) {
      turn(
        stone,
        ash,
        x,
        floor,
        z,
        [
          [1.55 * r, -13],
          [1.55 * r, 0.06],
          [1.35 * r, 0.11],
          [r, 0.24],
          [r, h - 0.26],
          [r * 1.45, h - 0.12],
          [r * 1.55, h - 0.08],
          [r * 1.55, h],
        ],
        12,
      )
      for (const angle of [0.5, 2.4, 4.85, 5.86]) {
        const x1 = x + r * 1.12 * Math.cos(angle),
          z1 = z + r * 1.12 * Math.sin(angle)
        quill([v(x1, -0.31, z1), v(x1, top * 0.48, z1), v(x1, top + 0.07, z1)], 0.023)
      }
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3,
          dx = r * Math.cos(a),
          dz = r * Math.sin(a)
        const p = v(x + dx, floor + 0.12, z + dz)
        rod(stone, ivory, p, v(x + dx, top - 0.12, z + dz), 0.19 * r, 0.17 * r, 6)
      }
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        dx = r * 1.01 * Math.cos(a),
        dz = r * 1.01 * Math.sin(a)
      pen(
        v(x + dx, floor - rand() * 8, z + dz),
        v(x + dx, top + (j % 4 === 0 ? rand() * 3 : 0), z + dz),
        j % 3 ? 0.21 : 0.44,
      )
    }
    for (let k = 0; k < 3; k++) {
      const height = top - 0.11 * k
      pen(
        v(x - r * (2 + rand() * 3), height, z),
        v(x + r * (2 + rand() * 3), height, z),
        0.29 + 0.11 * k,
      )
    }
    for (let i = 0; i < 4; i++) hoop(x, top - 0.047 * i, z, r * (1.56 - i * 0.135), 0, Math.PI * 2)
  }
  // Two circular arcs meet at each apex. Keep some crowns as unfilled studies.
  function arcade(
    x: number,
    z: number,
    yaw: number,
    n: number,
    w: number,
    floor: number,
    h: number,
    solid: number,
  ) {
    const point = (u: number, y: number, offset = 0) =>
      v(
        x + u * Math.cos(yaw) - offset * Math.sin(yaw),
        floor + y,
        z + u * Math.sin(yaw) + offset * Math.cos(yaw),
      )
    for (let i = 0; i <= n; i++) {
      const p = point(i * w, 0)
      pier(p.x, p.z, floor, h, w * 0.044, i <= solid)
      if (i === n) break
      for (const sign of [-1, 1]) {
        const half = (radius: number, offset: number, angle = Math.PI / 3) =>
          Array.from({ length: 20 }, (_, j) => {
            const t = (j / 19) * angle
            return point(
              (i + 0.5) * w + sign * (Math.cos(t) * radius - 0.5 * w),
              h + Math.sin(t) * radius,
              offset,
            )
          })
        if (i < solid) {
          quill(half(w * 1.047, 0.037), 0.024)
          quill(half(w * 0.954, 0.076), 0.019)
          curve(half(w, 0), w * 0.044, ash)
          curve(half(0.972 * w, 0.075, Math.acos(0.5 / 0.972)), w * 0.013, ivory)
        }
        for (const dr of [-0.055, -0.036, 0, 0.046, 0.062])
          stroke(
            half(w * (1 + dr), 0.05, Math.acos(0.5 / (1 + dr)) + 0.047 * rand()),
            dr === 0 ? 0.45 : 0.13,
          )
        for (let j = 0; j < 17; j++) {
          const a = ((j / 16) * Math.PI) / 3
          const tick = (s: number) =>
            point((i + 0.5) * w + sign * (Math.cos(a) * s - 0.5 * w), h + Math.sin(a) * s, 0.09)
          pen(tick(w * 0.95), tick(w * (1.05 + 0.06 * rand())), 0.29)
        }
      }
      if (i === solid || i === solid - 1) {
        const centre = point((i + 0.5) * w, h + 0.863 * w)
        for (let j = 0; j < 3; j++) {
          const s = (j + 1) * 0.015
          pen(centre.clone().add(v(-0.67, s, 0)), centre.clone().add(v(0.95, s, 0)), 0.34)
        }
        for (const side of [-1, 1]) {
          const foot = point((i + 0.5 + side * 0.5) * w, h)
          pen(foot.clone().lerp(centre, 0.83), foot.clone().lerp(centre, 1.23), 0.36)
        }
      }
      pen(point(i * w - 0.28, h), point((i + 1) * w + 0.31, h), 0.52)
      if (i % 2 === 0) pen(point((i + 0.5) * w, -1), point((i + 0.5) * w, h + w * 1.46), 0.54)
    }
  }
  arcade(-5.4, -2.03, -1.16, 6, 3.75, -3.2, 4.26, 3)
  arcade(-17, -13, -0.16, 10, 3.65, -6, 6.5, 1)
  arcade(-4.2, 9.84, -1.72, 5, 4.86, -2.8, 4.4, 1)
  arcade(-11, 14.84, -1.24, 8, 3.4, -4, 4.65, 2)

  // A flight of radial steps opens over the lower walk.
  for (let j = 0; j < 34; j++) {
    const a = -j * 0.067 - 0.12,
      b = a - 0.068,
      y = 0.128 * j
    const polar = (r: number, t: number, dy = 0) =>
      v(-3.46 + r * Math.cos(t), y + dy, 0.26 + r * Math.sin(t))
    const coords: number[] = []
    const tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3) =>
      coords.push(...a.toArray(), ...b.toArray(), ...c.toArray())
    const quad = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
      tri(a, b, c)
      tri(a, c, d)
    }
    const r = 4.38,
      R = 6.41
    quad(polar(r, a), polar(R, a), polar(R, b), polar(r, b))
    quad(polar(r, a), polar(R, a), polar(R, a, -0.165), polar(r, a, -0.165))
    quad(polar(r, a), polar(r, b), polar(r, b, -0.27), polar(r, a, -0.398))
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.computeVertexNormals()
    if (j < 10) mesh(stone, g, ivory)
    else if (j < 16) {
      const line = mesh(scene, g, ivory)
      line.material = ink(ivory, 'stone').clone()
      line.material.transparent = true
      line.material.opacity = (16 - j) / 7
      line.material.depthWrite = false
      line.material.side = T.DoubleSide
      line.renderOrder = 17 - j
    }
    pen(polar(r - 0.12, a, 0.002), polar(R + rand() * 0.25, a, 0.002), 0.19)
    pen(polar(r, a), polar(r, a, -0.38), 0.09)
    pen(polar(r, a), polar(r, b), 0.11)
    if (j % 5 === 0) pen(polar(r - 0.9, a), polar(R + 1, a), 0.39)
    if (j === 8 || j === 16) hoop(-3.46, y, 0.26, r, a - 0.96, a + 0.11, 0.26)
    if (j > 9) {
      pen(polar(r, b), polar(R + 0.15, b), 0.2)
      pen(polar(r, a, -0.15), polar(R, a, -0.15), 0.39)
      pen(polar(R, a, -0.15), polar(R, a, 0.1), 0.28)
      for (let k = 0; k < 11; k++) {
        const radius = r + rand() * 0.57
        pen(polar(radius, a), polar(radius - 0.07, a, -0.13), 0.23)
      }
    }
  }
  // Floor tapers out into untouched paper.
  // Two shallow steps tie the old round landing into the lower court.
  turn(
    stone,
    ash,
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
  const landing = mesh(stone, new T.CircleGeometry(3.1, 96), ivory, 0, -0.012, 2.48)
  landing.rotation.x = -Math.PI / 2
  for (let i = 0; i < 13; i++) {
    const a = 0.8 * rand() + 3.25
    hoop(0, -0.009, 2.48, 2.85 + 0.46 * rand(), a, a + rand() * 1.54, 0.18 + 0.45 * rand())
  }
  for (let j = 0; j < 3; j++) {
    hoop(0, -0.009, 2.48, 2.92 + 0.074 * j, 2.47 - rand(), 3.9, 0.25)
  }
  for (let i = 0; i < 28; i++) {
    const a = i * 0.23
    pen(
      v(2.79 * Math.cos(a), -0.009, 2.48 + 2.79 * Math.sin(a)),
      v(3.56 * Math.cos(a), -0.009, 2.48 + 3.56 * Math.sin(a)),
      0.27,
    )
  }
  // A single limestone table, with a radiused end and an undercut lip.
  const deck = turn(
    stone,
    ivory,
    0,
    0,
    0.57,
    [
      [0.42, -0.05],
      [0.41, 0.15],
      [0.29, 0.49],
      [0.37, 0.55],
      [0.71, 0.68],
      [0.98, 0.707],
      [1, 0.752],
      [0.99, 0.756],
      [0, 0.756],
    ],
    100,
  )
  const pos = deck.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const k = Math.hypot(x, z) / Math.max(0.00001, Math.pow(x ** 4 + z ** 4, 0.25))
    pos.setXYZ(i, 1.4 * x * k, pos.getY(i), 0.372 * z * k)
  }
  deck.geometry.computeVertexNormals()
  const deckPt = (a: number, y: number, s = 1) => {
    const r = s / Math.pow(Math.cos(a) ** 4 + Math.sin(a) ** 4, 0.25)
    return v(1.4 * r * Math.cos(a), y, 0.57 + 0.372 * r * Math.sin(a))
  }
  for (const y of [0.706, 0.716, 0.756]) {
    stroke(
      Array.from({ length: 120 }, (_, i) => deckPt(i * 0.053, y, 1.002)),
      0.053,
    )
  }
  for (let j = 0; j < 110; j++) {
    const a = rand() * Math.PI
    pen(deckPt(a, 0.7, 0.98), deckPt(a + 0.027, 0.76, 1.002), 0.19)
  }
  for (let j = 0; j < 6; j++) {
    const a = rand() * 0.16
    pen(
      v(-1.6 + rand() * 0.4, 0.758, 0.845 + a),
      v(-0.9 + rand() * 0.81, 0.758, 0.845 + a - 0.013),
      0.3,
    )
  }
  for (let j = 0; j < 15; j++) {
    const x = -0.82 + 0.024 * j + rand() * 0.014
    pen(v(x, 0.758, 0.84), v(x + 0.035, 0.758, 0.814 - 0.107 * rand()), 0.046)
  }
  batch(scene, stone, true)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  scene.add(
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.79,
        depthWrite: false,
      }),
    ),
  )
  scene.background = new T.Color('#fffcf0')
  scene.fog = new T.FogExp2('#f1efe4', 0.055)
  const sun = new T.DirectionalLight(0xfff5e3, 2.14)
  sun.position.set(-4, 6, -3)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, bottom: -4, top: 4, near: 0.1, far: 18 })
  sun.shadow.normalBias = 0.006
  sun.shadow.bias = -0.0001
  const bounce = new T.DirectionalLight(0xfff4df, 0.85)
  bounce.position.set(4, 3, 4)
  scene.add(sun, bounce, new T.HemisphereLight(0xe4f1ff, 0x978b83, 0.94))
}
