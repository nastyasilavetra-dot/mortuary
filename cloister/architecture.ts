import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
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
    const m = new T.Mesh(
      mergeGeometries(geos),
      ink('#' + (mat as T.MeshLambertMaterial).color.getHexString(), 'stone'),
    )
    m.receiveShadow = m.castShadow = shadow
    scene.add(m)
  })
}
export function build(scene: T.Scene) {
  const stone = new T.Group()
  const lime = '#c6c4bc',
    ash = '#a5a5a0',
    edge = '#ded9cd',
    slate = '#505764',
    dark = '#272c35'
  let seed = 148
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const block = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
  ) => mesh(stone, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z)
  box(stone, dark, 0, -0.14, 1, 14, 0.2, 14)
  for (let j = -3; j < 6; j++)
    for (let i = -4; i <= 4; i++)
      block(
        [slate, '#464c54', '#56585b'][Math.floor(rand() * 3)],
        i * 1.55 + (j % 2) * 0.51,
        -0.051,
        j * 1.13,
        1.546,
        0.1,
        1.126,
        0.006,
      )
  // Recessed masonry. The tall slit is the only daylight opening.
  function wall(x: number, z: number, w: number, yaw: number, shade: string) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    stone.add(g)
    box(g, shade, 0, 7, -0.18, w, 14.6, 0.35)
    for (let j = 0; j < 19; j++) {
      const n = Math.ceil(w / 2.25)
      let start = -w / 2
      for (let i = 0; i < n; i++) {
        const end = i === n - 1 ? w / 2 : -w / 2 + (w / n) * (i + 0.76 + 0.48 * rand())
        box(
          g,
          shade,
          (start + end) / 2,
          0.36 + j * 0.72,
          0,
          end - start - 0.009,
          0.712,
          0.073 + rand() * 0.024,
        )
        start = end
      }
    }
    for (const [h, d, y] of [
      [0.37, 0.32, 0.185],
      [0.054, 0.39, 0.39],
      [0.038, 0.34, 0.441],
      [0.018, 0.2, 1.44],
    ])
      box(g, shade, 0, y, 0.015, w, h, d)
  }
  wall(1.46, -2.85, 7.88, 0, '#929391')
  wall(-4.58, -2.85, 1.84, 0, ash)
  wall(0, 5.15, 11, Math.PI, '#858889')
  wall(-5.35, 1.15, 8, Math.PI / 2, slate)
  wall(5.35, 1.15, 8, -Math.PI / 2, ash)
  block(ash, -3.07, 0.235, -2.88, 1.18, 0.47, 0.39)
  block(edge, -3.07, 0.5, -2.82, 1.22, 0.08, 0.6)
  // Clustered shafts run out of the frame. Deep mouldings gather at their feet.
  function pier(x: number, z: number) {
    for (const [size, h, y] of [
      [0.84, 0.19, 0.095],
      [0.77, 0.055, 0.22],
      [0.69, 0.52, 0.5],
      [0.72, 0.045, 0.78],
      [0.64, 0.082, 0.84],
    ])
      block(ash, x, y, z, size, h, size)
    for (const [dx, dz, r] of [
      [0, 0, 0.295],
      [0.24, 0, 0.095],
      [-0.24, 0, 0.095],
      [0, 0.24, 0.095],
      [0, -0.24, 0.095],
    ]) {
      turn(
        stone,
        lime,
        x,
        0,
        z,
        [
          [r * 1.1, 0.86],
          [r * 1.12, 0.901],
          [r, 0.94],
          [r, 0.98],
          [r * 1.04, 1],
          [r * 1.04, 1.02],
          [r, 1.035],
          [r, 14],
        ],
        16,
      )
    }
  }
  for (const x of [-4.17, -2, 1.45, 4.45]) pier(x, -2.54)
  for (const z of [-1.2, 1.65, 4.5]) pier(-3.95, z)
  for (const x of [-2.52, 0.65, 3.82]) pier(x, 4.85)
  // Narrow fillets cut the light along the shafts.
  for (const x of [-4.17, -2, 1.45, 4.45]) {
    for (const d of [-1, 1]) {
      block(lime, x + 0.182 * d, 7.46, -2.31, 0.046, 13, 0.072)
      block(ash, x + 0.142 * d, 7.46, -2.274, 0.029, 13, 0.031)
    }
  }
  for (let j = 0; j < 2; j++)
    block(ash, 0, 0.073 + j * 0.148, -2.34 - j * 0.24, 10.8, 0.145, 1.51 - j * 0.64)
  // A single cut slab, with a thumb-worn bevel and a narrow rebate.
  for (const x of [-0.94, 0.94]) {
    block(ash, x, 0.31, 0.57, 0.267, 0.62, 0.51)
    block(ash, x, 0.065, 0.57, 0.39, 0.13, 0.63)
    block(lime, x, 0.56, 0.57, 0.41, 0.093, 0.605)
  }
  block(ash, 0, 0.606, 0.57, 2.64, 0.1, 0.66)
  block(dark, 0, 0.663, 0.57, 2.7, 0.017, 0.708, 0.002)
  block(edge, 0, 0.711, 0.57, 2.77, 0.09, 0.785, 0.015)
  for (let i = 0; i < 23; i++) {
    const x = -0.86 + i * 0.014 + rand() * 0.012
    if (i === 6 || i === 11 || i === 18) continue
    const len = 0.028 + rand() * 0.106
    rod(stone, '#756b62', v(x, 0.756, 0.916), v(x + 0.015, 0.756, 0.916 - len), 0.0019, 0.0004, 4)
  }
  batch(scene, stone, true)
  scene.background = new T.Color('#fffef1')
  scene.fog = new T.FogExp2('#c3c7cd', 0.038)
  const sun = new T.DirectionalLight(0xfff2d6, 5.35)
  sun.position.set(-5.45, 6.3, -6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, bottom: -5, top: 5, near: 0.1, far: 21 })
  sun.shadow.normalBias = 0.004
  sun.shadow.bias = -0.00005
  const skylight = new T.DirectionalLight(0xdbe5ff, 1.86)
  skylight.position.set(-4, 4, -2)
  const bounce = new T.DirectionalLight(0xffe6c8, 0.63)
  bounce.position.set(3, 2, 3)
  scene.add(sun, skylight, bounce, new T.HemisphereLight(0xe0edff, 0x827e89, 0.84))
}
