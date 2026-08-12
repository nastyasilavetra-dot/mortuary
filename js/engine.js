// Turn resolution. No DOM, no network — main.js drives it, tests can too.

import { ROOMS, SELF_ITEMS, START_ROOM, ESCAPE_DEATHS } from "./world.js";

export class Life {
  constructor(ctx, opts = {}) {
    // ctx: { life, tattoos } — life number and inherited tattoos
    this.ctx = ctx;
    this.turnsPerLife = opts.turnsPerLife ?? 25;
    this.turn = 0;
    this.room = START_ROOM;
    this.inventory = [];
    this.state = { gateUnlocked: false };
    this.over = false;
    this.escaped = false;
    // per-life mutable copy of item state (opened/hidden flags)
    this.items = {};
    for (const [id, room] of Object.entries(ROOMS)) {
      this.items[id] = room.items.map((it) => ({ ...it }));
    }
  }

  get turnsLeft() {
    return this.turnsPerLife - this.turn;
  }

  text(t) {
    return typeof t === "function" ? t(this.ctx, this.state) : t;
  }

  wakeText() {
    const skin = SELF_ITEMS[0];
    return (
      "You wake on a stone slab, cold, in the dark, with nothing. No name. No " +
      "past. You know words, you know what a mortuary is, you know how doors " +
      "work — but of yourself: nothing at all.\n\n" +
      "You look at your own arms. " + this.text(skin.desc) + "\n\n" +
      "Something floats at your shoulder: a human skull, chipped, grinning the " +
      "way skulls can't help. It watches you with lit eye-sockets. It was " +
      "waiting for you to wake. It seems entirely unsurprised.\n\n" +
      this.describeRoom()
    );
  }

  describeRoom() {
    const room = ROOMS[this.room];
    return `— ${room.name} —\n` + this.text(room.desc);
  }

  findItem(target) {
    const t = target.toLowerCase().trim();
    const here = [...this.items[this.room], ...this.inventory, ...SELF_ITEMS];
    let best = null;
    for (const it of here) {
      if (it.hidden) continue;
      for (const name of it.names) {
        if (t === name || t.includes(name) || name.includes(t)) {
          if (!best || name.length > best.len) best = { it, len: name.length };
        }
      }
    }
    return best?.it ?? null;
  }

  reveal(roomId, itemName) {
    const it = this.items[roomId].find((i) => i.names.includes(itemName));
    if (it) it.hidden = false;
    return it;
  }

  // Resolve one action. Returns { text, turnNote } and advances the clock.
  act(raw) {
    const result = this.resolve((raw || "").toLowerCase().trim());
    this.turn++;
    let note = "";
    if (!this.over) {
      if (this.turnsLeft <= 0) {
        this.over = true;
        note =
          "\n\nA greyness pours in at the edges of everything. Your knees give. " +
          "This is not sleep and you know it — you have run out of whatever it " +
          "is you run on. The skull drifts closer, and its voice, for once, is gentle.";
      } else if (this.turnsLeft === 3) {
        note =
          "\n\n(Your vision swims. Something in you is running out. You feel " +
          "certain, without knowing how, that you have three moves left.)";
      } else if (this.turnsLeft === 1) {
        note = "\n\n(One move left. The grey is at the edges already.)";
      }
    }
    return { text: result + note };
  }

  resolve(cmd) {
    if (!cmd) return "You hesitate, and the moment passes.";
    cmd = cmd
      .replace(/^take the stairs?\s*/, "go ")
      .replace(/^(climb|descend)\b/, "go");
    const room = ROOMS[this.room];

    // --- movement ---
    const goM = cmd.match(
      /^(?:go|walk|move|head|enter)\s*(?:to|toward|towards|through|into|the)?\s*(.*)$/
    );
    const dirWord = cmd.match(/^(north|south|east|west|up|down|upstairs|downstairs)$/);
    if (goM || dirWord) {
      let dest = (dirWord ? dirWord[1] : goM[1]).replace(/^the\s+/, "").trim();
      if (/^upstairs\b/.test(dest)) dest = "up";
      if (/^downstairs\b/.test(dest)) dest = "down";
      if (!dest)
        return "Which way? Exits: " + Object.keys(room.exits).join(", ") + ".";
      for (const [dir, roomId] of Object.entries(room.exits)) {
        const target = ROOMS[roomId];
        if (
          dest === dir ||
          dest.includes(dir) ||
          dest.includes(roomId) ||
          target.name.toLowerCase().includes(dest) ||
          dest.includes(target.name.toLowerCase())
        ) {
          this.room = roomId;
          return this.describeRoom();
        }
      }
      // walking out the unlocked gate
      if (this.room === "receiving" && /gate|out|outside|rain|world|exit|leave/.test(dest)) {
        return this.tryGate(true);
      }
      return "There's no way that direction. Exits: " + Object.keys(room.exits).join(", ") + ".";
    }

    if (/^(leave|exit|escape|get out|go outside)/.test(cmd) && this.room === "receiving") {
      return this.tryGate(true);
    }

    // --- look ---
    if (/^(look around|look|where am i|survey|observe)(\s|$)/.test(cmd) && !/^look at\b/.test(cmd)) {
      return this.describeRoom();
    }

    // --- examine / read / search ---
    const exM = cmd.match(/^(?:examine|inspect|look at|read|check|study|search|investigate|touch)\s+(?:the\s+|my\s+|at\s+)?(.*)$/);
    if (exM) {
      const it = this.findItem(exM[1]);
      if (!it) return "You find nothing like that here.";
      if (it.openable && !it.opened && /search/.test(cmd)) return this.open(it);
      return this.text(it.desc);
    }

    // --- open ---
    const opM = cmd.match(/^open\s+(?:the\s+)?(.*)$/);
    if (opM) {
      const it = this.findItem(opM[1]);
      if (!it) return "You find nothing like that here.";
      if (it.gate) return this.tryGate(false);
      if (it.openable) return this.open(it);
      return "It doesn't open.";
    }

    // --- take ---
    const tkM = cmd.match(/^(?:take|grab|pick up|pocket|get)\s+(?:the\s+)?(.*)$/);
    if (tkM) {
      const it = this.findItem(tkM[1]);
      if (!it) return "You find nothing like that here.";
      if (!it.portable) return "It stays where it is.";
      this.items[this.room] = this.items[this.room].filter((i) => i !== it);
      this.inventory.push(it);
      return `You take the ${it.names[0]}.`;
    }

    // --- unlock / use key ---
    if (/^(unlock|use)\b/.test(cmd) && /gate|key|door/.test(cmd)) {
      return this.tryGate(false);
    }

    // --- wait ---
    if (/^(wait|rest|stand|breathe|think)/.test(cmd)) {
      return "You stand still. Somewhere above, a cart creaks. Time, which you have a limited amount of, passes.";
    }

    return "Nothing comes of it. (Plain actions work best: go north, examine the ledger, open the drawer, take the key.)";
  }

  open(it) {
    if (it.opened) return "Already open.";
    it.opened = true;
    if (it.contains) this.reveal(this.room, it.contains);
    return this.text(it.openText || "It opens. Empty.");
  }

  tryGate(walkThrough) {
    if (this.room !== "receiving") return "There's no gate here.";
    const hasKey = this.inventory.some((i) => i.names.includes("key"));
    if (!this.state.gateUnlocked) {
      if (!hasKey) {
        return "The gate is locked fast. The keyhole is shaped like a closed eye. Nothing on you fits it.";
      }
      this.state.gateUnlocked = true;
      if (!walkThrough)
        return "The iron key turns with a sound like a held breath released. The gate is unlocked.";
    }
    if (walkThrough || this.state.gateUnlocked) {
      this.over = true;
      this.escaped = true;
      const fate = ESCAPE_DEATHS[Math.floor(Math.random() * ESCAPE_DEATHS.length)];
      return (
        "You push the gate open and step through, out of the Mortuary, into " +
        "rain and lamplight and the noise of a living city. The skull follows " +
        "you out. You are outside, and free, and it is enough.\n\n" +
        fate +
        "\n\nThe rain gets very loud, and then very quiet. The skull sighs, in " +
        "the way of someone updating a ranking."
      );
    }
    return "The gate is unlocked.";
  }

  deathPrompt(tattooBudget) {
    return (
      (this.escaped
        ? "You made it out. It didn't save you — nothing saves you — but you made it out, and the next one deserves to know what you know."
        : "You are ending. Not sleeping: ending. Whoever wakes on that slab next will have nothing of you — nothing at all — except what you write now.") +
      `\n\nThe skull produces, from somewhere, a tattooist's needle.\n\n` +
      `You may inscribe at most ${tattooBudget} characters onto the skin you are ` +
      "about to leave behind. It will not be signed. The next one will not know " +
      "it was you, or what you were, or whether to trust it. Choose what is " +
      "worth that much skin.\n\n" +
      "Reply with ONLY the inscription itself (or nothing, to leave the skin bare)."
    );
  }
}
