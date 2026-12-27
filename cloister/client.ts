import { session, empty, type Book } from '../life/engine.ts'
import { husk } from '../life/minds.ts'

type Game = ReturnType<typeof session>
export type View = ReturnType<Game['read']>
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
export function connect(warn: () => void): Driver {
  if (document.documentElement.hasAttribute('data-server'))
    return {
      read: () => request('state'),
      archive: () => request('archive'),
      submit: (revision, input) => request('command', { revision, ...input }),
    }
  const key = 'mortuary-3d-cloister-1'
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    warn()
  }
  const initial: Book = raw ? JSON.parse(raw) : empty()
  if (initial.version !== 'cloister/1') throw Error('Unknown save version.')
  const game = session(initial, ['Husk'], husk, (next) => {
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      warn()
    }
  })
  return { read: async () => game.read(), archive: async () => game.archive(), submit: game.submit }
}
