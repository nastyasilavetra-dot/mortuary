// Portable test console. Only the deterministic control runs in the browser.
import { session, empty } from './engine.ts'
import { husk } from './minds.ts'
const key = 'mortuary-offline-cloister-2'
let initial = empty()
try {
  const raw = localStorage.getItem(key)
  if (raw) initial = JSON.parse(raw)
} catch {
  document.body.dataset.transient = 'true'
}
const game = session(initial, ['Husk'], husk, (next) => {
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    document.body.dataset.transient = 'true'
  }
})
Object.assign(window, { offline: game })
