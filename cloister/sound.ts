import { prefs } from './settings.ts'

// Short, unpitched Foley and a quiet, continuous water bed. Only a deliberate
// witness signal can excite the bell. Nothing here is a clock for the game.
function build(ac: AudioContext) {
  const effects = ac.createGain(),
    bell = ac.createGain()
  const court = ac.createGain()
  effects.connect(court)
  bell.connect(court)
  court.connect(ac.destination)
  // Two early returns from stone. No feedback loop or sustained drone.
  for (const [seconds, gain, pan] of [
    [0.037, 0.135, 0.63],
    [0.086, 0.078, -0.48],
  ]) {
    const reflection = ac.createDelay(0.1),
      level = ac.createGain(),
      side = ac.createStereoPanner()
    reflection.delayTime.value = seconds
    level.gain.value = gain
    side.pan.value = pan
    court.connect(reflection).connect(level).connect(side).connect(ac.destination)
  }
  const noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function source(frequency: number, q: number, pan: number) {
    const stream = ac.createBufferSource()
    stream.buffer = noise
    stream.loop = true
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = frequency
    band.Q.value = q
    const level = ac.createGain(),
      space = ac.createStereoPanner()
    space.pan.value = pan
    stream.connect(band).connect(level).connect(space).connect(effects)
    return { stream, level: level.gain }
  }
  function rustle(hz: number, q: number, pan: number, volume: number, duration: number, offset = 0) {
    const { stream, level } = source(hz, q, pan)
    const t = ac.currentTime + offset
    level.setValueAtTime(0.00001, t)
    level.exponentialRampToValueAtTime(volume, t + Math.min(0.023, duration * 0.13))
    level.exponentialRampToValueAtTime(0.00001, t + duration)
    stream.start(t, Math.random() * 3)
    stream.stop(t + duration + 0.01)
  }
  const low = source(525, 0.86, -0.36),
    spray = source(2910, 0.85, -0.52)
  low.level.value = 0.029
  spray.level.value = 0.005
  low.stream.start()
  spray.stream.start(0, 1.1)
  let under = true
  let timer: ReturnType<typeof setTimeout> | undefined
  function drip() {
    if (under) {
      rustle(1690 + Math.random() * 440, 5, -0.49, 0.096, 0.074)
      rustle(748, 4, -0.41, 0.127, 0.102, 0.006)
    } else {
      rustle(3180, 1.1, -0.53, 0.034, 0.12)
    }
    timer = setTimeout(drip, 580 + Math.random() * 420)
  }
  function mix() {
    const active = !document.hidden
    bell.gain.setTargetAtTime(Number(active && prefs.sound !== 'none'), ac.currentTime, 0.025)
    const audible = active && prefs.sound === 'all'
    effects.gain.setTargetAtTime(Number(audible), ac.currentTime, 0.025)
    if (!audible && timer) {
      clearTimeout(timer)
      timer = undefined
    }
    if (audible && !timer) timer = setTimeout(drip, 710)
  }
  document.addEventListener('visibilitychange', mix)
  mix()
  return {
    mix,
    water(onStone: boolean) {
      if (onStone === under) return
      under = onStone
      spray.level.setTargetAtTime(under ? 0.005 : 0.013, ac.currentTime, 0.14)
    },
    step(x: number, z: number, stair: boolean) {
      const pan = Math.max(-0.8, Math.min(0.8, x * 0.26))
      const near = 1 / (1 + 0.119 * Math.hypot(x, z - 2.31))
      rustle((stair ? 162 : 118) + Math.random() * 12, 1.23, pan, 0.56 * near, 0.19)
      rustle(stair ? 1130 : 810, 0.78, pan, 0.074 * near, 0.136, 0.014)
      rustle(1620, 1.1, pan, 0.024 * near, 0.096, 0.079)
    },
    touch(code: string, intent: string | null) {
      if (code === 'moved') rustle(1890, 0.9, 0.11, 0.044, 0.51)
      if (code === 'pebble') rustle(720, 1.6, -0.37, 0.083, 0.23)
      if (
        code === 'water' ||
        (code === 'touched' && (intent === 'drink' || intent === 'touch fountain'))
      )
        rustle(2400, 1.2, -0.47, 0.061, 0.37)
    },
    ring(muted: boolean) {
      const t = ac.currentTime
      for (const [hz, vol, life] of [
        [690, 0.093, 2.25],
        [1011, 0.026, 0.61],
        [1396, 0.045, 1.35],
        [1835, 0.029, 0.9],
        [2881, 0.016, 0.63],
        [3633, 0.009, 0.48],
        [4472, 0.013, 0.3],
      ]) {
        const gain = ac.createGain(),
          osc = ac.createOscillator()
        osc.frequency.value = hz
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(vol * (muted ? (hz > 1000 ? 0.12 : 0.68) : 1), t + 0.006)
        const end = t + life * (muted ? 0.068 : 1)
        gain.gain.exponentialRampToValueAtTime(0.0001, end)
        osc.connect(gain).connect(bell)
        osc.start(t)
        osc.stop(end + 0.01)
      }
    },
  }
}

let context: AudioContext | undefined
export let audio: ReturnType<typeof build> | undefined
export function enableSound() {
  if (!window.AudioContext) return
  if (prefs.sound === 'none') return audio?.mix()
  try {
    context ??= new AudioContext()
    if (!audio) audio = build(context)
    else audio.mix()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    /* The transcript still reports every strike. */
  }
}
