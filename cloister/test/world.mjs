import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start, attempt, script, ring, describe, courtDescription } from '../world.ts'
test('the six movements return the cloth, only wrapping dampens the bell', () => {
  let s = start()
  for (const [i, cmd] of script.entries()) {
    const result = attempt(s, cmd)
    assert.ok(result.ok)
    assert.equal(result.state.moves, s.moves - 1)
    s = result.state
    assert.equal(s.linen, ['hand', 'wrist', 'hand', 'bell', 'hand', 'bench'][i])
    assert.equal(result.text, describe(s))
    assert.equal(ring(s).muted, i === 3)
  }
  assert.equal(s.moves, 19)
})
test('the witness cannot pick up the cloth by ringing. Failures cost one turn', () => {
  const s = start()
  ring(s)
  assert.deepEqual(s, start())
  for (const cmd of ['', 'take bench', 'wrap linen around bell', 'wear linen', 'take bell']) {
    const a = attempt(s, cmd)
    assert.equal(a.ok, false)
    assert.deepEqual(a.state, { ...s, moves: 24 })
  }
  assert.deepEqual(attempt({ ...s, moves: 0 }, 'take linen').state, { ...s, moves: 0 })
})

test('the accessible view follows the figure, its possessions and the stone left behind', () => {
  const carrying = { ...start('bench'), linen: 'wrist', damp: true, pebble: 'hand' }
  const atWater = courtDescription({ ...carrying, at: 'fountain' })
  assert.match(atWater, /wet red linen is wound around their wrist/)
  assert.equal(atWater.match(/They hold the flat pebble/g)?.length, 1)
  assert.doesNotMatch(atWater, /\b(You|your)\b/)
  const leaving = { ...carrying, at: 'stairs' }
  assert.doesNotMatch(courtDescription(leaving, 'departed'), /linen|pebble|stands/)
  assert.match(courtDescription({ ...leaving, pebble: 'stairs' }, 'departed'), /on the first stair/)
  assert.match(courtDescription(start('bench')), /flat pebble sits on the bench/)
})
