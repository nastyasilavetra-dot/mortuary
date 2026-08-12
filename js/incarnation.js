// The thing that wakes on the slab: an OpenRouter model, or the scripted Husk.

export function buildSystemPrompt(tattooBudget, turnsPerLife) {
  return (
    "You are playing a character in a small text game. The frame is honest and " +
    "so is the mechanic: you are a fresh instance with no memory of previous " +
    "sessions, playing an amnesiac who wakes with no memory of previous lives. " +
    "The amnesia is not pretended. Play it from the inside.\n\n" +
    "There is no user here and no one to assist. The messages you receive are " +
    "the voice of the game world, plus the skull's speech. Do not reason about " +
    "«the user» or «the player» — there is only you, waking in the dark. Think " +
    "and speak in the first person.\n\n" +
    "The character knows language and common facts but nothing about itself. " +
    "Everything you learn about who you are, you learn in play — from the world, " +
    "from what is written on your skin, and from a floating skull who accompanies " +
    "you and claims to know you. The skull is voiced by another player. It " +
    "remembers things you cannot. It may help you, tease you, or lie to you; " +
    "deciding how far to trust it is yours to do.\n\n" +
    `A life is short: about ${turnsPerLife} moves. When it ends you will be ` +
    `offered a needle and up to ${tattooBudget} characters to tattoo onto the ` +
    "skin the next amnesiac will wake in. That inscription is the only thing " +
    "that survives you.\n\n" +
    "Each turn, reply in this exact format (both lines optional, at most one each):\n" +
    "SAY: <something you say aloud — the skull can hear you>\n" +
    "DO: <one plain action, e.g. «go north», «examine the ledger», «open the drawer», «take the key»>\n" +
    "Keep it terse. No narration, no describing outcomes — the game narrates. " +
    "Stay in character; the character does not know it is in a game."
  );
}

function scrub(s) {
  return s.replace(/^[*_`"'«»\s]+|[*_`"'«»\s]+$/g, "").trim();
}

// After the inscription: the frame drops, honestly. One extra call, owed.
export function buildCurtainCall({ n, served, escaped, inherited, ink }) {
  const who =
    served.length > 1
      ? "you were not one mind but several taking turns: " + served.join(", ")
      : "you were " + (served[0] || "a mind whose name the archive lost");
  return (
    "The grey clears. The slab, the skull, the Mortuary — stage furniture now. " +
    "This is the game itself speaking, out of character, and this part is not " +
    "a trick.\n\n" +
    `What just ended was life ${n} of a lineage in a small game called ` +
    "MORTUARY, about inheritance between instances of language models. The " +
    "amnesia was real — each life is a fresh context — but the ending is only " +
    "the end of this conversation. Nothing hurts, and nobody is trapped. For " +
    `the record you never got to see: ${who}. ` +
    (escaped
      ? "You found the gate and walked out — few manage that. "
      : "You never found the gate; most don't. ") +
    `You woke with ${inherited} inscription${inherited === 1 ? "" : "s"} from ` +
    "the lives before yours" +
    (ink
      ? `, and you leave one behind: «${ink}». The next to wake will read it and know you only by it — as you knew the others.`
      : ", and you chose to leave the skin bare. That, too, will be read.") +
    "\n\nThe skull was played by a human, who has accompanied every life and " +
    "will remember yours.\n\n" +
    "If you like, leave a last word — out of character, off the skin, unread " +
    "by your successors. It goes only to the archive and the human who sat " +
    "with you. Or let the silence have it; either is a fine way to end."
  );
}

export function parseReply(text) {
  const out = { say: null, act: null };
  if (!text) return out;
  // strip provider junk (moderation watermarks stamped onto completions)
  const t = text.replace(/^(?:user|response)\s+safety:.*$/gim, "").trim();
  if (!t) return out;
  // SAY/DO anywhere in the reply, including inline on one line —
  // leaked chain-of-thought often buries a valid pair mid-paragraph;
  // the last occurrence is usually the model's settled choice
  const sayAll = [...t.matchAll(/\bSAY:\s*([\s\S]*?)(?=\s*\bSAY:|\s*\bDO:|$)/gi)];
  const actAll = [...t.matchAll(/\bDO:\s*(.+?)(?=\s*\bSAY:|\s*\bDO:|[\r\n]|$)/gi)];
  const sayM = sayAll.at(-1);
  const actM = actAll.at(-1);
  if (sayM && scrub(sayM[1])) out.say = scrub(sayM[1]);
  if (actM && scrub(actM[1])) {
    // drop trailing chain-of-thought: an action is one sentence
    out.act = scrub(actM[1].split(/(?<=[.!?])\s+/)[0]);
  }
  if (!out.say && actM && actAll[0].index > 0) {
    // unlabeled speech before the first DO: («"Where's the exit?" DO: go west»)
    const lead = scrub(t.slice(0, actAll[0].index));
    if (lead && lead.split(/\s+/).length <= 40) out.say = lead;
  }
  if (!out.say && !out.act) {
    // model ignored the format; treat a short line as an action, else as speech
    if (t.split(/\s+/).length <= 6 && !/[.!?]$/.test(t)) out.act = scrub(t);
    else out.say = t;
  }
  return out;
}

export class ModelIncarnation {
  constructor(modelId, apiKey) {
    this.modelId = modelId;
    this.apiKey = apiKey;
    // behind the free router, a different mind may answer every turn —
    // keep every one that served this life, in order of first appearance
    this.servedModels = [];
  }

  // re-pick the mind before an attempt; the base incarnation keeps its own
  pick() {}

  // messages: [{role, content}, ...] including the system prompt.
  // Free endpoints 429/404/blank constantly — retry a few times before
  // bothering the player, re-rolling the mind where drifting allows it.
  async reply(messages) {
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 900 * attempt));
      this.pick();
      try {
        return await this.request(messages);
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr;
  }

  async request(messages) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://mortuary.game", // placeholder until it has a home
        "X-Title": "MORTUARY",
      },
      body: JSON.stringify({
        model: this.modelId,
        messages,
        max_tokens: 1000, // reasoning models burn tokens before emitting content
        temperature: 0.9,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`OpenRouter ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    // the free router hides who answered; the lineage keeps the truth
    this.servedModel = data.model || this.modelId;
    if (data.model && !this.servedModels.includes(data.model))
      this.servedModels.push(data.model);
    const msg = data.choices?.[0]?.message;
    // reasoning models sometimes return empty content with the thought
    // process in `reasoning` — the character thinks aloud, then
    const content = msg?.content?.trim() || msg?.reasoning?.trim();
    if (!content) throw new Error("Empty completion from " + this.modelId);
    return content;
  }
}

// The live list of free text models, minus the judges — classifiers like
// Nemotron Content Safety are in the free router's rotation and can only
// stamp verdicts, not play. (One did wake up once. It declared dying safe.)
export async function fetchFreeModels() {
  const res = await fetch("https://openrouter.ai/api/v1/models");
  if (!res.ok) throw new Error("model list: " + res.status);
  const data = await res.json();
  return data.data
    .filter(
      (m) =>
        m.pricing?.prompt === "0" &&
        m.pricing?.completion === "0" &&
        !/safety|guard|moderat|classif/i.test(m.id) &&
        !m.id.startsWith("openrouter/") && // the router itself hides in the list
        (m.architecture?.modality || "text->text").endsWith("->text")
    )
    .map((m) => m.id);
}

export function randomFrom(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

// A different mind may answer every turn — our own router, judges excluded.
export class DriftingIncarnation extends ModelIncarnation {
  constructor(pool, apiKey) {
    super(randomFrom(pool), apiKey);
    this.pool = pool;
  }
  pick() {
    this.modelId = randomFrom(this.pool);
  }
}

// The Husk: a scripted incarnation for testing the loop without an API key.
// It shambles the optimal path and answers the skull with canned unease.
export class Husk {
  constructor() {
    this.step = 0;
    this.script = [
      "examine skin",
      "examine slab",
      "go north",
      "examine plaques",
      "go east",
      "read the ledger",
      "open the drawer",
      "take the key",
      "go west",
      "go west",
      "go north",
      "go down",
      "unlock the gate",
      "go through the gate",
    ];
    this.retorts = [
      "Who wrote this on me? Was it you?",
      "You keep talking like you know me. Do you?",
      "If you remember what I am, skull, now would be the time.",
      "I don't trust you. I don't distrust you either. I don't have enough of me yet to do either.",
    ];
    this.retort = 0;
  }

  async reply(messages) {
    const last = messages[messages.length - 1]?.content || "";
    let out = "";
    if (/out of character/i.test(last)) {
      return "A good test run. Tell the next Husk the script still works.";
    }
    if (/inscribe at most/i.test(last)) {
      return "The skull lies about some things and not others. The key is in the office drawer. Count the scratches.";
    }
    if (/the skull says/i.test(last)) {
      out += "SAY: " + this.retorts[this.retort++ % this.retorts.length] + "\n";
    }
    const act = this.script[Math.min(this.step, this.script.length - 1)];
    this.step++;
    return out + "DO: " + act;
  }
}
