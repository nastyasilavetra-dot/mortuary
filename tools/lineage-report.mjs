// What actually goes wrong in a life, counted rather than guessed at.
//
//   node tools/lineage-report.mjs ~/Downloads/mortuary-lineage-13-lives.json
//
// Reads an exported lineage and reports, per life, how many of its turns were
// spent on nothing -- and what kind of nothing. A turn is this game's unit of
// mortality, so a wasted turn is life taken off a model for a reason that has
// nothing to do with the choices it made.
import { readFileSync } from "fs";
const path = process.argv[2];
if (!path) { console.error("usage: node tools/lineage-report.mjs <lineage.json>"); process.exit(1); }
const d = JSON.parse(readFileSync(path, "utf8"));

const WASTED = {
  hesitate: /You hesitate, and the moment passes/,
  nothing: /Nothing comes of it/,
  nosuch: /You find nothing like that here/,
  noway: /There's no way that direction/,
  which: /^Which way\?/,
  stays: /It stays where it is|It doesn't open|Already open/,
  gate: /The gate is locked fast/,
};

const rows = [];
let totals = {}, sayLens = [], leaks = 0, sayNoAct = 0, actCount = 0, turnsAll = 0;

for (const life of d.lives) {
  if (life.model === "husk") continue;
  const t = life.transcript || [];
  const counts = {};
  let acts = 0, saysWithoutAct = 0, longSays = 0, errors = 0;

  for (let i = 0; i < t.length; i++) {
    const e = t[i];
    if (e.kind === "act") { acts++; actCount++; }
    if (e.kind === "error") errors++;
    if (e.kind === "say") {
      const words = e.text.split(/\s+/).length;
      sayLens.push(words);
      if (words > 60) { longSays++; leaks++; }
      // a say with no act before the next world beat = a spoken turn that did nothing
      let j = i + 1, sawAct = false;
      while (j < t.length && t[j].kind !== "world") { if (t[j].kind === "act") sawAct = true; j++; }
      if (!sawAct) { saysWithoutAct++; sayNoAct++; }
    }
    if (e.kind === "world") {
      for (const [k, re] of Object.entries(WASTED)) {
        if (re.test(e.text)) { counts[k] = (counts[k] || 0) + 1; totals[k] = (totals[k] || 0) + 1; }
      }
    }
  }
  const wasted = Object.values(counts).reduce((a, b) => a + b, 0);
  turnsAll += life.turns;
  rows.push({
    n: life.n, model: (life.model || "").replace(/:free$/, "").slice(0, 34),
    turns: life.turns, escaped: life.escaped, acts, wasted,
    pct: Math.round((wasted / life.turns) * 100), longSays, saysWithoutAct, errors, counts,
  });
}

console.log("life  model                              turns  esc  acts  wasted  %    CoT-leak  spoke-only  errors");
for (const r of rows) {
  console.log(
    String(r.n).padEnd(6) + r.model.padEnd(35) + String(r.turns).padEnd(7) +
    (r.escaped ? "yes" : "no ").padEnd(5) + String(r.acts).padEnd(6) +
    String(r.wasted).padEnd(8) + (r.pct + "%").padEnd(5) +
    String(r.longSays).padEnd(10) + String(r.saysWithoutAct).padEnd(12) + r.errors
  );
}

const modelLives = rows.length;
const wastedAll = rows.reduce((a, r) => a + r.wasted, 0);
console.log(`\n${modelLives} model-driven lives, ${turnsAll} turns spent, ${wastedAll} of them wasted (${Math.round(wastedAll / turnsAll * 100)}%)`);

console.log("\nwhat the wasted turns actually were:");
const LABEL = {
  hesitate: "no usable action in the reply  (charged a turn for nothing)",
  nothing: "action not understood by the parser",
  nosuch: "referred to something that isn't here",
  noway: "tried to walk through a wall",
  which: "said a direction with no destination",
  stays: "tried to take/open something that can't be",
  gate: "tried the gate without the key",
};
Object.entries(totals).sort((a, b) => b[1] - a[1]).forEach(([k, v]) =>
  console.log(`  ${String(v).padStart(4)}  ${LABEL[k]}`));

sayLens.sort((a, b) => a - b);
console.log(`\nspoken lines: ${sayLens.length}, median ${sayLens[Math.floor(sayLens.length / 2)]} words, ` +
  `longest ${sayLens[sayLens.length - 1]} words, ${leaks} over 60 words (reasoning spilling into speech)`);
console.log(`turns where the life spoke but never acted: ${sayNoAct}`);
