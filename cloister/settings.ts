const select = (id: string) => document.getElementById(id) as HTMLSelectElement
const dialog = document.getElementById('preferences') as HTMLDialogElement
const size = select('size'),
  motion = select('motion'),
  sound = select('sound')
const storageKey = 'mortuary-view'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
motion.value = reduced.matches ? 'still' : 'full'
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
  for (const field of [size, motion, sound]) {
    if (Array.from(field.options).some((o) => o.value === saved[field.id]))
      field.value = saved[field.id]
  }
} catch {
  /* Preferences are optional on file URLs. */
}
document.documentElement.dataset.size = size.value
document.getElementById('settings')!.onclick = () => dialog.showModal()
document.getElementById('done')!.onclick = () => dialog.close()

export const prefs = {
  get still() {
    return motion.value === 'still'
  },
  get moving() {
    return motion.value === 'full'
  },
  get sound() {
    return sound.value
  },
  onChange: () => {},
}
dialog.onchange = () => {
  document.documentElement.dataset.size = size.value
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ size: size.value, motion: motion.value, sound: sound.value }),
    )
  } catch {
    /* These settings can still be used for the rest of the session. */
  }
  prefs.onChange()
}
