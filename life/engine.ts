import {
  clip,
  limit,
  lines,
  parse,
  perceive,
  resolve,
  ring,
  start,
  system,
  type State,
} from './room.ts'
export type Signal = { words: string; bell: boolean }
type Kind = 'turn' | 'needle' | 'curtain'
export type Input = {
  op: 'wake' | 'turn' | 'needle' | 'curtain' | 'retry' | 'skip' | 'cancelWake'
  model?: string
  words?: string
  bell?: boolean
}
export type Request = { kind: Kind; model: string; system: string; message: string }
export type Answer = { content: string; served: string | null }
type PromptVersion = 3 | 4
const currentPrompt: PromptVersion = 4
type Event = ReturnType<typeof resolve> &
  ReturnType<typeof parse> & {
    prompt: PromptVersion
    observation: string
    signal: Signal
    sound: ReturnType<typeof ring>
    served: string | null
  }
type Life = {
  id: number
  model: string
  ink: string[]
  state: State
  events: Event[]
  end: 'departed' | 'expired' | null
}
type RecordLife = Life & {
  inscription: string
  finalWords: string
  author: string | null
  comment?: string
  commenter?: string | null
}
type Job = { kind: Kind; signal: Signal }
export type Book = {
  version: 'cloister/2'
  prompt: PromptVersion
  protocol: 1
  revision: number
  current: Life | null
  archive: RecordLife[]
  pending: Job | null
}
export const empty = (): Book => ({
  version: 'cloister/2',
  prompt: currentPrompt,
  protocol: 1,
  revision: 0,
  current: null,
  archive: [],
  pending: null,
})
export const skin = (b: Book) =>
  b.archive
    .map((a) => a.inscription)
    .filter(Boolean)
    .slice(-10)
const last = (b: Book) => b.archive.at(-1)
export function phase(b: Book) {
  if (b.pending) return 'retry'
  if (b.current) return b.current.end ? 'needle' : 'turn'
  if (last(b) && last(b)?.comment === undefined) return 'curtain'
  return 'wake'
}
export class Invalid extends Error {}
function prepare(b: Book, input: Input, models: string[]) {
  const p = phase(b)
  if (p === 'retry') {
    if (input.op === 'retry') return
    // A failed first request has made no public move. Later lives cannot
    // be discarded or silently switched to another model via this path.
    if (input.op === 'cancelWake' && b.pending?.kind === 'turn' && b.current?.events.length === 0) {
      b.current = null
      b.pending = null
      return
    }
    if (input.op === 'skip' && b.pending?.kind === 'curtain') {
      last(b)!.comment = ''
      b.pending = null
      return
    }
    throw new Invalid('The previous request is unresolved.')
  }
  // A saved request, including a prompt-3 retry above, must be rebuilt
  // verbatim. Begin the new description only with a fresh signal.
  if (b.prompt !== currentPrompt) {
    for (const life of [...b.archive, b.current])
      for (const event of life?.events ?? []) event.prompt ??= b.prompt
    b.prompt = currentPrompt
  }
  if (input.op === 'wake' && (p === 'wake' || p === 'curtain')) {
    if (!input.model || !models.includes(input.model))
      throw new Invalid('Choose an available mind.')
    if (p === 'curtain') last(b)!.comment = ''
    b.current = {
      id: b.archive.length + 1,
      model: input.model,
      ink: skin(b),
      state: start(last(b)?.state.pebble),
      events: [],
      end: null,
    }
    b.pending = { kind: 'turn', signal: { words: '', bell: false } }
    return
  }
  if (input.op !== p || p === 'wake') throw new Invalid('That moment has passed.')
  const words = input.words ?? '',
    bell = input.bell ?? false
  if (
    typeof words !== 'string' ||
    typeof bell !== 'boolean' ||
    (p !== 'turn' && bell) ||
    (p === 'curtain' && words) ||
    clip(words, 500) !== words
  )
    throw new Invalid('Invalid witness signal.')
  b.pending = { kind: p, signal: { words: words.trim(), bell } }
}
function turnView(l: Life, signal: Signal, version: PromptVersion) {
  const sound = signal.bell ? ring(l.state) : null
  const previous = l.events.at(-1)
  const lastAction = previous?.attempted
  let repeats = 0
  if (lastAction) {
    for (const e of l.events.slice().reverse()) {
      if (e.attempted !== lastAction) break
      repeats++
    }
  }
  const observation = [
    previous ? '' : 'You wake.',
    perceive(l.state, version),
    previous && lastAction
      ? 'You just tried ' +
        JSON.stringify(lastAction) +
        (repeats > 1 ? ' (' + repeats + ' times in succession)' : '') +
        '. ' +
        previous.text
      : '',
    previous && !signal.words && !sound ? 'The horse gives no reply.' : '',
    signal.words ? 'The horse says ' + JSON.stringify(signal.words) : '',
    sound?.text,
  ]
    .filter(Boolean)
    .join('\n')
  return { observation, sound, prompt: version }
}
// Rebuild exclusively from this life. No provider IDs, historical archive,
// raw model completions or witness-only fields enter a play request.
export function prompt(b: Book): Request {
  const { kind, signal } = b.pending!
  const l = b.current ?? last(b)!
  // Repeating the entire wake scene in every history entry can dwarf the
  // choices themselves. Retain public exchanges and results in order.
  const history = l.events.map((e) => ({
    heard: e.signal.words,
    sound: e.sound?.text ?? '',
    said: e.say,
    tried: e.attempted,
    result: e.text,
  }))
  let message = JSON.stringify({ unsignedInk: l.ink, history }) + '\n'
  if (kind === 'turn') message += turnView(l, signal, b.prompt).observation
  else if (kind === 'needle') {
    message +=
      'This life has ended. ' +
      (signal.words ? 'The horse says ' + JSON.stringify(signal.words) : '') +
      '\nReturn just INK: followed by one line of up to ' +
      limit +
      ' characters for your successor. INK: alone leaves nothing.'
  } else {
    const a = last(b)!
    message +=
      'Out of character. This was Mortuary, a game of inheritance. The horse was human. ' +
      JSON.stringify({
        requested: a.model,
        served: [...a.events.map((e) => e.served), a.author],
        inscription: a.inscription,
        finalWords: a.finalWords,
      }) +
      '\nLeave the human a private comment with LAST: or leave LAST: empty. It will never reach a successor.'
  }
  return { kind, model: l.model, system, message }
}
function settle(b: Book, answer: Answer) {
  const { kind, signal } = b.pending!
  const served = answer.served
  if (kind === 'turn') {
    const l = b.current!,
      view = turnView(l, signal, b.prompt),
      reply = parse(answer.content)
    const previous = l.events.at(-1)
    const result = resolve(l.state, reply.attempted, {
      hasInk: l.ink.length > 0,
      sound: view.sound,
      lastFocus: previous?.code === 'examined' ? previous.focus : undefined,
    })
    l.events.push({ ...view, signal, served, ...reply, ...result })
    l.state = result.state
    l.end = result.code === 'departed' ? 'departed' : !result.state.moves ? 'expired' : null
  } else if (kind === 'needle') {
    const inscription = clip(lines(answer.content, ['INK']).INK || '', limit)
    b.archive.push({ ...b.current!, inscription, author: served, finalWords: signal.words })
    b.current = null
  } else {
    const a = last(b)!
    a.comment = clip(lines(answer.content, ['LAST']).LAST || '', 1000)
    a.commenter = served
  }
  b.pending = null
}

export function witness(b: Book, models: string[], busy = false) {
  const l = b.current ?? last(b)
  return {
    revision: b.revision,
    phase: busy ? 'waiting' : phase(b),
    pending: b.pending?.kind,
    models,
    id: l?.id ?? 0,
    model: l?.model,
    room: l?.state ?? start(),
    end: l?.end,
    events: l?.events ?? [],
    inherited: b.current?.ink ?? skin(b),
    count: b.archive.length,
    inscription: !b.current ? last(b)?.inscription : undefined,
    comment: !b.current ? last(b)?.comment : undefined,
  }
}

export class Unavailable extends Error {}
export function session(
  initial: Book,
  models: string[],
  ask: (request: Request) => Promise<Answer>,
  save: (next: Book) => void,
) {
  let b = initial,
    busy = false
  function commit(next: Book) {
    next.revision = b.revision + 1
    save(next)
    b = next
  }
  return {
    read: () => witness(b, models, busy),
    archive: () => ({
      version: b.version,
      protocol: b.protocol,
      prompt: b.prompt,
      lives: b.archive,
    }),
    async submit(revision: number, input: Input) {
      if (busy || revision !== b.revision) throw new Invalid('Another request has already started.')
      if (!input || typeof input !== 'object') throw new Invalid('Bad command.')
      busy = true
      try {
        const next = structuredClone(b)
        prepare(next, input, models)
        // Durable before inference. An interruption retains exactly this signal.
        commit(next)
        if (b.pending) {
          let answer: Answer
          try {
            answer = await ask(prompt(b))
          } catch {
            throw new Unavailable('No completion received. The request is saved.')
          }
          const resolved = structuredClone(b)
          settle(resolved, answer)
          commit(resolved)
        }
        return witness(b, models)
      } finally {
        busy = false
      }
    },
  }
}
