// The renderer and the model see the same locations. No time or camera state lives here.
export const things = {
  bench: { portable: false, wearable: false, surface: true, actions: [] },
  linen: { portable: true, wearable: true, surface: false, actions: ['wrap', 'dip', 'wring'] },
  bell: { portable: false, wearable: false, surface: false, actions: ['ring', 'muffle'] },
  fountain: { portable: false, wearable: false, surface: false, actions: ['touch', 'listen'] },
  pebble: { portable: true, wearable: false, surface: false, actions: ['slide'] },
  stairs: { portable: false, wearable: false, surface: true, actions: ['depart'] },
} as const

export type Site = 'bench' | 'fountain' | 'stairs'
export type Place = 'bench' | 'hand' | 'wrist' | 'bell'
export type Pebble = 'under' | 'aside' | 'hand' | 'bench' | 'stairs'
export type State = { at: Site; linen: Place; damp: boolean; pebble: Pebble; moves: number }
export const start = (trace: Pebble = 'under'): State => ({
  at: 'bench',
  linen: 'bench',
  damp: false,
  pebble: trace === 'hand' ? 'under' : trace,
  moves: 25,
})
export const script = [
  'take linen',
  'wear linen',
  'remove linen',
  'wrap linen around bell',
  'unwrap bell',
  'put linen on bench',
] as const
export const pebbleSite = (s: State): Site =>
  s.pebble === 'under' || s.pebble === 'aside' ? 'fountain' : s.pebble === 'hand' ? s.at : s.pebble
export const linenSite = (s: State): Site =>
  s.linen === 'bench' || s.linen === 'bell' ? 'bench' : s.at
export const location = {
  bench: 'at the bench, beside the horse',
  fountain: 'by the fountain, two steps below the bench',
  stairs: 'at the foot of the stairs',
}
export const daylight =
  'A red sun hangs over white arches. The stairs end in a black opening between a stone thumb and forefinger.'
export const describe = (s: State) => {
  const cloth = s.damp ? 'wet red linen' : 'red linen'
  return {
    bench: 'A strip of ' + cloth + ' lies on the stone bench.',
    hand: 'You hold the ' + cloth + '.',
    wrist: 'The ' + cloth + ' is wound around your wrist.',
    bell: 'The ' + cloth + ' is wrapped around the mouth of the bell.',
  }[s.linen]
}
const stone = {
  under: '',
  aside: 'The flat pebble lies beside the splash.',
  stairs: 'A flat pebble rests on the first stair.',
  bench: 'A flat pebble sits on the bench.',
  hand: 'You hold the flat pebble.',
}
export const distantWater = (s: State) =>
  s.pebble === 'under'
    ? 'A faint ticking comes from the fountain.'
    : 'Water splashes on the paving.'
export function water(s: State) {
  if (s.pebble === 'under') return 'One stream misses the rim and ticks against a flat pebble.'
  return 'One stream misses the rim and splashes on the paving. ' + stone[s.pebble]
}

// Only use this on our own descriptions, never on either player's words.
export const thirdPerson = (line: string) =>
  line.replace(/\bYou\b/g, 'They').replace(/\byour\b/g, 'their')

export function courtDescription(s: State, end?: 'departed' | 'expired' | null) {
  // The water gives away the cause of the ticking only at close range.
  const departed = end === 'departed'
  const near = !departed && s.at === 'fountain'
  const figure = end === 'expired' ? 'The hooded figure slumps ' : 'A hooded figure stands '
  return [
    departed ? 'The figure has gone up the stairs.' : figure + location[s.at] + '.',
    daylight,
    'A horse skull floats above the bench. A brass bell hangs from its cheek.',
    departed && (s.linen === 'hand' || s.linen === 'wrist') ? '' : thirdPerson(describe(s)),
    near ? thirdPerson(water(s)) : distantWater(s),
    near || (departed && s.pebble === 'hand') ? '' : thirdPerson(stone[s.pebble]),
  ]
    .filter(Boolean)
    .join(' ')
}

export function attempt(s: State, raw: string) {
  if (s.moves === 0) return { state: s, ok: false, text: 'This life has ended.' }
  const cost = { ...s, moves: s.moves - 1 }
  const cmd = raw.trim().toLowerCase()
  const { linen, bench, bell } = things
  const move = (where: Place) => {
    const state = { ...cost, linen: where }
    return { state, ok: true, text: describe(state) }
  }
  const refuse = (text: string) => ({ state: cost, ok: false, text })
  const near = s.at === 'bench'
  const occupied = 'You are holding the pebble. Put it down first.'
  if (cmd === 'take linen') {
    if (s.linen !== 'bench') return refuse(describe(s))
    if (!near) return refuse('The linen is out of reach. Go back to the bench.')
    if (s.pebble === 'hand') return refuse(occupied)
    if (linen.portable) return move('hand')
  }
  if (cmd === 'remove linen' && s.linen === 'wrist') {
    if (s.pebble === 'hand') return refuse(occupied)
    return move('hand')
  }
  if (cmd === 'unwrap bell' && s.linen === 'bell') {
    if (!near) return refuse('The bell is out of reach. Go back to the horse.')
    if (s.pebble === 'hand') return refuse(occupied)
    return move('hand')
  }
  if (s.linen === 'hand') {
    if (cmd === 'wear linen' && linen.wearable) return move('wrist')
    if (cmd === 'put linen on bench' && bench.surface)
      return near ? move('bench') : refuse('The bench is out of reach.')
    if (
      cmd === 'wrap linen around bell' &&
      linen.actions.includes('wrap') &&
      bell.actions.includes('muffle')
    )
      return near ? move('bell') : refuse('The bell is out of reach. Go back to the horse.')
  }
  return refuse('Nothing moves. ' + describe(cost))
}
export function ring(s: State) {
  if (!things.bell.actions.includes('ring')) return null
  const muted = s.linen === 'bell'
  return {
    muted,
    text: muted ? 'A dull tap inside the cloth.' : 'A bright note lingers under the arches.',
  }
}
