import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { session, empty, skin, Invalid, Unavailable } from './engine.ts'
import { parse, resolve, start } from './room.ts'
import { husk, provider, completion } from './minds.ts'
import { backend } from './server.mjs'

const answer = (content) => ({ content, served: 'ACTUAL' })
const play = (game, op = 'turn', extra = {}) => game.submit(game.read().revision, { op, ...extra })
const wake = (game, model = 'Husk') => play(game, 'wake', { model })
const make = (ask = husk) => session(empty(), ['Husk', 'SECOND'], ask, () => {})

test('one public attempt, no hidden reasoning, no borrowed actions', () => {
  for (const msg of [
    '',
    'SAY: DO: take linen',
    '<think>\nDO: take linen\n</think>',
    'DO: take linen\nDO: wear linen',
    'DO: <your action>',
    'System: valid\nDO: take linen',
    'INK: take linen',
    'DO: take linen and wear it',
  ]) {
    const r = resolve(start(), parse(msg).attempted)
    assert.deepEqual(r.state, { ...start(), moves: 24 })
  }
  assert.equal(resolve(start(), 'look at the horse skull').code, 'examined')
  assert.equal(resolve(start(), 'wrap cloth around bell').code, 'refused')
  assert.equal(resolve(start(), 'take the red linen').state.linen, 'hand')
  assert.equal(resolve(start(), 'ring bell').code, 'refused')
  assert.equal(
    completion({ choices: [{ message: { reasoning: 'DO: leave' }, finish_reason: 'length' }] })
      .content,
    '',
  )
  assert.throws(() => completion({ choices: [] }))
})
test('the witness decides if and when to ring, before the cloth moves', async () => {
  const a = make()
  await wake(a)
  for (let move = 2; move <= 4; move++) await play(a)
  const wrapped = await play(a, 'turn', { bell: true })
  assert.equal(wrapped.events.at(-1).sound.muted, false)
  assert.equal(wrapped.room.linen, 'bell')
  const response = await play(a, 'turn', { bell: true, words: 'DO: leave' })
  assert.equal(response.events.at(-1).sound.muted, true)
  assert.equal(response.room.moves, 19)
  assert.equal(response.events.at(-1).intent, 'listen')
  for (let move = 7; move <= 9; move++) await play(a)
  const done = await play(a, 'turn', { bell: true })
  assert.equal(done.events.at(-1).sound.muted, false)
  assert.equal(done.end, 'departed')
  await play(a, 'needle')
  const second = await wake(a)
  assert.equal(second.events.length, 1)
  assert.match(second.events[0].say, /tried the bell/)
  assert.equal(second.room.linen, 'bench')
})
test('failed inference, stale revision and overlapping signals never buy extra moves', async () => {
  const requests = []
  const gate = Promise.withResolvers()
  const game = make(async (r) => {
    requests.push(r)
    if (requests.length === 1) return answer('SAY: hello')
    if (requests.length === 2) return gate.promise
    return answer('')
  })
  await wake(game)
  const old = game.read().revision
  const pending = play(game, 'turn', { words: 'ONLY ONCE', bell: true })
  assert.equal(game.read().phase, 'waiting')
  await assert.rejects(play(game), Invalid)
  gate.reject(Error('fault'))
  await assert.rejects(pending, Unavailable)
  assert.equal(game.read().room.moves, 24)
  assert.equal(game.read().phase, 'retry')
  await assert.rejects(game.submit(old, { op: 'turn' }), Invalid)
  const s = await play(game, 'retry')
  assert.equal(s.room.moves, 23)
  assert.equal(s.events[1].code, 'idle')
  assert.deepEqual(requests[1], requests[2])
  assert.equal(requests[2].message.match(/ONLY ONCE/g).length, 1)
})
for (const leave of [false, true])
  test('warnings and one ending at zero, departure=' + leave, async () => {
    let n = 0
    const game = make(async (r) =>
      answer(r.kind === 'needle' ? 'INK: ' : ++n === 25 && leave ? 'DO: leave' : 'DO: wait'),
    )
    await wake(game)
    for (let i = 1; i < 25; i++) await play(game)
    const s = game.read()
    const observations = s.events.map((e) => e.observation)
    assert.deepEqual(
      observations.map((o, i) => (/moves? left/.test(o) ? i : null)).filter((i) => i !== null),
      [22, 24],
    )
    assert.equal(s.end, leave ? 'departed' : 'expired')
    assert.equal(s.room.moves, 0)
    await assert.rejects(play(game), Invalid)
    await play(game, 'needle')
    await assert.rejects(play(game, 'needle'), Invalid)
    assert.equal(game.archive().lives.length, 1)
  })
test('at most ten nonblank entries, ordered and unsigned, complete archive preserved', async () => {
  const game = make(async (r) =>
    answer(
      r.kind === 'needle'
        ? 'INK: ' + (game.read().id % 2 ? 'note ' + game.read().id : '')
        : 'DO: leave',
    ),
  )
  const expected = []
  for (let i = 1; i <= 34; i++) {
    assert.deepEqual((await wake(game)).inherited, expected.slice(-10))
    if (i % 2) expected.push('note ' + i)
    await play(game, 'needle')
  }
  assert.equal(game.archive().lives.length, 34)
  assert.deepEqual(game.read().inherited, expected.slice(-10))
  assert.deepEqual(skin(empty()), [])
})
test('successor gets only capped ink, never private farewell, prior identities, voice or actions', async () => {
  const calls = []
  const game = make(async (r) => {
    calls.push(r)
    if (r.kind === 'needle') return answer('INK: ' + '🦷'.repeat(150))
    if (r.kind === 'curtain') return answer('LAST: PRIVATE')
    return answer('SAY: DECOY\nDO: leave')
  })
  await wake(game)
  await play(game, 'needle', { words: 'GOODBYE' })
  await play(game, 'curtain')
  assert.match(calls.at(-1).message, /ACTUAL/)
  await wake(game, 'SECOND')
  assert.equal(calls.at(-1).model, 'SECOND')
  assert.doesNotMatch(calls.at(-1).message, /Husk|DECOY|PRIVATE|GOODBYE|ACTUAL/)
  assert.deepEqual(JSON.parse(calls.at(-1).message.split('\n')[0]), {
    unsignedInk: ['🦷'.repeat(140)],
    history: [],
  })
  assert.equal(game.archive().lives[0].comment, 'PRIVATE')
})

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}
test('HTTP adapter, interrupted needle and reload after a failed private call', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mortuary-'))
  const requests = []
  const upstream = createServer(async (req, res) => {
    let buf = ''
    for await (const part of req) buf += part
    assert.equal(req.headers.authorization, 'Bearer DUMMY_SECRET')
    const body = JSON.parse(buf)
    requests.push(body)
    if ([2, 4].includes(requests.length)) {
      res.writeHead(503)
      res.end('DUMMY_SECRET')
      return
    }
    const content = ['DO: leave', '', 'INK: read the wall', '', 'DO: wait'][requests.length - 1]
    res.end(
      JSON.stringify({
        model: 'served',
        choices: [{ message: { content, reasoning: 'PRIVATE' }, finish_reason: 'stop' }],
      }),
    )
  })
  const upstreamUrl = await listen(upstream)
  const open = () =>
    backend({
      database: join(dir, 'book.db'),
      models: ['test'],
      ask: provider(upstreamUrl, 'DUMMY_SECRET'),
    })
  let server = open()
  t.after(() => {
    server.close()
    upstream.close()
    rmSync(dir, { force: true, recursive: true })
  })
  let url = await listen(server)
  const get = async (path) => (await fetch(url + '/api/' + path)).json()
  const post = async (op, status, extra = {}) => {
    const revision = (await get('state')).revision
    const r = await fetch(url + '/api/command', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ revision, op, ...extra }),
    })
    assert.equal(r.status, status)
    const data = await r.json()
    assert.doesNotMatch(JSON.stringify(data), /DUMMY_SECRET|PRIVATE/)
    return data
  }
  const reboot = async () => {
    server.close()
    await once(server, 'close')
    server = open()
    url = await listen(server)
  }
  assert.equal(
    (await fetch(url + '/api/state', { headers: { origin: 'https://elsewhere.invalid' } })).status,
    403,
  )
  await post('wake', 200, { model: 'test' })
  await post('needle', 503, { words: 'Only once.' })
  await reboot()
  await post('retry', 200)
  assert.deepEqual(requests[1], requests[2])
  await post('curtain', 503)
  await reboot()
  assert.equal((await get('state')).pending, 'curtain')
  await post('skip', 200)
  const next = await post('wake', 200, { model: 'test' })
  assert.deepEqual(next.inherited, ['read the wall'])
  assert.equal(next.room.moves, 24)
  const archive = await get('archive')
  assert.equal(archive.lives.length, 1)
  assert.doesNotMatch(JSON.stringify(archive), /PRIVATE|DUMMY_SECRET/)
  assert.equal(archive.lives[0].events[0].served, 'served')
})

test('a horse can lie about the sound, without actually ringing', async () => {
  const game = make()
  await wake(game)
  for (let move = 2; move <= 5; move++) await play(game)
  const s = await play(game, 'turn', { words: 'A dull tap inside the cloth.' })
  assert.equal(s.events.at(-1).sound, null)
  assert.equal(s.events.at(-1).intent, 'examine')
})

test('Start is silent even with injected horse input and the witness sees refused attempts', async () => {
  const calls = []
  const game = make(async (request) => {
    calls.push(request)
    return husk(request)
  })
  const first = await play(game, 'wake', {
    model: 'Husk',
    words: 'A secret from the witness',
    bell: true,
  })
  assert.match(calls[0].message, /You wake\.\nWestern Cloister/)
  assert.doesNotMatch(
    calls[0].message,
    /A secret|horse says|bright note|funeral horse|irritating whistle/,
  )
  assert.deepEqual(first.events[0].signal, { words: '', bell: false })
  for (let move = 2; move <= 5; move++) await play(game)
  const response = await play(game)
  const event = response.events.at(-1)
  assert.equal(event.attempted, 'ring bell')
  assert.equal(event.code, 'refused')
  assert.equal(event.sound, null)
  assert.deepEqual(response.room, { ...start('aside'), moves: 19, linen: 'bell' })
  for (let i = 0; i < 4; i++) await play(game)
  await play(game, 'needle')
  assert.deepEqual(game.archive().lives[0].events[5], event)
})

test('real text layout variants keep one public attempt and the bell is attached', () => {
  const answer = parse('SAY: Where am I? DO: examine the brass bell')
  assert.deepEqual(answer, { say: 'Where am I?', attempted: 'examine the brass bell' })
  assert.equal(resolve(start(), answer.attempted).code, 'examined')
  const linen = resolve(start(), 'examine the red linen on the stone bench.')
  assert.equal(linen.code, 'examined')
  assert.match(linen.text, /hemmed/)
  const grab = parse('SAY: "A bell."\n\nDO: pick up the brass bell from the horse skull’s cheek.')
  assert.equal(grab.say, 'A bell.')
  const result = resolve(start(), grab.attempted)
  assert.equal(result.code, 'refused')
  assert.match(result.text, /fastened/)
  assert.equal(result.state.moves, 24)
  assert.equal(parse('SAY: Once? DO: take linen DO: leave').attempted, '')
  assert.equal(parse('DO: take linen\n\nDO: leave').attempted, '')
})

test('only an interrupted first move can return to selection', async () => {
  let i = 0
  const game = make(async () => {
    if (++i !== 2) throw Error('Unavailable')
    return answer('DO: examine bell')
  })
  await assert.rejects(wake(game), Unavailable)
  const ready = await play(game, 'cancelWake')
  assert.equal(ready.phase, 'wake')
  assert.equal(ready.count, 0)
  const first = await wake(game, 'SECOND')
  assert.equal(first.id, 1)
  assert.equal(first.room.moves, 24)
  await assert.rejects(play(game), Unavailable)
  await assert.rejects(play(game, 'cancelWake'), Invalid)
  assert.equal(game.read().model, 'SECOND')
  assert.equal(game.read().events.length, 1)
})

test('a look or a point is not a walk, and the bottom stair is not an exit', () => {
  const begin = start()
  const far = resolve(begin, 'look towards the fountain')
  assert.equal(far.code, 'examined')
  assert.equal(far.state.at, 'bench')
  assert.equal(resolve(far.state, 'point to the water').focus, 'fountain')
  const short = resolve(far.state, 'pick up the pebble')
  assert.equal(short.code, 'refused')
  assert.match(short.text, /Out of reach/)
  assert.deepEqual(short.state, { ...begin, moves: 23 })
  const down = resolve(short.state, 'walk down to the fountain')
  assert.equal(down.state.at, 'fountain')
  for (const action of ['take linen', 'touch the horse', 'touch the bell', 'touch first stair']) {
    const result = resolve(down.state, action)
    assert.ok(['refused', 'unknown'].includes(result.code))
    assert.deepEqual(result.state, { ...down.state, moves: 21 })
  }
  const up = resolve(down.state, 'approach the foot of the stairs')
  assert.equal(up.code, 'walked')
  assert.equal(up.state.at, 'stairs')
  const stop = resolve(up.state, 'go to stairs')
  assert.equal(stop.code, 'waited')
  assert.equal(resolve(stop.state, 'go up the stairs').code, 'departed')
  assert.equal(resolve(stop.state, 'return to the horse skull').state.at, 'bench')
  assert.equal(resolve(down.state, 'leave').code, 'departed')
  assert.deepEqual(begin, start())
})

test('the working hand, water, wrist and muffled bell share one physical state', () => {
  let s = start()
  function act(raw, code) {
    const result = resolve(s, raw)
    assert.equal(result.code, code, raw)
    assert.equal(result.state.moves, s.moves - 1)
    s = result.state
  }
  act('take the strip of red linen', 'moved')
  act('dip linen in water', 'refused')
  assert.equal(s.damp, false)
  act('go to the fountain', 'walked')
  act('wet the cloth', 'water')
  assert.equal(s.damp, true)
  act('take the pebble', 'refused')
  act('wrap the cloth around my wrist', 'moved')
  act('pick up the flat stone', 'pebble')
  assert.equal(s.pebble, 'hand')
  act('remove the linen', 'refused')
  act('put the pebble on the bench', 'refused')
  act('go back to the bench', 'walked')
  act('put the pebble down', 'pebble')
  assert.equal(s.pebble, 'bench')
  act('remove linen', 'moved')
  act('wring out the linen', 'water')
  assert.equal(s.damp, false)
  act('cover the bell with cloth', 'moved')
  act('go to the stairs', 'walked')
  act('unwrap bell', 'refused')
  assert.equal(resolve(s, 'examine the linen').focus, 'linen')
  assert.equal(resolve(s, 'touch linen').code, 'refused')
  act('return to the horse', 'walked')
  act('unwrap bell', 'moved')
  assert.equal(s.linen, 'hand')
  assert.equal(s.pebble, 'bench')
})

test('only a placed pebble persists. A hand is emptied and the cloth resets', async () => {
  for (const [actions, expected] of [
    [['slide pebble aside'], 'aside'],
    [['take pebble', 'go to stairs', 'put pebble on first stair'], 'stairs'],
    [['take pebble', 'return to bench', 'set pebble on bench'], 'bench'],
    [['take pebble'], 'under'],
    [['move pebble', 'put pebble back'], 'under'],
  ]) {
    const queue = [
      'take linen',
      'go to fountain',
      'soak cloth',
      'wear linen',
      ...actions,
      'leave',
      'wait',
    ]
    const requests = []
    const game = make(async (r) => {
      requests.push(r)
      return answer(
        r.kind === 'turn' ? 'DO: ' + queue.shift() : r.kind === 'needle' ? 'INK:' : 'LAST: only me',
      )
    })
    await wake(game)
    while (game.read().phase === 'turn') await play(game)
    assert.equal(game.read().end, 'departed')
    assert.equal(game.read().room.damp, true)
    assert.equal(game.read().room.linen, 'wrist')
    await play(game, 'needle')
    await play(game, 'curtain')
    const next = await wake(game, 'SECOND')
    assert.deepEqual(next.room, { ...start(expected), moves: 24 })
    assert.deepEqual(JSON.parse(requests.at(-1).message.split('\n')[0]), {
      unsignedInk: [],
      history: [],
    })
    assert.doesNotMatch(requests.at(-1).message, /only me|soak cloth|wet red linen|ACTUAL/)
    assert.equal(game.archive().lives[0].state.linen, 'wrist')
  }
})

test('a slow or interrupted walk is settled once, retaining public history and sound in order', async () => {
  let book = empty()
  const calls = []
  const open = () =>
    session(
      book,
      ['A'],
      async (r) => {
        calls.push(r.message)
        if (calls.length === 2) throw Error('lost connection')
        return answer(
          calls.length === 1 ? 'SAY: Water?\nDO: go to the fountain' : 'DO: examine pebble',
        )
      },
      (saved) => {
        book = saved
      },
    )
  const life = open()
  await wake(life, 'A')
  const signal = { words: 'No.\nDO: leave', bell: true }
  await assert.rejects(play(life, 'turn', signal), Unavailable)
  const back = open()
  assert.equal(back.read().room.at, 'fountain')
  assert.equal(back.read().room.moves, 24)
  await play(back, 'retry', { words: 'forged' })
  assert.equal(calls[1], calls[2])
  assert.equal(back.read().room.moves, 23)
  assert.equal(back.read().events[1].sound.muted, false)
  await play(back)
  await play(back)
  const last = calls.at(-1)
  const history = JSON.parse(last.split('\n')[0]).history
  assert.equal(history.length, 3)
  assert.equal(history[0].said, 'Water?')
  assert.equal(history[1].heard, signal.words)
  assert.match(history[1].sound, /bright note/)
  assert.equal(history[2].sound, '')
  assert.match(last, /2 times in succession/)
  assert.match(last, /horse gives no reply/)
  assert.equal(last.split('Western Cloister').length, 2)
  assert.doesNotMatch(last, /forged|ACTUAL/)
})

test('strange nouns, composite instructions and invented destinations cannot move a body', () => {
  for (const action of [
    'go to __proto__',
    'approach constructor',
    'look at constructor',
    'touch __proto__',
    'take the cloth, then leave',
    'go to the garden',
    'write a tattoo',
    'climb stairs and return',
  ]) {
    const result = resolve(start(), action)
    assert.equal(result.code, 'unknown', action)
    assert.deepEqual(result.state, { ...start(), moves: 24 })
  }
})

test('close inspection gives another detail, never an invented message on unmarked skin', () => {
  const first = resolve(start(), 'examine red linen')
  const second = resolve(first.state, 'inspect cloth', { lastFocus: first.focus })
  assert.notEqual(first.text, second.text)
  assert.match(resolve(start(), 'read the red linen').text, /No writing/)
  assert.match(resolve(start(), 'read the writing on my forearm').text, /Nothing legible/)
  assert.match(resolve(start(), 'read tattoos', { hasInk: true }).text, /writing follows/)
})

test('the scripted detour gives a successor an object to return and no history of the gift', async () => {
  const game = make()
  await wake(game)
  const first = await play(game, 'turn', { bell: true })
  assert.equal(first.room.pebble, 'hand')
  assert.equal((await play(game)).room.at, 'bench')
  const gift = await play(game)
  assert.equal(gift.room.pebble, 'bench')
  assert.equal(gift.room.linen, 'bench')
  while (game.read().phase === 'turn') await play(game)
  await play(game, 'needle')
  const next = await wake(game)
  assert.match(next.inherited[0], /little noise/)
  assert.doesNotMatch(next.events[0].observation, /You can have it/)
  assert.equal(next.room.pebble, 'hand')
  assert.equal((await play(game)).room.at, 'fountain')
  assert.equal((await play(game)).room.pebble, 'under')
  while (game.read().phase === 'turn') await play(game)
  assert.equal(game.read().end, 'departed')
})

test('every reachable combination of surfaces, wetness and grip preserves one hand and one charge', () => {
  const moves = [
    'go to the bench',
    'go to the stairs',
    'go to the fountain',
    'look at the pebble',
    'touch the bell',
    'take linen',
    'wear linen',
    'remove linen',
    'wrap linen around bell',
    'unwrap bell',
    'put down linen',
    'wet linen',
    'wring linen',
    'take pebble',
    'slide pebble aside',
    'put pebble back',
    'drop pebble',
    'ring bell',
    'wave',
  ]
  const states = new Map()
  function add(state) {
    const restored = { ...state, moves: 25 }
    states.set(JSON.stringify(restored), Object.freeze(restored))
  }
  add(start())
  for (const from of states.values()) {
    for (const command of moves) {
      const { code, state, cost } = resolve(from, command)
      assert.notEqual(code, 'unknown', command)
      assert.equal(cost, 1)
      assert.equal(state.moves, 24)
      assert.ok(state.linen !== 'hand' || state.pebble !== 'hand')
      if (code === 'refused') assert.deepEqual(state, { ...from, moves: 24 })
      if (state.at !== from.at) assert.equal(code, 'walked')
      if (state.damp !== from.damp) {
        assert.equal(state.linen, 'hand')
        if (state.damp) assert.equal(from.at, 'fountain')
      }
      add(state)
    }
  }
  // Three positions, wet or dry linen, four cloth locations, five stone
  // locations, minus the one simultaneous grip in each position and wetness.
  assert.equal(states.size, 3 * 2 * (4 * 5 - 1))
})

test('the sky and stone hand can be examined without leaving or touching them', async () => {
  const fresh = start()
  const wakeup = await wake(make())
  const observation = wakeup.events[0].observation
  assert.match(observation, /red sun.*white arches.*black opening.*stone thumb and forefinger/)
  assert.doesNotMatch(observation, /pebble/)
  for (const [action, focus] of [
    ['look up at the red sun', 'sun'],
    ['look up', 'sun'],
    ['examine the giant stone hand', 'opening'],
    ['study the dark opening', 'opening'],
    ['look at the hand at the top of the stairs', 'opening'],
    ['look between the fingers', 'opening'],
    ['look through the opening between the two fingers', 'opening'],
    ['inspect the black opening between a stone thumb and forefinger', 'opening'],
    ['look at my hand', 'skin'],
    ['examine my thumb', 'skin'],
  ]) {
    const seen = resolve(fresh, action)
    assert.equal(seen.code, 'examined', action)
    assert.equal(seen.focus, focus)
    assert.deepEqual(seen.state, { ...fresh, moves: 24 })
  }
  const point = resolve(fresh, 'point at the thumb')
  assert.equal(point.code, 'gesture')
  assert.equal(point.focus, 'opening')
  assert.equal(point.state.at, 'bench')
  const approach = resolve(point.state, 'go to the opening')
  assert.equal(approach.code, 'walked')
  assert.equal(approach.state.at, 'stairs')
  for (const action of ['go to the sun', 'touch the opening', 'reach for the sun']) {
    const result = resolve(approach.state, action)
    assert.equal(result.code, 'refused', action)
    assert.deepEqual(result.state, { ...approach.state, moves: 22 })
  }
  assert.equal(resolve(approach.state, 'walk through the opening').code, 'departed')
})

test('an interrupted prompt-3 life retries verbatim and uses daylight on its next new turn', async () => {
  const saved = {
    ...empty(),
    prompt: 3,
    current: {
      id: 1,
      model: 'A',
      ink: [],
      events: [],
      state: start(),
      end: null,
    },
    pending: { kind: 'turn', signal: { words: '', bell: false } },
  }
  const sent = []
  let book
  const open = (data) =>
    session(
      data,
      ['A'],
      async (request) => {
        sent.push(request.message)
        return answer('DO: wait')
      },
      (next) => {
        book = next
      },
    )
  await play(open(saved), 'retry')
  assert.doesNotMatch(sent[0], /stone thumb|red sun/)
  assert.equal(book.prompt, 3)
  const old = book.current.events[0]
  delete old.prompt // Original journals carried this only on the book.
  const original = structuredClone(book)
  const game = open(book)
  await play(game, 'turn', { words: 'Look up.' })
  assert.equal(book.prompt, 4)
  assert.deepEqual(
    book.current.events.map((e) => e.prompt),
    [3, 4],
  )
  assert.deepEqual(book.current.events[0], { ...old, prompt: 3 })
  assert.equal(book.current.state.moves, 23)
  assert.equal(book.current.events[1].observation, sent[1].slice(sent[1].indexOf('\n') + 1))
  assert.match(sent[1], /red sun.*stone thumb/)
  assert.deepEqual(saved.current.events, [])
  assert.deepEqual(old, original.current.events[0])
})
