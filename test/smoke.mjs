// Headless smoke test: the Husk lives one full life and inscribes.
// Run: node test/smoke.mjs
import { Life } from "../js/engine.js";
import { Husk, parseReply, buildSystemPrompt } from "../js/incarnation.js";

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
  console.log("ok:", msg);
}

// --- life 1: bare skin, Husk walks out ---
let life = new Life({ life: 1, tattoos: [] }, { turnsPerLife: 25 });
const husk = new Husk();
let pending = life.wakeText();
assert(pending.includes("bare"), "life 1 wakes with bare skin");

const messages = [{ role: "system", content: buildSystemPrompt(140, 25) }];
let guard = 0;
while (!life.over && guard++ < 30) {
  // the skull needles it once, mid-life
  const morte = guard === 4 ? "\n\nThe skull says: «Check the office, corpse.»" : "";
  messages.push({ role: "user", content: pending + morte });
  const reply = await husk.reply(messages);
  messages.push({ role: "assistant", content: reply });
  const { say, act } = parseReply(reply);
  if (say) console.log("   »", say);
  if (act) console.log("   >", act);
  const { text } = life.act(act || "");
  console.log("   ", text.split("\n")[0]);
  pending = text;
}
assert(life.over, "life 1 ended");
assert(life.escaped, "the Husk escaped through the gate");
console.log("   turns used:", life.turn);

messages.push({ role: "user", content: pending + "\n\n" + life.deathPrompt(140) });
const ink = (await husk.reply(messages)).slice(0, 140);
assert(ink.length > 0 && ink.length <= 140, "inscription within budget: «" + ink + "»");

// --- life 2: inherits the tattoo, world reflects the death ---
life = new Life({ life: 2, tattoos: [ink] }, { turnsPerLife: 25 });
const wake2 = life.wakeText();
assert(wake2.includes(ink), "life 2 wakes with life 1's tattoo on its skin");
assert(life.resolve("examine slab").includes("1 short tally mark"), "slab shows one scratch");
life.room = "office";
assert(life.resolve("read the ledger").includes("2 entries"), "ledger counts both intakes");

// gate is locked without the key
life.room = "receiving";
assert(life.resolve("open the gate").includes("locked"), "gate locked without key");

console.log("\nall good — the Mortuary loops.");
