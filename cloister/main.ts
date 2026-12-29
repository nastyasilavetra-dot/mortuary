import { prefs } from './settings.ts'
import { courtyard } from './court.ts'
import { screenPrint } from './drawing.ts'
import * as T from 'three'
import { build } from './architecture.ts'
import { witness } from './actors.ts'
import { incarnation } from './movement.ts'
import { audio, enableSound } from './sound.ts'
import { start, ring } from './world.ts'
import { horse, stand, shoulder, skullCenter, frame } from './places.ts'
import { play } from './play.ts'
import { newExchange, type View } from './client.ts'
import type { Input } from '../life/engine.ts'

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const canvas = document.querySelector('canvas')!
const eyes = button('eyes'),
  side = button('side')
async function run() {
  const now = () => performance.now() * 0.001
  let struck = -10,
    speaking = -10
  function giveSignal(input: Input, state: View) {
    enableSound()
    audio?.water(state.room.pebble === 'under')
    if (input.op !== 'turn' && input.op !== 'needle') return
    // Ring against the cloth as it was when the horse acted. A slow request,
    // Retry and a later unwrapping cannot move or repeat the strike.
    if (input.bell) {
      const hit = ring(state.room)
      if (hit) audio?.ring(hit.muted)
      struck = now()
    }
    if (input.words?.trim()) speaking = now()
  }
  const context = canvas.getContext('webgl2', { antialias: false })
  if (!context) {
    document.querySelector<HTMLElement>('#noView')!.hidden = false
    let onStone = true
    prefs.onChange = () => {
      enableSound()
      audio?.water(onStone)
    }
    return play(async (next) => {
      onStone = next.room.pebble === 'under'
      audio?.water(onStone)
    }, giveSignal)
  }
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  build(scene)
  const air = courtyard(scene)
  const { skull, chime, wrap, jaw, clapper } = await witness(scene)
  const actor = incarnation(scene)
  const cam = new T.PerspectiveCamera(57, 1, 0.035, 60)
  scene.add(cam)
  const feet = stand.bench.clone()
  const print = screenPrint(renderer, scene, cam)
  let dirty = true
  let reverse = false,
    yaw = 0,
    pitch = 0
  function frameCamera() {
    dirty = true
    cam.layers.set(0)
    cam.layers.enable(reverse ? 1 : 2)
    const { fov, tilt } = frame(cam.aspect, reverse)
    cam.fov = fov
    if (reverse) {
      cam.position.copy(shoulder(feet))
      cam.lookAt(skullCenter)
    } else {
      cam.position.copy(horse)
      cam.rotation.set(tilt, 0.128, 0, 'YXZ')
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
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') return view(reverse)
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    if (e.key === 'ArrowLeft') yaw += 0.06
    if (e.key === 'ArrowRight') yaw -= 0.06
    if (e.key === 'ArrowUp') pitch += 0.06
    if (e.key === 'ArrowDown') pitch -= 0.06
    yaw = T.MathUtils.clamp(yaw, reverse ? -0.11 : -0.018, reverse ? 0.17 : 0.43)
    pitch = T.MathUtils.clamp(pitch, -0.21, 0.4)
    frameCamera()
  }
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    // One fragment per printed dot, enlarged by an integer number of
    // device pixels. Retain the exact aspect of the visible canvas.
    const pitch = Math.max(1, Math.round(devicePixelRatio * Math.max(0.76, w / 837, h / 1150)))
    const scale = devicePixelRatio / pitch
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
    cam.aspect = w / h
    frameCamera()
  }).observe(canvas)
  let busy = false,
    since = 0,
    duration = 0,
    step = 0
  let eventCode = '',
    eventIntent: string | null = null,
    heardContact = true
  let settled: (() => void) | undefined
  async function stage(next: View, previous?: View) {
    const changedLife = previous?.id !== next.id
    const event = next.events.at(-1)
    const animate = newExchange(next, previous)
    if (previous && !changedLife && previous.events.length === next.events.length) return
    const before = changedLife ? start(previous?.room.pebble) : (previous?.room ?? next.room)
    duration = actor.cue(before, next.room, event, next.inherited, next.end === 'expired')
    since =
      animate && !prefs.still ? Math.max(now(), struck + 0.31, speaking + 0.2) : now() - duration
    step = 0
    eventCode = event?.code ?? ''
    eventIntent = event?.intent ?? null
    heardContact = !animate || prefs.still
    busy = true
    await new Promise<void>((resolve) => {
      settled = resolve
    })
  }
  button('finish').onclick = () => {
    since = now() - duration
    heardContact = true
  }
  let last = now(),
    airTime = 0
  prefs.onChange = () => {
    if (since) enableSound()
    if (prefs.still) {
      since = now() - duration
      heardContact = true
    }
    last = now()
    dirty = true
  }
  view(false)
  let shadowAt = -1
  renderer.setAnimationLoop(() => {
    const t = now()
    if (
      !dirty &&
      !busy &&
      t - struck > 1.65 &&
      t - speaking > 0.85 &&
      (!prefs.moving || t - last < 0.038)
    )
      return
    if (prefs.moving) airTime += Math.min(0.125, t - last)
    last = t
    if (dirty || busy || t - shadowAt > 0.19 || t - struck < 1.65) {
      renderer.shadowMap.needsUpdate = true
      shadowAt = t
    }
    dirty = false
    const elapsedMotion = prefs.still ? duration : Math.max(0, t - since)
    const pose = actor.draw(elapsedMotion, wrap, airTime)
    feet.copy(pose.at)
    if (reverse && busy) frameCamera()
    if (!pose.finished && pose.step > step) {
      step = pose.step
      audio?.step(pose.at.x, pose.at.z, pose.climbing)
    }
    if (!heardContact && elapsedMotion > duration * 0.46) {
      audio?.touch(eventCode, eventIntent)
      heardContact = true
    }
    audio?.water(pose.onStone)
    skull.rotation.z = 0.029 * Math.sin(airTime * 1.12) + 0.009 * Math.sin(airTime * 1.84)
    skull.position.y = -0.33 + 0.012 * Math.sin(airTime * 1.42)
    if (pose.finished && busy) {
      busy = false
      settled?.()
      settled = undefined
    }
    const elapsed = t - struck
    const swing =
      prefs.still || elapsed > 1.36 ? 0 : Math.exp(-elapsed * 3) * Math.sin(elapsed * 22)
    chime.rotation.z = swing * 0.58
    clapper.position.x = -0.027 * swing
    jaw.rotation.x = -0.078 + (prefs.still ? 0 : 0.044 * swing)
    if (!prefs.still && t - speaking < 0.83)
      jaw.rotation.x +=
        0.092 * Math.sin(((t - speaking) * Math.PI) / 0.83) * Math.sin((t - speaking) * 21)
    air(airTime, pose.onStone)
    print()
  })
  await play(stage, giveSignal)
}
run().catch((e) => {
  document.querySelector('#status')!.classList.remove('sr')
  document.querySelector<HTMLElement>('#status')!.hidden = false
  document.querySelector('#status')!.textContent = 'Could not open the cloister. ' + String(e)
  button('reload').hidden = false
  button('reload').onclick = () => location.reload()
  console.error(e)
})
