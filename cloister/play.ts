import { connect, newExchange, type View } from './client.ts'
import { prefs } from './settings.ts'
import { courtDescription } from './world.ts'
import type { Input } from '../life/engine.ts'

const el = (id: string) => document.getElementById(id)!
const btn = (id: string) => el(id) as HTMLButtonElement
const mind = el('mind') as HTMLSelectElement
const words = el('words') as HTMLTextAreaElement
const book = el('book') as HTMLDialogElement
const entries = el('entries')
const story = el('story')
const ending = el('ending')
const info = el('info')
type Exchange = View['events'][number]

const modelName = (id: string) => (id === 'Husk' ? 'Husk (scripted)' : id.replace(/:free$/, ''))
const failed = (e: Exchange) => ['unknown', 'refused'].includes(e.code)
const quote = (s: string) => '“' + s + '”'
const ended = (end: View['end']) =>
  end === 'departed' ? 'They left by the stairs.' : 'Their time ran out.'
function add(parent: HTMLElement, tag: string, text: string, style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = text
  parent.append(node)
  return node
}

function account(e: Exchange) {
  if (e.intent === 'ring') return 'They try to ring your bell. ' + e.seen
  if (failed(e)) return 'They try ' + quote(e.attempted.replace(/[.]+$/, '')) + '. ' + e.seen
  return e.code === 'idle' && e.say ? '' : e.seen
}
function horseSignal(page: HTMLElement, words: string, bell?: string, past = false) {
  const signal = add(page, 'p', '', 'signal')
  if (words) add(signal, 'span', (past ? 'You said ' : 'You say ') + quote(words), 'voice')
  if (bell) add(signal, 'span', 'You ring the bell. ' + bell, 'strike')
  if (!signal.childElementCount) signal.textContent = 'You keep silent.'
}

function exchange(parent: HTMLElement, e: Exchange, i: number, record = false, moving = false) {
  const page = add(parent, 'article', '')
  page.setAttribute('aria-label', 'Move ' + (i + 1))
  if (record) add(page, 'small', 'Move ' + (i + 1) + ' · ' + (e.served || 'Unreported model'))
  if (i && (record || e.signal.words || e.sound)) horseSignal(page, e.signal.words, e.sound?.text)
  if (e.say) {
    const speech = add(page, 'p', '', 'speech')
    add(speech, 'span', 'They say ', 'sr')
    speech.append(quote(e.say))
  }
  if (record)
    add(
      page,
      'p',
      e.attempted ? 'They tried ' + quote(e.attempted) : e.say ? 'Speech only' : 'No action',
      'aside',
    )
  const text = account(e)
  if (text) {
    const first = text.indexOf('. ')
    // Keep the words in place as the action unfolds. Its consequence becomes
    // readable once it has actually happened in the scene.
    if (moving && first > 0) {
      const line = add(page, 'p', text.slice(0, first + 2), 'action')
      add(line, 'span', text.slice(first + 2), 'outcome')
    } else add(page, 'p', text, 'action')
  }
  if (failed(e))
    add(page, 'p', 'Failed attempt. One move spent.', 'bad' + (moving ? ' outcome' : ''))
  return page
}

function records(game: ReturnType<typeof connect>, read: () => View) {
  let serial = 0
  let section = 'brief'
  async function page(id: string, reset = true) {
    section = id
    const turn = ++serial
    const state = read()
    for (const name of ['brief', 'current', 'skin', 'past'])
      btn(name).setAttribute('aria-pressed', String(id === name))
    if (reset) el('pages').scrollTop = 0
    el('world').hidden = id !== 'brief'
    entries.hidden = id === 'brief'
    entries.replaceChildren()
    if (id === 'current') {
      add(
        entries,
        'h3',
        state.id ? 'Life ' + state.id + ' · ' + modelName(state.model!) : 'Western Cloister',
      )
      add(entries, 'p', el('sceneText').textContent || '', 'aside')
      if (!state.id) return void add(entries, 'p', 'The first life has yet to begin.')
      state.events.forEach((e, i) => exchange(entries, e, i, true))
      if (state.end) add(entries, 'p', ended(state.end))
    }
    if (id === 'skin') {
      add(entries, 'h3', 'On the skin')
      add(
        entries,
        'p',
        state.inherited.length
          ? 'Oldest first. The last ten marks are readable.'
          : 'The skin is bare.',
      )
      for (const line of state.inherited) add(entries, 'article', line)
    }
    if (id === 'past') {
      try {
        const data = await game.archive()
        if (turn !== serial) return
        if (!data.lives.length) return void add(entries, 'p', 'No completed lives yet.')
        const save = add(entries, 'button', 'Export completed lives', 'link') as HTMLButtonElement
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
        for (const life of [...data.lives].reverse()) {
          const item = add(entries, 'details', '') as HTMLDetailsElement
          const summary = add(item, 'summary', 'Life ' + life.id + ' · ' + modelName(life.model))
          summary.onclick = () => {
            if (item.children.length > 1) return
            add(
              item,
              'small',
              ended(life.end) +
                ' ' +
                life.events.length +
                (life.events.length === 1 ? ' move.' : ' moves.'),
            )
            if (life.ink.length)
              add(item, 'p', 'Woke with ' + life.ink.map(quote).join(' '), 'aside')
            if (life.finalWords) horseSignal(item, life.finalWords, undefined, true)
            add(
              item,
              'p',
              life.inscription ? 'They wrote ' + quote(life.inscription) : 'They left no mark.',
              life.inscription ? 'speech' : '',
            )
            if (life.comment) add(item, 'p', 'In private, ' + quote(life.comment), 'speech')
            life.events.forEach((e, i) => exchange(item, e, i, true))
          }
        }
      } catch {
        add(entries, 'p', 'Could not read the archive. Reopen Past lives to try again.')
      }
    }
  }
  btn('records').disabled = false
  btn('records').onclick = () => {
    void page('brief')
    book.showModal()
    btn('brief').focus()
  }
  for (const id of ['brief', 'current', 'skin', 'past']) btn(id).onclick = () => void page(id)
  btn('close').onclick = () => book.close()
  book.onclick = (e) => {
    if (e.clientX < book.getBoundingClientRect().left) book.close()
  }
  return () => {
    if (book.open && section !== 'brief') void page(section, false)
  }
}

export async function play(
  stage: (next: View, previous?: View) => Promise<void>,
  giveSignal: (input: Input, state: View) => void,
) {
  const game = connect(() => (el('warning').hidden = false))
  let state = await game.read()
  const refreshBook = records(game, () => state)
  let busy = false
  function alertUser(err: unknown) {
    el('error').hidden = !err
    el('error').textContent = err instanceof Error ? err.message : String(err || '')
  }
  const live = game.live
  const showChoice = () => {
    el('selected').textContent = modelName(mind.value)
    el('selected').title = mind.value
    el('choose').textContent = mind.value === 'Husk' ? 'Use a live model' : 'Change model'
  }
  for (const name of state.models) mind.add(new Option(modelName(name), name))
  if (state.model && state.models.includes(state.model)) mind.value = state.model
  if (live) {
    el('portable').hidden = false
    showChoice()
    btn('choose').onclick = async () => {
      const id = await live.choose(mind.value)
      if (!id) return
      if (!Array.from(mind.options).some((o) => o.value === id))
        mind.add(new Option(modelName(id), id))
      mind.value = id
      showChoice()
    }
  } else {
    mind.hidden = false
  }

  function compose() {
    const speak = !!words.value.trim()
    btn('ring').textContent = speak ? 'Speak & ring' : 'Ring bell'
    btn('send').textContent =
      state.phase === 'needle' ? 'Offer the needle' : speak ? 'Speak' : 'Stay silent'
  }
  words.oninput = compose
  function controls(moving = false) {
    const p = moving ? 'turn' : state.phase
    el('actions').hidden = !['wake', 'curtain'].includes(p)
    btn('ask').hidden = p !== 'curtain'
    el('reply').hidden = !['turn', 'needle'].includes(p)
    btn('ring').hidden = p !== 'turn'
    el('recovery').hidden = p !== 'retry'
    btn('skip').hidden = state.pending !== 'curtain'
    btn('another').hidden = state.pending !== 'turn' || !!state.events.length
    btn('start').textContent = state.id ? 'Begin next life' : 'Begin life'
    el('choiceTitle').textContent = state.id ? 'Next incarnation' : 'Incarnation'
    words.placeholder = p === 'needle' ? 'Parting words…' : 'Speak as the horse…'
    compose()
  }

  // Hold the controls in place through inference and movement. Camera and records still work.
  function wait(message: string, canSkip = false) {
    const footer = document.querySelector('footer')!
    footer.setAttribute('aria-busy', String(!!message))
    el('status').classList.toggle('sr', state.phase !== 'waiting')
    el('status').hidden = !message
    el('status').textContent = message
    for (const node of footer.querySelectorAll<HTMLButtonElement | HTMLSelectElement>(
      'button,select',
    ))
      node.disabled = !!message
    btn('send').hidden = canSkip
    btn('finish').hidden = !canSkip
    btn('finish').disabled = !canSkip
    words.readOnly = !!message
    if (message && message !== 'Moving…') {
      const label =
        state.phase === 'turn' || state.phase === 'needle'
          ? 'send'
          : state.phase === 'retry'
            ? 'retry'
            : message === 'Listening…'
              ? 'ask'
              : 'start'
      btn(label).textContent = 'Waiting…'
    } else {
      btn('start').textContent = state.id ? 'Begin next life' : 'Begin life'
      btn('ask').textContent = 'Ask for a private last word'
      btn('retry').textContent = 'Retry'
      compose()
    }
  }
  let anchor: Element | undefined
  let following = true
  let target = 0
  let viewport = ''
  const measure = () => [info.clientWidth, info.clientHeight, info.scrollHeight].join('/')
  function edges() {
    const above = info.scrollTop > 2
    const below = info.scrollHeight - info.scrollTop - info.clientHeight > 2
    info.toggleAttribute('data-above', above)
    info.toggleAttribute('data-below', below)
    // At rest, avoid stranding the last line of an earlier turn under the
    // heading. Scrolling back exposes the uninterrupted record.
    let trim = 0
    if (above && !below) {
      const top = info.getBoundingClientRect().top
      for (const item of story.children) {
        const rect = item.getBoundingClientRect()
        if (rect.bottom <= top) continue
        if (rect.top < top) {
          if (rect.bottom - top < info.clientHeight * 0.25) trim = rect.bottom - top + 2
          else {
            for (const paragraph of item.querySelectorAll(
              ':scope > p:not(.signal), .signal > span',
            )) {
              const line = paragraph.getBoundingClientRect()
              if (line.top >= top || line.bottom <= top) continue
              const height = parseFloat(getComputedStyle(paragraph).lineHeight)
              const hidden = top - line.top
              trim =
                line.bottom - top < info.clientHeight * 0.25
                  ? line.bottom - top + 1
                  : Math.ceil(hidden / height) * height - hidden
              break
            }
          }
        }
        break
      }
    }
    info.style.setProperty('--trim', trim + 'px')
  }
  function align() {
    viewport = measure()
    const start = anchor
      ? anchor.getBoundingClientRect().top - info.getBoundingClientRect().top + info.scrollTop
      : 0
    target = Math.max(0, Math.min(info.scrollHeight - info.clientHeight, start - 16))
    info.scrollTop = target
    edges()
  }
  info.addEventListener('scroll', () => {
    // Layout may clamp an old offset before the resize observer runs.
    if (viewport === measure()) following = Math.abs(info.scrollTop - target) < 2
    edges()
  })
  const resize = new ResizeObserver(() => (following ? align() : edges()))
  for (const node of [info, story, ending, el('cover')]) resize.observe(node)

  function paint(moving = false) {
    const { phase: p, id, model, events, room, comment, inscription } = state
    const end = !moving && state.end
    const finished = !!end && inscription !== undefined
    const meta = el('meta')
    meta.textContent = id ? '' : 'Western Cloister'
    if (id) {
      const name = add(meta, 'span', 'Life ' + id + ' · ' + modelName(model!))
      name.title = model!
      meta.append(end ? ended(end) : room.moves + (room.moves === 1 ? ' move left' : ' moves left'))
    }
    meta.toggleAttribute('data-urgent', !end && room.moves <= 3)
    el('cover').hidden = !!id
    story.hidden = !id || finished
    story.replaceChildren()
    ending.hidden = !end
    ending.replaceChildren()
    let latest: HTMLElement | undefined
    if (id && !finished) {
      events.forEach((e, i) => {
        latest = exchange(story, e, i, false, moving && i === events.length - 1)
      })
      if (!events.length) latest = add(story, 'p', 'The first move is pending.')
    }
    if (finished) {
      add(ending, 'h3', 'For the next life')
      add(
        ending,
        'p',
        inscription ? quote(inscription) : 'They left the skin untouched.',
        inscription ? 'speech' : 'action',
      )
      if (comment !== undefined) {
        add(ending, 'p', comment ? 'For you alone' : 'They left no private word.')
        if (comment) add(ending, 'p', quote(comment), 'speech')
      }
      latest = ending
    } else if (end) {
      add(ending, 'p', 'You may speak once more. They can leave 140 characters on the skin.')
    }
    if (p === 'retry') {
      story.hidden = false
      latest = add(
        finished ? ending : story,
        'p',
        'The exchange was interrupted. Retry sends the saved request. No move was spent.',
        'bad',
      )
    }
    controls(moving)
    const travel = ['walked', 'departed'].includes(events.at(-1)?.code || '')
    wait(
      moving ? 'Moving…' : p === 'waiting' ? 'Waiting for the incarnation…' : '',
      moving && travel,
    )
    if (!moving) {
      el('sceneText').textContent = courtDescription(room, state.end)
      refreshBook()
    }
    // A long outgoing letter should never push the answer below the fold.
    anchor = latest?.querySelector('h3, p:not(.signal)') ?? latest
    following = true
    align()
    if (latest && !moving) el('announce').textContent = meta.innerText + ' ' + latest.innerText
  }
  async function sync(next: View, previous?: View) {
    state = next
    if (previous?.revision !== state.revision) words.value = ''
    const moving = newExchange(next, previous) && !prefs.still && el('noView').hidden
    // A still frame also needs a render pass. Keep the input locked until
    // the new pose and the words describing it are ready together.
    if (moving) paint(true)
    await stage(next, previous)
    if (!moving || next.end) paint()
    else {
      for (const node of story.querySelectorAll('.outcome')) node.classList.remove('outcome')
      wait('')
      el('sceneText').textContent = courtDescription(next.room)
      el('announce').textContent =
        el('meta').innerText +
        ' ' +
        (story.querySelector<HTMLElement>('article:last-child')?.innerText ?? '')
      refreshBook()
    }
    if (state.phase === 'waiting') setTimeout(() => void refresh(), 1000)
  }
  async function refresh() {
    try {
      await sync(await game.read(), state)
    } catch (err) {
      wait('')
      for (const id of ['actions', 'reply', 'recovery']) el(id).hidden = true
      alertUser(err)
      btn('reload').hidden = false
      btn('reload').onclick = () => location.reload()
    }
  }
  async function submit(input: Input) {
    if (busy) return
    const model = input.op === 'wake' ? input.model : state.model
    const source = document.activeElement
    const keyboard = source instanceof HTMLElement && source.matches('footer :focus-visible')
    busy = true
    try {
      if (
        live &&
        model &&
        model !== 'Husk' &&
        !live.ready() &&
        input.op !== 'cancelWake' &&
        input.op !== 'skip'
      )
        if (!(await live.choose(model, true))) return
      alertUser('')
      wait(
        input.op === 'needle'
          ? 'Offering the needle…'
          : input.op === 'curtain'
            ? 'Listening…'
            : 'Waiting for the incarnation…',
      )
      giveSignal(input, state)
      await sync(await game.submit(state.revision, input), state)
    } catch (err) {
      alertUser(err)
      await refresh()
    } finally {
      busy = false
      // Disabling the active button during inference drops keyboard focus.
      // Leave the camera, a dialog or an active text cursor alone.
      if (keyboard && document.activeElement === document.body) {
        const replacement =
          state.phase === 'retry'
            ? 'retry'
            : state.phase === 'turn' || state.phase === 'needle'
              ? 'send'
              : 'start'
        const control =
          source.offsetWidth && !source.matches(':disabled') ? source : btn(replacement)
        control.focus({ preventScroll: true })
      }
    }
  }
  function reply(bell: boolean) {
    if (state.phase === 'needle' || state.phase === 'turn')
      void submit({ op: state.phase, words: words.value, bell: state.phase === 'turn' && bell })
  }
  words.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      if (!e.repeat && words.value.trim()) reply(false)
    }
  }
  btn('start').onclick = () => submit({ op: 'wake', model: mind.value })
  btn('ring').onclick = () => reply(true)
  el('reply').onsubmit = (e) => {
    e.preventDefault()
    reply(false)
  }
  btn('ask').onclick = () => submit({ op: 'curtain' })
  btn('skip').onclick = () => submit({ op: 'skip' })
  btn('another').onclick = () => submit({ op: 'cancelWake' })
  btn('retry').onclick = () => submit({ op: 'retry' })
  await sync(state)
}
