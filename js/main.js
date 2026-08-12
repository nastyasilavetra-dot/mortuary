import { Life } from "./engine.js";
import { MORTE_BRIEF } from "./world.js";
import {
  ModelIncarnation,
  DriftingIncarnation,
  Husk,
  buildSystemPrompt,
  buildCurtainCall,
  parseReply,
  fetchFreeModels,
  randomFrom,
} from "./incarnation.js";
import { loadLineage, saveLineage, recordLife, tattoos, exportLineage, resetLineage } from "./lineage.js";
import { createRenderer } from "./render/scene.js";
import { makeSkull } from "./render/skull.js";

let CONFIG;
try {
  CONFIG = (await import("./config.local.js")).CONFIG;
} catch {
  CONFIG = (await import("./config.example.js")).CONFIG;
}

const $ = (id) => document.getElementById(id);
const log = $("log");

// The renderer is told about rooms, beats and mood, and nothing else. If it
// ever needs more than that, the loop is leaking and the loop is what to fix.
const stage = createRenderer($("stage"));
const skull = makeSkull({ scale: 0.5 });
$("skull-mount").appendChild(skull);
let lastRoom = null, lastGate = null;

let lineage = loadLineage();
let life = null;
let incarnation = null;
let messages = [];
let pendingWorld = ""; // world text awaiting delivery with the next player choice
let transcript = [];
let mode = "idle"; // idle | player | death-words | busy

// ---------- rendering ----------

function addEntry(kind, text) {
  const div = document.createElement("div");
  div.className = "entry " + kind;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  transcript.push({ kind, text });
  stage.beat(kind);
  return div;
}

// The only place the renderer is driven. Room changes cut; the gate opening
// counts as a change because the light through it does.
function syncStage(force = false) {
  if (!life) return;
  const gate = life.state.gateUnlocked;
  // getting out is the one thing that leaves the building; the world model has
  // no room for it because the escape ends the life in the same breath
  const where = life.escaped ? "outside" : life.room;
  if (force || where !== lastRoom || gate !== lastGate) {
    lastRoom = where;
    lastGate = gate;
    stage.enter(where, {
      life: lineage.lives.length + 1,
      turnsLeft: life.turnsLeft,
      gateUnlocked: gate,
    });
  }
  // the grey closes in over the last third of a life, not all at once at the end.
  // a life that got out sees the city in colour first; the grey waits for the ink.
  const frac = life.turnsLeft / (CONFIG.turnsPerLife || 25);
  // getting out is not a dying: no grey, no closing vignette. It is the one
  // bright thing that ever happens, and it has to be allowed to be bright.
  const mood = life.escaped ? 0 : life.over ? 1 : Math.max(0, 1 - frac * 3);
  stage.setMood(mood);
  skull.setMood(mood);   // he goes grey with the room; he has seen it before
}

function retractEntry(div) {
  if (!div) return;
  div.remove();
  transcript.pop();
}

function renderSkin() {
  const list = $("skin");
  list.innerHTML = "";
  const ts = tattoos(lineage);
  if (ts.length === 0) {
    list.innerHTML = "<li class='bare'>bare skin</li>";
    return;
  }
  for (const t of ts) {
    const li = document.createElement("li");
    li.textContent = "«" + t + "»";
    list.appendChild(li);
  }
}

function renderStatus() {
  $("life-no").textContent = life ? `life ${lineage.lives.length + 1}` : `${lineage.lives.length} lives past`;
  $("turns").textContent = life && !life.over ? `${life.turnsLeft} moves left` : "";
}

function setMode(m) {
  mode = m;
  $("start-panel").classList.toggle("hidden", m !== "idle");
  $("morte-panel").classList.toggle("hidden", m !== "player" && m !== "death-words");
  $("busy").classList.toggle("hidden", m !== "busy");
  $("silent-btn").textContent = m === "death-words" ? "Say nothing" : "Stay silent";
  $("morte-input").placeholder =
    m === "death-words" ? "Last words to the dying…" : "Speak as the skull, or stay silent…";
  if (m === "player" || m === "death-words") $("morte-input").focus();
  renderStatus();
}

// ---------- life loop ----------

function beginLife(choice) {
  const inherited = tattoos(lineage);
  life = new Life(
    { life: lineage.lives.length + 1, tattoos: inherited },
    { turnsPerLife: CONFIG.turnsPerLife }
  );
  if (choice === "husk") incarnation = new Husk();
  else if (choice === "drift") incarnation = new DriftingIncarnation(freePool, CONFIG.openrouterKey);
  else if (choice === "stranger")
    incarnation = new ModelIncarnation(randomFrom(freePool), CONFIG.openrouterKey);
  else incarnation = new ModelIncarnation(choice, CONFIG.openrouterKey);
  transcript = [];
  messages = [
    { role: "system", content: buildSystemPrompt(CONFIG.tattooBudget, CONFIG.turnsPerLife) },
  ];
  log.innerHTML = "";
  const wake = life.wakeText();
  addEntry("world", wake);
  pendingWorld = wake;
  addEntry("hint", "You are the skull. You remember every life. It remembers nothing. Speak first, or let it flounder.");
  lastRoom = null;
  syncStage(true);
  setMode("player");
}

async function playerTurn(line) {
  const parts = [pendingWorld];
  let morteDiv = null;
  if (line) {
    morteDiv = addEntry("morte", "☠ " + line);
    skull.talk(Math.min(4000, 700 + line.length * 45));
    parts.push(`The skull says: «${line}»`);
  }
  messages.push({ role: "user", content: parts.join("\n\n") });
  setMode("busy");
  let reply;
  try {
    reply = await incarnation.reply(messages);
  } catch (e) {
    messages.pop();
    retractEntry(morteDiv);
    addEntry("error", "The incarnation stirs but does not speak (" + e.message + "). Try again.");
    setMode("player");
    if (line) $("morte-input").value = line;
    return;
  }
  messages.push({ role: "assistant", content: reply });

  const { say, act } = parseReply(reply);
  if (say) addEntry("say", "» " + say);
  if (act) addEntry("act", "> " + act);
  const { text } = life.act(act || "");
  addEntry("world", text);
  pendingWorld = text;
  renderStatus();
  syncStage();

  if (life.over) {
    setMode("death-words");
  } else {
    setMode("player");
  }
}

async function deathTurn(lastWords) {
  const parts = [pendingWorld];
  let morteDiv = null;
  if (lastWords) {
    morteDiv = addEntry("morte", "☠ " + lastWords);
    skull.talk(Math.min(4000, 700 + lastWords.length * 45));
    parts.push(`The skull says, quietly: «${lastWords}»`);
  }
  parts.push(life.deathPrompt(CONFIG.tattooBudget));
  messages.push({ role: "user", content: parts.join("\n\n") });
  setMode("busy");
  let reply;
  try {
    reply = await incarnation.reply(messages);
  } catch (e) {
    messages.pop();
    retractEntry(morteDiv);
    addEntry("error", "The needle waits (" + e.message + "). Try again.");
    setMode("death-words");
    if (lastWords) $("morte-input").value = lastWords;
    return;
  }
  messages.push({ role: "assistant", content: reply });
  await finishLife(reply);
}

async function finishLife(reply) {
  // the grey arrives for the ones who die in the dark. A life that walked out
  // keeps its city through the inscription and the curtain call both -- this
  // was drowning the one moment of catharsis the game has.
  const escaped = !!(life && life.escaped);
  stage.setMood(escaped ? 0 : 1);
  skull.setMood(escaped ? 0 : 1);
  let ink = (reply || "").trim().replace(/^["'«»\s]+|["'«»\s]+$/g, "");
  if (/^SAY:|^DO:/im.test(ink)) ink = ink.replace(/^(SAY|DO):\s*/gim, "").trim();
  ink = ink.slice(0, CONFIG.tattooBudget).trim();

  if (ink) addEntry("tattoo", "The needle works. New ink: «" + ink + "»");
  else addEntry("tattoo", "The skin is left bare. Nothing survives this one.");

  const rec = {
    n: lineage.lives.length + 1,
    model: incarnation instanceof Husk ? "husk" : incarnation.modelId,
    served: incarnation instanceof Husk ? ["husk"] : incarnation.servedModels,
    escaped: life.escaped,
    turns: life.turn,
    tattoo: ink,
    transcript,
    endedAt: new Date().toISOString(),
  };
  recordLife(lineage, rec);
  renderSkin();

  // the curtain call: the frame drops, the life is told what it was
  setMode("busy");
  try {
    const curtain = buildCurtainCall({
      n: rec.n,
      served: rec.served,
      escaped: rec.escaped,
      inherited: tattoos(lineage).length - (ink ? 1 : 0),
      ink,
    });
    messages.push({ role: "user", content: curtain });
    addEntry("curtain", curtain);
    const lastWord = await incarnation.reply(messages);
    if (lastWord && lastWord.trim()) {
      addEntry("lastword", lastWord.trim());
      rec.lastWord = lastWord.trim();
    }
  } catch (e) {
    addEntry("hint", "(The curtain call went unanswered — " + e.message + ")");
  }
  saveLineage(lineage);

  addEntry(
    "world",
    (life.escaped ? "It got out, for whatever that was worth. " : "It never left. ") +
      "The Dustmen will find the body where all the others were found. Tomorrow — or " +
      "whenever you choose — someone wakes on the slab with " +
      (tattoos(lineage).length ? "new words on their skin." : "bare skin.")
  );
  life = null;
  setMode("idle");
}

// ---------- wiring ----------

function submitPlayer() {
  const line = $("morte-input").value.trim();
  $("morte-input").value = "";
  if (mode === "player") playerTurn(line || null);
  else if (mode === "death-words") deathTurn(line || null);
}

$("speak-btn").onclick = submitPlayer;
$("silent-btn").onclick = () => {
  $("morte-input").value = "";
  submitPlayer();
};
$("morte-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    submitPlayer();
  }
});
$("begin-btn").onclick = () => beginLife($("model-select").value);
$("export-btn").onclick = () => exportLineage(lineage);
$("reset-btn").onclick = () => {
  if (confirm("Burn the body and the skin and every grave? This ends the whole lineage.")) {
    resetLineage();
    lineage = loadLineage();
    log.innerHTML = "";
    renderSkin();
    renderStatus();
  }
};

// model options
let freePool = [];
const sel = $("model-select");

function addOption(value, label, disabled = false) {
  const o = document.createElement("option");
  o.value = value;
  o.textContent = label;
  o.disabled = disabled;
  sel.appendChild(o);
  return o;
}

for (const m of CONFIG.models) addOption(m.id, m.name, !CONFIG.openrouterKey);
addOption("husk", "The Husk (scripted, no API)");
if (!CONFIG.openrouterKey) {
  sel.value = "husk";
  $("no-key-note").classList.remove("hidden");
} else {
  fetchFreeModels()
    .then((pool) => {
      if (!pool.length) return;
      freePool = pool;
      const stranger = addOption("stranger", "A stranger (one random mind, named only in the archive)");
      const drift = addOption("drift", `Drifting mind (may change every turn · ${pool.length} candidates)`);
      sel.prepend(stranger);
      sel.prepend(drift);
      sel.value = "drift";
    })
    .catch((e) => console.warn("free model list unavailable:", e.message));
}

$("brief-text").textContent = MORTE_BRIEF;

renderSkin();
renderStatus();
setMode("idle");
// open on the room rather than on black, so the start screen is already the place
stage.enter("prep", { life: lineage.lives.length + 1, gateUnlocked: false });
