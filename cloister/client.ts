import { session, empty, type Book } from '../life/engine.ts'
import { router, freeId } from './router.ts'
import { husk } from '../life/minds.ts'

type Game = ReturnType<typeof session>
export type View = ReturnType<Game['read']>
// A restored page, a cancelled opening and a jump by several turns must only
// reconstruct the current pose. None should repeat an old gesture or signal.
export function newExchange(next: View, previous?: View) {
  if (!previous) return false
  return next.id === previous.id
    ? next.events.length === previous.events.length + 1
    : next.id === previous.id + 1 && next.events.length === 1
}
type Driver = {
  [K in keyof Game]: (...args: Parameters<Game[K]>) => Promise<Awaited<ReturnType<Game[K]>>>
}

async function request(path: string, data?: unknown) {
  const result = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : undefined,
  )
  const value = await result.json()
  if (!result.ok) throw Error(value.error || 'Could not reach the journal.')
  return value
}

// A failed server request must never wake a different, local incarnation.
export function connect(warn: () => void): Driver & { live?: ReturnType<typeof router> } {
  if (document.documentElement.hasAttribute('data-server'))
    return {
      read: () => request('state'),
      archive: () => request('archive'),
      submit: (revision, input) => request('command', { revision, ...input }),
    }
  const key = 'mortuary-3d-cloister-2'
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    warn()
  }
  const initial: Book = raw ? JSON.parse(raw) : empty()
  if (initial.version !== 'cloister/2') throw Error('Unknown save version.')
  const live = router()
  const models = ['Husk']
  const previous = initial.current?.model ?? initial.archive.at(-1)?.model
  if (freeId(previous)) models.push(previous)
  const game = session(
    initial,
    models,
    (req) => (req.model === 'Husk' ? husk(req) : live.ask(req)),
    (next) => {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        warn()
      }
    },
  )
  return {
    live,
    read: async () => game.read(),
    archive: async () => game.archive(),
    async submit(revision, input) {
      if (input.op === 'wake' && freeId(input.model) && !models.includes(input.model))
        models.push(input.model)
      try {
        return await game.submit(revision, input)
      } catch (error) {
        if (game.read().phase === 'retry' && live.failure()) throw Error(live.failure())
        throw error
      }
    },
  }
}
