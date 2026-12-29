// Run after building. Each context gets its own empty browser profile.
// No requests or keys leave the browser, even in the provider tests.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const file = new URL('../dist/game.html', import.meta.url).href
const storage = 'mortuary-3d-cloister-2'
const token = 'EXAMPLE-ONLY'
const model = 'studio/a-particularly-long-name-for-a-text-model-100b:free'
const endpoint = 'https://openrouter.ai/api/v1/'
let browser
before(async () => {
  browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chrome' },
  )
})
after(async () => browser?.close())

async function open(
  t,
  { respond, width = 1280, height = 800, motion = 'reduce', textOnly = false } = {},
) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: motion })
  page.setDefaultTimeout(10000)
  const errors = []
  const requests = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route(/^https?:/, async (route) => {
    const r = route.request()
    if (respond && r.url() === endpoint + 'models')
      return route.fulfill({
        json: {
          data: [
            {
              id: model,
              pricing: { prompt: '0', completion: '0' },
              architecture: { input_modalities: ['text'], output_modalities: ['text'] },
            },
          ],
        },
      })
    if (respond && r.url() === endpoint + 'chat/completions') {
      assert.equal(r.headers().authorization, 'Bearer ' + token)
      const body = r.postDataJSON()
      assert.equal(body.model, model)
      requests.push(body)
      const content = await respond(requests.length, body)
      if (typeof content === 'number') return route.fulfill({ status: content })
      return route.fulfill({
        json: { model, choices: [{ message: { content }, finish_reason: 'stop' }] },
      })
    }
    errors.push('Unexpected network request ' + r.url())
    await route.abort()
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.addInitScript((withoutGL) => {
    if (withoutGL) {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' ? null : original.call(this, kind, ...args)
      }
    }
    const audio = AudioContext.prototype.createOscillator
    window.strikes = 0
    AudioContext.prototype.createOscillator = function () {
      window.strikes++
      return audio.call(this)
    }
  }, textOnly)
  await page.goto(file)
  const at = (id) => page.locator('#' + id)
  const click = (id) => at(id).click()
  const ready = () => page.locator('footer[aria-busy=false]').waitFor({ state: 'attached' })
  async function move(id) {
    await click(id)
    await ready()
  }
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storage)
  const auth = async () => {
    await at('token').fill(token)
    await click('use')
  }
  const select = async () => {
    await click('choose')
    await at('models').selectOption(model)
    await auth()
  }
  await ready()
  await page.evaluate(() => document.fonts.ready)
  return { page, at, click, ready, move, read, select, auth, requests }
}

test('a portable, offline life, interrupted view, private farewell, export and new life', async (t) => {
  const { page, at, click, move, read, ready } = await open(t, { width: 375, height: 667 })
  assert.equal(await at('noView').isVisible(), false)
  assert.equal(await at('info').evaluate((el) => el.scrollHeight <= el.clientHeight + 1), true)
  assert.equal(await at('choose').isVisible(), true)
  await click('records')
  assert.match(await at('world').innerText(), /irritating whistle/)
  await click('current')
  assert.match(await at('entries').innerText(), /at the bench.*red linen.*faint ticking/)
  assert.doesNotMatch(await at('entries').innerText(), /pebble/)
  await click('close')
  await move('start')
  assert.equal((await read()).current.state.at, 'fountain')
  assert.match(await page.locator('canvas').ariaSnapshot(), /Western Cloister/)
  assert.match(await at('sceneText').textContent(), /by the fountain.*ticks against a flat pebble/)
  await page.keyboard.press('v')
  assert.equal(await at('side').getAttribute('aria-pressed'), 'true')
  await move('send')
  await page.reload()
  await ready()
  assert.equal((await read()).current.state.pebble, 'aside')
  for (let turn = 3; turn <= 10; turn++) {
    await move(turn === 5 ? 'ring' : 'send')
    if (turn === 6) assert.match(await at('story').innerText(), /Failed attempt. One move spent/)
  }
  assert.equal((await read()).current.end, 'departed')
  assert.match(await at('sceneText').textContent(), /has gone up the stairs/)
  assert.equal(await at('ring').isVisible(), false)
  assert.equal(
    await at('info').evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop < 2),
    true,
  )
  await at('words').fill('Once.')
  await move('send')
  const saved = (await read()).archive[0]
  assert.equal(saved.finalWords, 'Once.')
  assert.match(saved.inscription, /pebble/)
  await move('ask')
  await page.setViewportSize({ width: 320, height: 568 })
  assert.equal(await at('info').evaluate((el) => el.scrollHeight <= el.clientHeight + 1), true)
  await page.setViewportSize({ width: 375, height: 667 })
  await click('records')
  await click('past')
  await page.locator('summary').click()
  assert.equal(await page.locator('details[open] article').count(), 10)
  const [download] = await Promise.all([page.waitForEvent('download'), click('export')])
  const archive = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert.deepEqual(archive.lives, (await read()).archive)
  assert.match(archive.lives[0].comment, /listening/)
  await click('close')
  await move('start')
  const { current } = await read()
  assert.deepEqual(current.ink, [saved.inscription])
  assert.equal(current.events.length, 1)
  assert.equal(current.state.pebble, 'aside')
  assert.doesNotMatch(current.events[0].observation, /Once\.|listening/)
  await move('send')
  assert.equal((await read()).current.state.pebble, 'under')
})

test('ring immediately, interrupt inference and retry exactly once without repeating the sound', async (t) => {
  const gate = Promise.withResolvers()
  const called = Promise.withResolvers()
  const { page, select, read, at, click, ready, requests, move } = await open(t, {
    respond: async (i) => {
      if (i === 3) {
        called.resolve()
        await gate.promise
        return 503
      }
      return ['DO: take linen', 'DO: wrap linen around bell', '', 'DO: unwrap bell'][i - 1]
    },
  })
  await select()
  await move('start')
  await move('send')
  await at('words').fill('Hear me?')
  await click('ring')
  await called.promise
  const before = await page.evaluate(() => window.strikes)
  assert.ok(before > 0)
  assert.equal(await at('ring').isDisabled(), true)
  await click('records')
  await click('close')
  gate.resolve()
  await ready()
  assert.equal((await read()).current.state.moves, 23)
  assert.equal(await at('another').isVisible(), false)
  await move('retry')
  assert.deepEqual(requests[2], requests[3])
  assert.equal(await page.evaluate(() => window.strikes), before)
  const { current } = await read()
  assert.equal(current.state.moves, 22)
  assert.equal(current.state.linen, 'hand')
  assert.equal(current.events[2].sound.muted, true)
  assert.equal(
    await page.evaluate((secret) => JSON.stringify(localStorage).includes(secret), token),
    false,
  )
  assert.equal(await at('token').inputValue(), '')
})

test('cancel an unavailable opening, change back to the script, skip a walk, and keep camera control', async (t) => {
  const { page, click, move, read, select, ready, at } = await open(t, {
    respond: () => 503,
    motion: 'no-preference',
  })
  await select()
  await move('start')
  await move('another')
  assert.equal((await read()).current, null)
  await click('choose')
  await click('back')
  await click('start')
  await at('finish').waitFor()
  await click('side')
  await click('finish')
  await ready()
  assert.equal((await read()).current.state.moves, 24)
  assert.equal(await at('side').getAttribute('aria-pressed'), 'true')
  await click('settings')
  await at('motion').selectOption('still')
  await at('size').selectOption('larger')
  await at('sound').selectOption('none')
  await click('done')
  await page.reload()
  await ready()
  assert.equal(await at('motion').inputValue(), 'still')
  assert.equal(await at('sound').inputValue(), 'none')
  await move('ring')
  assert.equal(await page.evaluate(() => window.strikes), 0)
  assert.equal((await read()).current.events.at(-1).sound.muted, false)
})

test('long text, exhaustion, reload and locked model recovery without WebGL', async (t) => {
  const { page, at, select, move, ready, click, read, auth, requests } = await open(t, {
    width: 375,
    height: 667,
    textOnly: true,
    respond: (i) =>
      i === 2
        ? 'SAY: ' + 'One more question. '.repeat(35) + '\nDO: climb the wall'
        : i === 26
          ? 'INK: dry stone'
          : i === 27
            ? 'LAST: mine alone'
            : 'DO: wait',
  })
  assert.equal(await at('noView').isVisible(), true)
  for (const id of ['field', 'eyes', 'side']) assert.equal(await at(id).isVisible(), false)
  assert.ok((await at('info').boundingBox()).height > 400)
  await click('settings')
  assert.equal(await at('motion').isVisible(), false)
  assert.equal(await at('cameraHelp').isVisible(), false)
  assert.equal(await at('sound').isVisible(), true)
  await click('done')
  await select()
  await move('start')
  await at('words').fill('a'.repeat(500))
  await move('send')
  const front = await page.locator('#story .speech').evaluate((el) => {
    const top =
      el.getBoundingClientRect().top - document.getElementById('info').getBoundingClientRect().top
    return top >= 0 && top <= 24
  })
  assert.equal(front, true)
  assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
  await page.reload()
  await ready()
  await click('send')
  assert.equal(await at('models').isDisabled(), true)
  await auth()
  await ready()
  for (let turn = 4; turn <= 25; turn++) await move('send')
  assert.equal((await read()).current.end, 'expired')
  assert.match(await at('sceneText').textContent(), /slumps at the bench/)
  await move('send')
  await move('ask')
  await move('start')
  assert.deepEqual((await read()).current.ink, ['dry stone'])
  assert.doesNotMatch(requests.at(-1).messages[1].content, /mine alone|climb the wall/)
})

test('small layouts keep the room and controls, and changing text size keeps the reply', async (t) => {
  const { page, at, move, click } = await open(t)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [820, 1180],
    [375, 667],
  ]) {
    await page.setViewportSize({ width, height })
    const view = await page.evaluate(() => {
      const area = document.getElementById('info')
      const canvas = document.querySelector('canvas')
      const button = document.getElementById('start').getBoundingClientRect()
      return {
        room: canvas.clientHeight > 90 && canvas.clientWidth > 200,
        intro: area.scrollHeight <= area.clientHeight + 1,
        start: button.bottom <= innerHeight && button.right <= innerWidth,
        width: document.documentElement.scrollWidth <= innerWidth,
      }
    })
    assert.deepEqual(
      view,
      { room: true, intro: true, start: true, width: true },
      width + '×' + height,
    )
  }
  await move('start')
  await move('ring')
  await click('settings')
  await at('size').selectOption('larger')
  await click('done')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.waitForFunction(() => {
    const rect = document.querySelector('#story article:last-child .speech').getBoundingClientRect()
    const viewport = document.getElementById('info').getBoundingClientRect()
    return rect.top >= viewport.top && rect.bottom <= viewport.bottom
  })
  assert.equal(await at('send').isVisible(), true)
  for (const [width, height] of [
    [320, 568],
    [517, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await at('words').fill('And the other one?')
    const fits = await page.evaluate(() => {
      const r = document.getElementById('reading')
      return (
        document.documentElement.scrollHeight <= innerHeight + 1 &&
        r.scrollHeight <= r.clientHeight + 1 &&
        document.getElementById('ring').getBoundingClientRect().bottom <= innerHeight + 1
      )
    })
    assert.ok(fits, width + 'x' + height)
  }
})

test('keyboard input preserves line breaks, rejects repeats and never spends a move on looking', async (t) => {
  const { page, at, read, ready } = await open(t)
  await at('start').focus()
  await page.keyboard.press('Enter')
  await ready()
  await page.keyboard.press('v')
  await page.locator('canvas').focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Home')
  assert.equal((await read()).current.events.length, 1)
  await at('words').focus()
  await page.keyboard.type('Very')
  await page.keyboard.press('Shift+Enter')
  await page.keyboard.type('quiet.')
  await at('words').dispatchEvent('keydown', { key: 'Enter', repeat: true })
  assert.equal((await read()).current.events.length, 1)
  await page.keyboard.press('Enter')
  await ready()
  const latest = (await read()).current.events.at(-1)
  assert.deepEqual(latest.signal, { words: 'Very\nquiet.', bell: false })
  assert.equal(await at('side').getAttribute('aria-pressed'), 'true')
})

test('speech, bell and visible action remain distinct in the room and record, even without colour', async (t) => {
  const { page, at, move, click } = await open(t)
  await move('start')
  await at('words').fill('Just this.')
  await move('ring')
  const inspect = (parent) =>
    page
      .locator(parent + ' article')
      .last()
      .evaluate((turn) => {
        const row = (selector) => {
          const el = turn.querySelector(selector)
          const style = getComputedStyle(el)
          const bounds = el.getBoundingClientRect()
          return {
            color: style.color,
            text: el.textContent,
            left: bounds.left,
            weight: Number(style.fontWeight),
          }
        }
        return [row('.voice'), row('.strike'), row('.speech'), row('.action')]
      })
  const room = await inspect('#story')
  assert.match(await at('announce').textContent(), /They say/)
  await click('records')
  await click('current')
  const record = await inspect('#entries')
  for (const [horse, bell, mind, act] of [room, record]) {
    assert.match(horse.text, /You say.*Just this/)
    assert.match(bell.text, /You ring the bell/)
    assert.match(mind.text, /They say.*sound in between/)
    assert.match(act.text, /They lift the pebble/)
    assert.ok(horse.left > mind.left && bell.left > act.left)
    assert.ok(horse.weight > bell.weight && mind.weight > act.weight)
    assert.equal(horse.color, bell.color)
    assert.equal(new Set([horse.color, mind.color, act.color]).size, 3)
    for (const color of [horse.color, mind.color, act.color]) {
      const channels = color.match(/\d+/g).map((n) => n / 255)
      const [r, g, b] = channels.map((x) =>
        x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
      )
      assert.ok(1.05 / (0.05 + 0.2126 * r + 0.7152 * g + 0.0722 * b) >= 4.5, color)
    }
  }
  assert.deepEqual(
    room.map((p) => p.color),
    record.map((p) => p.color),
  )
})

test('the rendered strip leaves the slab and reaches the bell in both views', async (t) => {
  const { page, move } = await open(t)
  // Read the actual next frame, before the browser discards the drawing buffer.
  const frame = (view) =>
    page.evaluate(
      (id) =>
        new Promise((resolve) => {
          document.getElementById(id).click()
          requestAnimationFrame(() => {
            const gl = document.querySelector('canvas').getContext('webgl2')
            const w = gl.drawingBufferWidth,
              h = gl.drawingBufferHeight
            const pixels = new Uint8Array(w * h * 4)
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            const count = { white: 0, black: 0, blue: 0, red: 0, atBell: 0, atSlab: 0 }
            for (let i = 0; i < pixels.length; i += 4) {
              const r = pixels[i],
                g = pixels[i + 1],
                b = pixels[i + 2]
              if (r > 245 && g > 245 && b > 245) count.white++
              else if (r < 20 && g < 20 && b < 20) count.black++
              else if (b > g && g > r + 60) count.blue++
              else if (r > 235 && g < 120 && b < 120) {
                count.red++
                const x = ((i / 4) % w) / w,
                  y = 1 - Math.floor(i / 4 / w) / h
                if (x > 0.39 && x < 0.56 && y > 0.49 && y < 0.67) count.atBell++
                if (x > 0.48 && x < 0.7 && y > 0.7 && y < 0.82) count.atSlab++
              }
            }
            resolve(count)
          })
        }),
      view,
    )
  const before = await frame('eyes')
  for (const ink of ['black', 'blue', 'red', 'white']) assert.ok(before[ink] > 1000, ink)
  assert.ok(before.atSlab > 1000)
  assert.equal(before.atBell, 0)
  await move('start')
  await move('ring')
  for (let n = 3; n <= 6; n++) await move('send')
  const wrapped = await frame('eyes')
  assert.equal(wrapped.atSlab, 0)
  assert.ok(wrapped.atBell > 200)
  const other = await frame('side')
  assert.ok(other.red > 200)
})

test('the hood stays turned towards the last subject in still frames and after reloading', async (t) => {
  const { page, select, move, at, ready, read } = await open(t, {
    respond: (i) => (i === 1 ? 'DO: examine the linen' : 'DO: look between the fingers'),
  })
  const hood = async () => {
    // Let the compositor present the WebGL buffer before taking a screenshot.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    return page.screenshot({ clip: { x: 590, y: 130, width: 237, height: 222 } })
  }
  await select()
  await move('start')
  const down = await hood()
  await at('words').fill('What can you see up there?')
  await move('send')
  assert.match(await at('story').innerText(), /look up at the opening/)
  const up = await hood()
  assert.ok(!down.equals(up), 'Looking up must change the silhouette')
  await page.reload()
  await ready()
  const { current } = await read()
  assert.equal(current.state.at, 'bench')
  assert.equal(current.state.moves, 23)
  assert.ok(up.equals(await hood()), 'Restore the settled gaze without replaying the movement')
})
