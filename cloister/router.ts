import { provider } from '../life/minds.ts'
import type { Request } from '../life/engine.ts'

const api = 'https://openrouter.ai/api/v1/'
const defaults = [
  'nvidia/nemotron-3.5-lightning:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
]
export const freeId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-z0-9_.-]+\/[a-z0-9_.-]+:free$/i.test(id)
type Listing = {
  id?: unknown
  architecture?: { input_modalities?: string[]; output_modalities?: string[] }
  pricing?: { prompt?: string; completion?: string; request?: string }
}
export function choices(data: Listing[]) {
  return data
    .flatMap(({ id, architecture, pricing }) =>
      freeId(id) &&
      architecture?.input_modalities?.includes('text') &&
      architecture.output_modalities?.includes('text') &&
      Number(pricing?.prompt) === 0 &&
      Number(pricing?.completion) === 0 &&
      Number(pricing?.request ?? 0) === 0
        ? [id]
        : [],
    )
    .sort()
}
const el = (id: string) => document.getElementById(id)!
export function router() {
  const dialog = el('connection') as HTMLDialogElement
  const token = el('token') as HTMLInputElement
  const list = el('models') as HTMLSelectElement
  const problem = el('problem')
  const note = el('catalogue')
  let secret = ''
  let pending: AbortController | undefined
  function clear() {
    secret = ''
    token.value = ''
    el('auth').hidden = false
    el('forget').hidden = true
  }
  window.addEventListener('pagehide', clear)
  el('forget').onclick = () => {
    clear()
    token.focus()
  }

  function populate(ids: string[], preferred?: string) {
    list.replaceChildren()
    for (const id of ids) list.add(new Option(id.replace(/:free$/, ''), id))
    list.value = [preferred, ...defaults].find((id) => id && ids.includes(id)) || ids[0] || ''
  }
  async function choose(preferred?: string, locked = false): Promise<string> {
    if (dialog.open) return ''
    if (locked && !freeId(preferred)) throw Error('Unrecognised model in this save.')
    problem.hidden = true
    el('auth').hidden = !!secret
    el('forget').hidden = !secret
    el('use').textContent = locked ? 'Continue' : 'Use model'
    list.disabled = locked
    const use = el('use') as HTMLButtonElement
    use.disabled = !locked
    token.value = ''
    let finish: (id: string) => void
    const choice = new Promise<string>((resolve) => {
      finish = resolve
    })
    const close = (id = '') => {
      pending?.abort()
      pending = undefined
      token.value = ''
      dialog.close()
      finish(id)
    }
    dialog.oncancel = (e) => {
      e.preventDefault()
      close()
    }
    el('cancel').onclick = () => close()
    const offline = !locked && preferred && preferred !== 'Husk'
    el('back').textContent = offline ? 'Use Husk' : 'Cancel'
    el('back').onclick = () => {
      if (offline) clear()
      close(offline ? 'Husk' : '')
    }
    if (locked) {
      populate([preferred!])
      note.textContent = 'This life belongs to the model above.'
    } else {
      populate(defaults, preferred)
      note.textContent = 'Checking the free catalogue…'
      const controller = (pending = new AbortController())
      const timeout = setTimeout(() => controller.abort(), 8000)
      list.disabled = true
      fetch(api + 'models', { credentials: 'omit', redirect: 'error', signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw Error()
          const ids = choices((await response.json()).data)
          if (!ids.length) throw Error()
          if (pending !== controller) return
          populate(ids, preferred)
          note.textContent = 'You can change models until the first move.'
        })
        .catch(() => {
          if (pending === controller)
            note.textContent = 'Could not refresh the list. Showing three known free endpoints.'
        })
        .finally(() => {
          clearTimeout(timeout)
          if (pending === controller) list.disabled = use.disabled = false
        })
    }
    el('use').onclick = () => {
      if (list.disabled && !locked) return
      if (!secret && !token.value.trim()) {
        problem.textContent = 'Enter a key for this tab.'
        problem.hidden = false
        token.focus()
        return
      }
      if (!freeId(list.value)) return
      secret ||= token.value.trim()
      close(list.value)
    }
    el('auth').onsubmit = (e) => {
      e.preventDefault()
      el('use').click()
    }
    dialog.showModal()
    return choice
  }
  let failure = ''
  async function ask(request: Request) {
    if (!freeId(request.model) || !secret) throw Error('Choose a free model first.')
    failure = 'OpenRouter could not be reached. Check the connection and retry.'
    const send: typeof fetch = async (url, init) => {
      const response = await fetch(url, {
        ...init,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      const status = response.status
      if (status === 401 || status === 403) {
        clear()
        failure = 'OpenRouter refused access. Check your key and provider permissions, then retry.'
      } else if (status === 429) failure = 'OpenRouter rate limit reached. Wait before retrying.'
      else if (status === 404 || status === 503)
        failure = 'This model is unavailable. No move was spent.'
      else if (!response.ok) failure = 'OpenRouter returned HTTP ' + status + '. No move was spent.'
      else failure = 'No usable response from OpenRouter. Retry this exchange.'
      return response
    }
    const result = await provider(api + 'chat/completions', secret, send)(request)
    failure = ''
    return result
  }
  return { choose, ask, ready: () => !!secret, failure: () => failure }
}
