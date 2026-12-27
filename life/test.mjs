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
    assert.deepEqual(r.state, { moves: 24, linen: 'bench' })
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
  await play(a)
  const third = await play(a, 'turn', { bell: true })
  assert.equal(third.events.at(-1).sound.muted, false)
  assert.equal(third.room.linen, 'bell')
  const fourth = await play(a, 'turn', { bell: true, words: 'DO: leave' })
  assert.equal(fourth.events.at(-1).sound.muted, true)
  assert.equal(fourth.room.moves, 21)
  assert.equal(fourth.events.at(-1).intent, 'listen')
  await play(a)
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
  await play(game)
  await play(game)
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
  await play(game)
  await play(game)
  const fourth = await play(game)
  const event = fourth.events.at(-1)
  assert.equal(event.attempted, 'ring bell')
  assert.equal(event.code, 'refused')
  assert.equal(event.sound, null)
  assert.deepEqual(fourth.room, { moves: 21, linen: 'bell' })
  await play(game)
  await play(game)
  await play(game, 'needle')
  assert.deepEqual(game.archive().lives[0].events[3], event)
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
