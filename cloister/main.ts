import { courtyard } from './court.ts'
import { engraving } from './drawing.ts'
import * as T from 'three'
import { v, build, loadPaint } from './architecture.ts'
import { incarnation, witness } from './actors.ts'
import { play } from './play.ts'
import type { View } from './client.ts'

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const canvas = document.querySelector('canvas')!
const eyes = button('eyes'),
  side = button('side')
let audio: AudioContext | undefined
function enableSound() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  void audio.resume().catch(() => {})
}
function sound(muted: boolean) {
  if (!audio) return
  const ac = audio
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
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  await loadPaint()
  build(scene)
  const air = courtyard(scene)
  const { skull, rig, chime, wrap, jaw, clapper } = await witness(scene)
  const actor = incarnation(scene)
  const cam = new T.PerspectiveCamera(57, 1, 0.035, 60)
  rig.add(cam)
  const print = engraving(renderer, scene, cam)
  let dirty = true
  let reverse = false,
    yaw = 0,
    pitch = 0
  function frameCamera() {
    dirty = true
    cam.layers.set(0)
    cam.layers.enable(reverse ? 1 : 2)
    const aspect = cam.aspect
    const hfov = reverse ? 70 : 87
    cam.fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(Math.tan(T.MathUtils.degToRad(hfov / 2)) / T.MathUtils.clamp(aspect, 0.79, 1.81)),
    )
    if (reverse) {
      cam.position.set(1.61, -0.087, -0.235)
      cam.lookAt(v(0.03, 1.51, 1.77))
    } else {
      cam.position.set(0, 0, 0)
      cam.rotation.set(-0.302, 0.17, 0, 'YXZ')
    }
    // Small lateral lean around the same viewpoint provides near-field parallax.
    cam.translateX(-0.19 * yaw)
    cam.translateY(0.11 * pitch)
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
    if (e.target instanceof Element && e.target.closest('input, select, textarea, dialog')) return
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
      reverse ? 0.17 : 0.43,
    )
    pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.003, -0.21, 0.4)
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
  let struck = -10,
    busy = false
  const now = () => performance.now() * 0.001
  let settled: (() => void) | undefined
  async function stage(next: View, previous?: View) {
    const changedLife = previous?.id !== next.id
    const event = next.events.at(-1)
    const heard = !changedLife && next.events.length === previous?.events.length + 1 && event?.sound
    if (heard) {
      if (!still) struck = now()
      sound(heard.muted)
      // Sound belongs to the horse's signal, while the old pose is still on screen.
      if (!still) await new Promise((resolve) => setTimeout(resolve, 340))
    }
    if (!changedLife && next.room.linen === previous?.room.linen) return
    actor.move(now() - (changedLife ? 1 : 0), next.room.linen)
    busy = true
    await new Promise<void>((resolve) => {
      settled = resolve
    })
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const motion = button('motion')
  let moving = !still,
    last = now(),
    airTime = 0
  function showMotion() {
    motion.textContent = moving ? 'Ⅱ' : '▷'
    motion.title = moving ? 'Pause courtyard motion' : 'Play courtyard motion'
    motion.setAttribute('aria-label', motion.title)
    dirty = true
  }
  motion.onclick = () => {
    moving = !moving
    last = now()
    showMotion()
  }
  showMotion()
  view(false)
  let shadowAt = -1
  renderer.setAnimationLoop(() => {
    const t = now()
    if (!dirty && !busy && t - struck > 1.65 && (!moving || t - last < 0.038)) return
    if (moving) airTime += Math.min(0.125, t - last)
    last = t
    if (dirty || busy || t - shadowAt > 0.19 || t - struck < 1.65) {
      renderer.shadowMap.needsUpdate = true
      shadowAt = t
    }
    dirty = false
    const finished = actor.draw(still ? t + 1 : t, wrap, airTime)
    skull.rotation.z = 0.029 * Math.sin(airTime * 1.12) + 0.009 * Math.sin(airTime * 1.84)
    skull.position.y = -0.33 + 0.012 * Math.sin(airTime * 1.42)
    if (finished && busy) {
      busy = false
      settled?.()
      settled = undefined
    }
    const elapsed = t - struck
    const swing = still || elapsed > 1.36 ? 0 : Math.exp(-elapsed * 3) * Math.sin(elapsed * 22)
    chime.rotation.z = swing * 0.58
    clapper.position.x = -0.027 * swing
    jaw.rotation.x = -0.078 + (still ? 0 : 0.044 * swing)
    air(airTime)
    print()
  })
  await play(stage, enableSound)
}
run().catch((e) => {
  document.querySelector('#title')!.textContent = 'Could not open the cloister'
  document.querySelector('#detail')!.textContent = String(e)
  button('reload').hidden = false
  button('reload').onclick = () => location.reload()
  console.error(e)
})
