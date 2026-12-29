import { test } from 'node:test'
import { PerspectiveCamera, Scene, Raycaster, Vector3 } from 'three'
import { build } from '../architecture.ts'
import assert from 'node:assert/strict'
import {
  stand,
  frame,
  fountain,
  opening,
  bell,
  sunPoint,
  shoulder,
  skullCenter,
  thresholdStep,
  floorHeight,
  route,
  climb,
  flights,
  stair,
  stones,
  splash,
  table,
  horse,
} from '../places.ts'
import { newExchange } from '../client.ts'
import { choices } from '../router.ts'

test('all six paths skirt the bench, cross the right levels and reverse cleanly', () => {
  for (const [from, a] of Object.entries(stand)) {
    for (const [to, b] of Object.entries(stand)) {
      const path = route(from, to)
      if (from === to) {
        assert.equal(path, undefined)
        continue
      }
      const back = route(to, from)
      assert.ok(path.sample(0).feet.distanceTo(a) < 0.01)
      assert.ok(path.sample(1).feet.distanceTo(b) < 0.01)
      assert.equal(path.sample(0).stride, 0)
      assert.equal(path.sample(1).stride, 0)
      let previous = a
      for (let i = 0; i <= 200; i++) {
        const u = i / 200
        const { feet, yaw, stride } = path.sample(u)
        const { x, y, z } = feet
        assert.equal(y, floorHeight(x, z))
        assert.ok(feet.distanceTo(back.sample(1 - u).feet) < 0.001)
        assert.ok(feet.distanceTo(previous) < 0.065)
        assert.ok(Number.isFinite(yaw) && stride >= 0 && stride <= 1)
        // Conservative clearance from the rectangular bounds of the rounded slab.
        assert.ok(
          Math.hypot(Math.max(0, Math.abs(x) - 1.4), Math.max(0, Math.abs(z - 0.57) - 0.372)) > 0.3,
        )
        previous = feet
      }
    }
  }
})

test('every tread meets the foot, and the jet only hits the stone in its original position', () => {
  assert.deepEqual(climb(0).feet, stand.stairs)
  for (let i = 0; i < flights; i++) {
    assert.ok(climb((i + 1) / flights).feet.distanceTo(stair(i)) < 0.0001)
    assert.ok(climb((i + 0.5) / flights).feet.y < stair(i).y)
  }
  assert.equal(splash.x, stones.under.x)
  assert.equal(splash.z, stones.under.z)
  assert.ok(splash.distanceTo(stones.aside) > 0.35)
})

test('only the next consecutive public event can start an animation', () => {
  const view = (id, count) => ({ id, events: Array(count) })
  assert.equal(newExchange(view(1, 5)), false)
  assert.equal(newExchange(view(1, 1), view(0, 0)), true)
  assert.equal(newExchange(view(2, 1), view(1, 25)), true)
  assert.equal(newExchange(view(2, 0), view(1, 25)), false)
  assert.equal(newExchange(view(1, 25), view(2, 0)), false)
  assert.equal(newExchange(view(1, 10), view(1, 10)), false)
  assert.equal(newExchange(view(1, 10), view(1, 9)), true)
  assert.equal(newExchange(view(1, 10), view(1, 8)), false)
})

test('portable picker only accepts named free models that can read and write text', () => {
  const row = {
    id: 'a/mind:free',
    pricing: { prompt: '0', completion: '0' },
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
  }
  assert.deepEqual(
    choices([
      row,
      { ...row, id: 'openrouter/free' },
      { ...row, id: 'openrouter/auto' },
      { ...row, id: 'a/paid' },
      { ...row, pricing: { ...row.pricing, request: '.01' } },
      { ...row, architecture: { ...row.architecture, output_modalities: ['image'] } },
      { ...row, pricing: undefined },
    ]),
    [row.id],
  )
})

test('the set-down stone is clear of the linen and clears the sightline over the bench', () => {
  const slab = { height: 0.756, farEdge: 0.57 - 0.372 }
  const halfLength = 0.57 / 2
  const radius = 0.121
  assert.ok(stones.bench.x + radius < table.x - halfLength)
  assert.ok(stones.bench.y > slab.height)
  const top = (slab.height - horse.y) / (stones.stairs.y - horse.y)
  assert.ok(horse.clone().lerp(stones.stairs, top).z < slab.farEdge)
  assert.ok(Math.abs(stones.stairs.y - stair(1).y - 0.039) < 0.0001)
  assert.ok(stones.stairs.distanceTo(stand.stairs) < 1)
})

test('both lines of sight stay open until the last footfalls pass behind the hand', () => {
  const scene = new Scene()
  build(scene)
  scene.updateMatrixWorld(true)
  const ray = new Raycaster()
  function clear(from, to) {
    ray.set(from, to.clone().sub(from).normalize())
    ray.far = from.distanceTo(to) - 0.06
    return !ray.intersectObjects(scene.children).length
  }
  function check(feet, visible = true) {
    const head = feet.clone().add(new Vector3(0, 1.84, 0))
    assert.equal(clear(horse, head), visible, 'horse looking towards ' + feet.toArray())
    assert.ok(clear(shoulder(feet), skullCenter), 'looking back from ' + feet.toArray())
  }
  // The reverse paths use the same positions in the opposite order.
  for (const [a, b] of [
    ['bench', 'stairs'],
    ['stairs', 'fountain'],
    ['bench', 'fountain'],
  ]) {
    const path = route(a, b)
    for (let i = 0; i <= 10; i++) check(path.sample(i / 10).feet)
  }
  for (let step = 0; step <= thresholdStep + 1; step += 0.5) check(climb(step / flights).feet)
  // Between treads the head is partly through the threshold.
  for (let step = thresholdStep + 2; step <= flights; step++)
    check(climb(step / flights).feet, false)
})

test('the horse can see the props and the opening on tall and wide canvases', () => {
  const crown = stair(thresholdStep).add(new Vector3(-0.4, 3.16, 0))
  for (const aspect of [0.42, 0.65, 0.9, 1.13, 1.25, 1.36, 1.7, 2.56, 3.1]) {
    const { fov, tilt } = frame(aspect)
    const eye = new PerspectiveCamera(fov, aspect, 0.035, 60)
    eye.position.copy(horse)
    eye.rotation.set(tilt, 0.128, 0, 'YXZ')
    eye.updateMatrixWorld()
    for (const target of [table, stones.bench, fountain, bell, sunPoint, crown, opening]) {
      const { x, y, z } = target.clone().project(eye)
      assert.ok(
        Math.abs(x) < 0.965 && Math.abs(y) < 0.965 && z < 1,
        target.toArray() + ' at aspect ' + aspect,
      )
    }
  }
})
