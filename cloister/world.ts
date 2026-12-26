// A single interaction test. Camera and elapsed time never enter this module.
export const things = {
  bench: { portable: false, wearable: false, surface: true, actions: [] },
  linen: { portable: true, wearable: true, surface: false, actions: ['wrap'] },
  bell: { portable: false, wearable: false, surface: false, actions: ['ring', 'muffle'] },
} as const

export type Place = 'bench' | 'hand' | 'wrist' | 'bell'
export type State = { linen: Place; moves: number }
export const start = (): State => ({ linen: 'bench', moves: 25 })
export const script = [
  'take linen',
  'wear linen',
  'remove linen',
  'wrap linen around bell',
  'unwrap bell',
  'put linen on bench',
] as const
export const describe = (s: State) =>
  ({
    bench: 'A strip of red linen lies on the stone bench.',
    hand: 'You hold the red linen. The brass bell hangs within reach.',
    wrist: 'The linen is wound around your wrist. The bell is bare.',
    bell: 'The linen is wrapped tight around the mouth of the bell.',
  })[s.linen]

export function attempt(s: State, raw: string) {
  if (s.moves === 0) return { state: s, ok: false, text: 'The study has ended.' }
  const cost = { ...s, moves: s.moves - 1 }
  const cmd = raw.trim().toLowerCase()
  const { linen, bench, bell } = things
  const move = (where: Place) => {
    const state = { ...cost, linen: where }
    return { state, ok: true, text: describe(state) }
  }
  if (cmd === 'take linen' && s.linen === 'bench' && linen.portable) return move('hand')
  if (cmd === 'remove linen' && s.linen === 'wrist') return move('hand')
  if (cmd === 'unwrap bell' && s.linen === 'bell') return move('hand')
  if (s.linen === 'hand') {
    if (cmd === 'wear linen' && linen.wearable) return move('wrist')
    if (cmd === 'put linen on bench' && bench.surface) return move('bench')
    if (
      cmd === 'wrap linen around bell' &&
      linen.actions.includes('wrap') &&
      bell.actions.includes('muffle')
    )
      return move('bell')
  }
  return { state: cost, ok: false, text: 'Nothing moves. ' + describe(cost) }
}

export function ring(s: State) {
  if (!things.bell.actions.includes('ring')) return null
  const muted = s.linen === 'bell'
  return {
    muted,
    text: muted ? 'A dull tap inside the cloth.' : 'A bright note lingers under the arches.',
  }
}
