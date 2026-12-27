import { connect, type View } from './client.ts'
import type { Input } from '../life/engine.ts'

const el = (id: string) => document.getElementById(id)!
const btn = (id: string) => el(id) as HTMLButtonElement
const mind = el('mind') as HTMLSelectElement
const words = el('words') as HTMLInputElement
const book = el('book') as HTMLDialogElement
const entries = el('entries')
const num = (n: number) => String(n).padStart(2, '0')
const failed = (e: View['events'][number]) => ['unknown', 'refused'].includes(e.code)
const action = (e: View['events'][number]) =>
  e.attempted ? (failed(e) ? 'Failed · ' : '') + e.attempted : e.say ? 'Speech only' : 'No action'
// The engine writes second-person observations for the incarnation.
// In the horse's account, make it clear whose hands did the work.
function result(e: View['events'][number]) {
  if (e.intent === 'ring') return 'Only you can ring the bell.'
  if (e.code === 'unknown') return 'The room could not interpret the attempt.'
  return e.text
    .replace(/\bYou\b/g, 'They')
    .replace(/\byou\b/g, 'they')
    .replace(/\byour\b/g, 'their')
}
function add(parent: HTMLElement, tag: string, text: string, style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = text
  parent.append(node)
  return node
}
function history(parent: HTMLElement, events: View['events']) {
  events.forEach((e, i) => {
    const page = add(parent, 'article', '')
    add(page, 'small', 'Move ' + num(i + 1) + ' / ' + (e.served || 'Unreported mind'))
    if (i) {
      const signal = [e.signal.words && '“' + e.signal.words + '”', e.sound?.text]
        .filter(Boolean)
        .join(' ')
      add(page, 'p', 'Horse · ' + (signal || 'Silence'), 'aside')
    }
    if (e.say) add(page, 'p', '“' + e.say + '”')
    add(page, 'strong', action(e))
    add(page, 'p', result(e))
  })
}

export async function play(
  stage: (next: View, previous?: View) => Promise<void>,
  enableSound: () => void,
) {
  const game = connect(() => (el('warning').hidden = false))
  let state = await game.read()
  let section = 'brief',
    readId = 0,
    busy = false
  function alertUser(err: unknown) {
    el('error').hidden = !err
    el('error').textContent = err instanceof Error ? err.message : String(err || '')
  }
  async function page(id: string, reset = true) {
    section = id
    const serial = ++readId
    for (const name of ['brief', 'current', 'skin', 'past'])
      btn(name).setAttribute('aria-pressed', String(id === name))
    if (reset) el('pages').scrollTop = 0
    el('world').hidden = id !== 'brief'
    entries.hidden = id === 'brief'
    entries.replaceChildren()
    if (id === 'current') {
      if (!state.id) return void add(entries, 'p', 'The first life has yet to begin.')
      add(entries, 'small', 'Life ' + num(state.id) + ' · ' + state.model)
      history(entries, state.events)
      if (state.end)
        add(entries, 'h3', state.end === 'departed' ? 'Left by the stairs' : 'Time ran out')
    }
    if (id === 'skin') {
      add(entries, 'small', 'Readable ink · ' + state.inherited.length + ' / 10')
      add(
        entries,
        'p',
        state.inherited.length ? 'Oldest first. No signatures.' : 'The skin is bare.',
        'aside',
      )
      for (const line of state.inherited) add(entries, 'article', line)
    }
    if (id === 'past') {
      try {
        const data = await game.archive()
        if (serial !== readId) return
        if (!data.lives.length) return void add(entries, 'p', 'No completed lives yet.')
        add(entries, 'small', 'Completed lives · ' + data.lives.length)
        for (const life of [...data.lives].reverse()) {
          const item = add(entries, 'details', '')
          add(
            item,
            'summary',
            'Life ' + num(life.id) + ' · ' + life.model + ' · ' + life.events.length + ' moves',
          )
          if (life.ink.length) add(item, 'p', 'Woke with · ' + life.ink.join(' / '), 'aside')
          add(item, 'small', life.end === 'departed' ? 'Left by the stairs' : 'Time ran out')
          if (life.finalWords) add(item, 'p', 'Horse · ' + life.finalWords, 'aside')
          add(item, 'p', 'Inscription · ' + (life.inscription || 'No mark'))
          if (life.comment) add(item, 'p', 'Private last word · ' + life.comment, 'aside')
          history(item, life.events)
        }
        const save = add(entries, 'button', 'Export completed lives') as HTMLButtonElement
        save.id = 'export'
        save.onclick = () => {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
          )
          a.download = 'mortuary-lives.json'
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 1000)
        }
      } catch {
        add(entries, 'p', 'Could not read the archive. Reopen Past lives to try again.')
      }
    }
  }
  btn('records').disabled = false
  function open(id: string) {
    book.showModal()
    void page(id)
    btn(id).focus()
  }
  btn('records').onclick = () => open('brief')
  for (const id of ['brief', 'current', 'skin', 'past']) btn(id).onclick = () => void page(id)
  btn('close').onclick = () => book.close()
  book.onclick = (e) => {
    if (e.clientX < book.getBoundingClientRect().left) book.close()
  }
  for (const name of state.models)
    mind.add(new Option(name === 'Husk' ? 'Husk · scripted' : name, name))
  if (state.model && state.models.includes(state.model)) mind.value = state.model
  const live = game.live
  let selection = mind.value
  if (live) {
    mind.add(new Option('OpenRouter…', '@router'))
    mind.onchange = async () => {
      if (mind.value !== '@router') {
        selection = mind.value
        return
      }
      mind.value = selection
      const id = await live.choose(selection)
      if (!id) return
      if (!Array.from(mind.options).some((o) => o.value === id))
        mind.add(new Option(id.replace(/:free$/, ''), id), mind.options.length - 1)
      selection = mind.value = id
    }
  }
  let ring = false
  function compose() {
    btn('ring').setAttribute('aria-pressed', String(ring))
    btn('send').textContent =
      state.phase === 'needle'
        ? 'Offer the needle'
        : words.value.trim()
          ? ring
            ? 'Speak & ring'
            : 'Speak'
          : ring
            ? 'Ring bell'
            : 'Silence'
  }
  words.oninput = compose
  btn('ring').onclick = () => {
    ring = !ring
    compose()
  }
  function controls(enabled: boolean) {
    const p = state.phase
    el('actions').hidden = !enabled || !['wake', 'curtain'].includes(p)
    btn('ask').hidden = p !== 'curtain'
    el('reply').hidden = !enabled || !['turn', 'needle'].includes(p)
    btn('ring').hidden = p !== 'turn'
    el('recovery').hidden = !enabled || p !== 'retry'
    btn('skip').hidden = state.pending !== 'curtain'
    btn('another').hidden = state.pending !== 'turn' || !!state.events.length
  }
  function paint() {
    const { phase: p, id, model, events, end, room, comment, inscription } = state
    const e = events.at(-1)
    const detail = el('detail')
    const log = btn('log')
    const first = !id
    const finished = !!end && inscription !== undefined
    const next = p === 'wake' || p === 'curtain'
    el('info').scrollTop = 0
    document.querySelector('footer')!.removeAttribute('aria-busy')
    el('meta').textContent = first
      ? 'Life 01   ·   25 moves'
      : 'Life ' +
        num(id) +
        '   ·   ' +
        model +
        '   ·   ' +
        (end
          ? end === 'departed'
            ? 'Left by the stairs'
            : 'Time ran out'
          : room.moves + ' moves left')
    el('meta').toggleAttribute('data-urgent', !end && room.moves <= 3)
    log.hidden = false
    log.textContent = first ? 'What the horse knows' : 'Read this life'
    log.onclick = () => open(first ? 'brief' : 'current')
    detail.replaceChildren()
    if (finished) el('meta').append(' · Inscription')
    if (first) {
      el('title').textContent = 'You are the funeral horse.'
      detail.textContent = 'The incarnation moves first. You decide what to tell them.'
    } else if (finished) {
      el('title').textContent = inscription
        ? '“' + inscription + '”'
        : 'They left the skin untouched.'
      detail.textContent = comment
        ? 'Private last word · ' + comment
        : p === 'curtain'
          ? 'The ink is settled. You may ask for a private last word before the next life.'
          : 'No last word. The next life can begin.'
    } else if (e) {
      el('title').textContent = e.say ? '“' + e.say + '”' : action(e)
      if (e.say) add(detail, 'strong', action(e) + '  ·  ', failed(e) ? 'bad' : '')
      detail.append(result(e))
      if (e.sound) el('meta').append(e.sound.muted ? ' · Muffled ring' : ' · Clear ring')
      if (end) add(detail, 'span', ' The life is over. The needle is theirs.')
    } else {
      el('title').textContent = 'The first move is pending.'
    }
    el('start').querySelector('span')!.textContent = first ? 'Start' : 'Next life'
    words.placeholder = p === 'needle' ? 'Parting words, if any…' : 'Speak to the incarnation…'
    if (next && !first) el('choice').querySelector('label')!.textContent = 'Next incarnation'
    if (p === 'retry')
      add(
        detail,
        'span',
        ' The ' +
          (state.pending === 'curtain' ? 'farewell' : 'exchange') +
          ' was interrupted. Retry sends the saved request.',
      )
    el('status').textContent = p === 'waiting' ? 'Waiting for the incarnation…' : ''
    el('status').hidden = p !== 'waiting'
    controls(true)
    compose()
    if (book.open && section !== 'brief') void page(section, false)
  }
  async function sync(next: View, previous?: View) {
    await stage(next, previous)
    state = next
    if (previous?.revision !== state.revision) {
      words.value = ''
      ring = false
    }
    paint()
    if (state.phase === 'waiting') setTimeout(() => void refresh(), 1000)
  }
  function disconnected(err: unknown) {
    document.querySelector('footer')!.removeAttribute('aria-busy')
    controls(false)
    el('status').hidden = true
    alertUser(err)
    btn('reload').hidden = false
    btn('reload').onclick = () => location.reload()
  }
  async function refresh() {
    try {
      await sync(await game.read(), state)
    } catch (err) {
      disconnected(err)
    }
  }
  async function submit(input: Input) {
    if (busy) return
    const model = input.op === 'wake' ? input.model : state.model
    if (
      live &&
      model &&
      model !== 'Husk' &&
      !live.ready() &&
      input.op !== 'cancelWake' &&
      input.op !== 'skip'
    ) {
      if (!(await live.choose(model, true))) return
    }
    busy = true
    alertUser('')
    document.querySelector('footer')!.setAttribute('aria-busy', 'true')
    el('status').hidden = false
    el('status').textContent =
      input.op === 'needle'
        ? 'Waiting for the needle…'
        : input.op === 'curtain'
          ? 'Listening…'
          : 'Waiting for the incarnation…'
    try {
      if (input.bell || input.op === 'retry') enableSound()
      await sync(await game.submit(state.revision, input), state)
    } catch (err) {
      alertUser(err)
      await refresh()
    } finally {
      busy = false
    }
  }
  btn('start').onclick = () => submit({ op: 'wake', model: mind.value })
  el('reply').onsubmit = (e) => {
    e.preventDefault()
    if (state.phase === 'needle' || state.phase === 'turn')
      void submit({ op: state.phase, words: words.value, bell: ring })
  }
  btn('ask').onclick = () => submit({ op: 'curtain' })
  btn('skip').onclick = () => submit({ op: 'skip' })
  btn('another').onclick = () => submit({ op: 'cancelWake' })
  btn('retry').onclick = () => submit({ op: 'retry' })
  await sync(state)
}
