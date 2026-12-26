import * as T from 'three'
import { v, build, loadPaint } from './architecture.ts'
import { incarnation, witness } from './actors.ts'
import { start, attempt, ring, script, describe } from './world.ts'

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const line = document.querySelector('#line')!,
  count = document.querySelector('#count')!
const canvas = document.querySelector('canvas')!
const eyes = button('eyes'),
  side = button('side'),
  bell = button('ring'),
  step = button('step'),
  reset = button('reset')
let audio: AudioContext | undefined
function sound(muted: boolean) {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  const ac = audio
  void ac.resume()
  const t = ac.currentTime
  for (const [hz, vol, life] of [
    [690, 0.098, 2.25],
    [1384, 0.036, 1.35],
    [1835, 0.022, 0.9],
    [2881, 0.014, 0.63],
    [4472, 0.008, 0.3],
  ]) {
    const gain = ac.createGain(),
      osc = ac.createOscillator()
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(vol * (muted ? (hz > 1000 ? 0.12 : 0.68) : 1), t + 0.006)
    const end = t + life * (muted ? 0.068 : 1)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(gain).connect(ac.destination)
    osc.start(t)
    osc.stop(end + 0.01)
  }
}

async function run() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  await loadPaint()
  build(scene)
  const { rig, chime, wrap, jaw, clapper } = await witness(scene)
  const actor = incarnation(scene)
  const cam = new T.PerspectiveCamera(57, 1, 0.035, 60)
  rig.add(cam)
  let dirty = true
  let reverse = false,
    yaw = 0,
    pitch = 0
  function frameCamera() {
    dirty = true
    cam.layers.set(0)
    cam.layers.enable(reverse ? 1 : 2)
    const aspect = cam.aspect
    const hfov = reverse ? 68 : 76
    cam.fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(Math.tan(T.MathUtils.degToRad(hfov / 2)) / T.MathUtils.clamp(aspect, 0.74, 1.99)),
    )
    if (reverse) {
      cam.position.set(1.61, -0.087, -0.235)
      cam.lookAt(v(0.03, 1.51, 1.77))
    } else {
      cam.position.set(0, 0, 0)
      cam.rotation.set(-0.438, 0.118, 0, 'YXZ')
    }
    cam.rotateY(yaw)
    cam.rotateX(pitch)
    cam.updateProjectionMatrix()
  }
  function view(b: boolean) {
    reverse = b
    yaw = pitch = 0
    eyes.setAttribute('aria-pressed', String(!b))
    side.setAttribute('aria-pressed', String(b))
    frameCamera()
  }
  eyes.onclick = () => view(false)
  side.onclick = () => view(true)
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'v' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey)
      view(!reverse)
  })
  let lastX = 0,
    lastY = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    lastX = e.clientX
    lastY = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw = T.MathUtils.clamp(
      yaw + (e.clientX - lastX) * 0.003,
      reverse ? -0.11 : -0.018,
      reverse ? 0.11 : 0.27,
    )
    pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.003, -0.12, 0.19)
    lastX = e.clientX
    lastY = e.clientY
    frameCamera()
  }
  canvas.ondblclick = () => view(reverse)
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    frameCamera()
  }).observe(canvas)
  let state = start(),
    index = 0,
    struck = -10,
    busy = false
  const now = () => performance.now() * 0.001
  function caption() {
    count.textContent = 'Scripted life  ·  ' + state.moves + ' moves left'
    bell.disabled = step.disabled = busy
    step.textContent = index < script.length ? 'Next move' : 'Replay'
    step.title = script[index] ?? 'Restart the study'
    line.textContent = describe(state)
  }
  function restart() {
    dirty = true
    index = 0
    state = start()
    struck = -10
    busy = false
    actor.move(now() - 1, state.linen)
    caption()
  }
  restart()
  step.onclick = () => {
    if (busy) return
    if (index === script.length) {
      restart()
      return
    }
    const result = attempt(state, script[index++])
    state = result.state
    actor.move(now(), state.linen)
    busy = true
    caption()
  }
  reset.onclick = () => {
    restart()
    view(false)
  }
  bell.onclick = () => {
    const event = ring(state)
    if (!event) return
    line.textContent = event.text
    struck = now()
    sound(event.muted)
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  view(false)
  renderer.setAnimationLoop(() => {
    if (!dirty && !busy && now() - struck > 1.65) return
    dirty = false
    const t = now()
    const finished = actor.draw(still ? t + 1 : t, wrap)
    if (finished) step.disabled = bell.disabled = busy = false
    const elapsed = t - struck
    const swing = still || elapsed > 1.36 ? 0 : Math.exp(-elapsed * 3) * Math.sin(elapsed * 22)
    chime.rotation.z = swing * 0.58
    clapper.position.x = -0.027 * swing
    jaw.rotation.x = -0.078 + (still ? 0 : 0.044 * swing)
    renderer.render(scene, cam)
  })
}
run().catch((e) => {
  count.textContent = 'Unable to start the study'
  line.textContent = String(e)
  console.error(e)
})
