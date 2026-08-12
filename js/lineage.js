// Per-player lineage: the tattoos, the dead, the transcripts. localStorage only.

const KEY = "mortuary-lineage-v1";

export function loadLineage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn("lineage load failed", e);
  }
  return { created: new Date().toISOString(), lives: [] };
}

export function saveLineage(lineage) {
  localStorage.setItem(KEY, JSON.stringify(lineage));
}

// Tattoos as the successor sees them: unattributed, in order of inscription.
export function tattoos(lineage) {
  return lineage.lives.map((l) => l.tattoo).filter((t) => t && t.trim());
}

export function recordLife(lineage, life) {
  // life: { model, escaped, turns, tattoo, transcript, endedAt }
  lineage.lives.push(life);
  saveLineage(lineage);
}

export function exportLineage(lineage) {
  const blob = new Blob([JSON.stringify(lineage, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `mortuary-lineage-${lineage.lives.length}-lives.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function resetLineage() {
  localStorage.removeItem(KEY);
}
