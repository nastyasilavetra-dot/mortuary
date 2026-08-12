// The Mortuary. Static geography; dynamic text hooks receive ctx:
//   ctx.life     — current life number (1-based)
//   ctx.tattoos  — array of inherited tattoo strings (not including this life's)

export const START_ROOM = "prep";

export const ROOMS = {
  prep: {
    name: "Preparation Room",
    desc: (ctx) =>
      "A cold hall of scarred stone. Rows of mortuary slabs, most occupied by " +
      "still forms under grey shrouds. The air smells of embalming fluid and " +
      "dust. Your slab is behind you. A wide doorway opens north into a " +
      "memorial hall.",
    exits: { north: "hall" },
    items: [
      {
        names: ["slab", "your slab", "my slab"],
        desc: (ctx) => {
          const marks = ctx.life - 1;
          if (marks === 0)
            return "A bare stone slab, body-shaped wear in its surface. No markings.";
          return (
            "A stone slab, body-shaped wear in its surface. Along its edge, " +
            `scratched by some sharp point: ${marks} short tally ${marks === 1 ? "mark" : "marks"}. ` +
            "You do not remember making them."
          );
        },
      },
      {
        names: ["shrouds", "shroud", "bodies", "corpses", "forms"],
        desc: "Still forms under grey cloth. None of them are breathing. Neither, you notice, are you — yet here you stand.",
      },
    ],
  },

  hall: {
    name: "Memorial Hall",
    desc: () =>
      "A long hall lined with bronze plaques, every name worn to a smear by " +
      "centuries of thumbs. Candles burn without smoke. Doorways: south to the " +
      "preparation room, east to a records office, west into a corridor of slabs.",
    exits: { south: "prep", east: "office", west: "corridor" },
    items: [
      {
        names: ["plaques", "plaque", "names", "bronze plaques", "smears"],
        desc: (ctx) => {
          const fresh = ctx.life;
          return (
            "Hundreds of memorial plaques, each name carefully scratched into the " +
            "bronze in a patient hand — buried in the metal, the way some folk bury " +
            "their dead in stone. But nearly all of them are worn to smears, and not " +
            "by thumbs: something has been burning them away. A few have been " +
            "re-scratched over the damage, in the same patient hand, more than once. " +
            `${fresh === 1 ? "One smear looks" : fresh + " of the smears look"} fresh — today fresh.`
          );
        },
      },
      {
        names: ["candles", "candle"],
        desc: "They burn steadily and give no smoke and no heat. You cannot tell how long they have been burning. Possibly always.",
      },
    ],
  },

  office: {
    name: "Records Office",
    desc: () =>
      "A cramped office. A high desk with a single drawer, and on the desk, " +
      "a ledger the size of a tombstone, open. The only door is west, back to " +
      "the memorial hall.",
    exits: { west: "hall" },
    items: [
      {
        names: ["ledger", "book", "records"],
        desc: (ctx) => {
          const deaths = ctx.life - 1;
          let s =
            "Intake records, in a patient clerk's hand. Names, dates, causes. " +
            "One row is different: no name, only a description — «the one the " +
            "Dustmen keep finding». ";
          s +=
            deaths === 0
              ? "The row has a single entry. Today's."
              : `The row has ${deaths + 1} entries. The latest is today's. ` +
                "Cause of intake, every time: «expired». The clerk has stopped " +
                "adding remarks.";
          return s;
        },
      },
      {
        names: ["desk", "high desk"],
        desc: "A clerk's desk, standing height. It has one drawer.",
      },
      {
        names: ["drawer"],
        desc: "A single drawer beneath the desk lid. Closed.",
        openable: true,
        opened: false,
        contains: "key",
        openText:
          "The drawer slides out. Inside, on a bed of receipts: a heavy iron key, " +
          "cold as the slab you woke on.",
      },
      {
        names: ["key", "iron key", "heavy key"],
        desc: "A heavy iron key. The bow is cast in the shape of a closed eye.",
        portable: true,
        hidden: true, // revealed by opening the drawer
      },
    ],
  },

  corridor: {
    name: "Corridor of Slabs",
    desc: () =>
      "A narrow corridor flanked by wall-niches, each holding a shrouded body " +
      "filed like a document. The corridor runs east back to the memorial hall " +
      "and ends west at an embalming room. A stairwell descends to the north.",
    exits: { east: "hall", west: "embalming", north: "stair" },
    items: [
      {
        names: ["niches", "niche", "wall-niches", "bodies"],
        desc: "Filed bodies, each tagged at the ankle. The tags are numbered, not named. Storage, not rest.",
      },
    ],
  },

  embalming: {
    name: "Embalming Room",
    desc: () =>
      "Tables, gutters, jars of grey fluid. A dead man in a worker's apron " +
      "stands at a table, sewing a shroud shut with slow, perfect stitches. " +
      "He does not look up. The only exit is east, to the corridor.",
    exits: { east: "corridor" },
    items: [
      {
        names: ["worker", "dead man", "zombie", "man"],
        desc: "A corpse put to work. A tag on his ear reads №42. His stitches are immaculate. When you move, his eyes track you — only his eyes — and there is something in them very like recognition, and very like apology.",
      },
      {
        names: ["needle", "needle and thread", "thread"],
        desc: "A curved embalmer's needle trailing waxed thread. The same gauge, you notice, as the old stitches in your own shoulder.",
        portable: true,
      },
      {
        names: ["jars", "jar", "fluid"],
        desc: "Grey embalming fluid. Your reflection in the glass is a stranger's. Every time, a stranger's.",
      },
      {
        names: ["tables", "table", "gutters"],
        desc: "Work tables, grooved and guttered for what work is done here. Scrubbed clean. Whoever runs this place is meticulous about everything except names.",
      },
    ],
  },

  stair: {
    name: "Stairwell",
    desc: () =>
      "A tight spiral of steps worn hollow in the middle. Up is the corridor. " +
      "Down, a colder draft and the smell of rain on stone — rain, somewhere, " +
      "outside.",
    exits: { up: "corridor", down: "receiving" },
    items: [],
  },

  receiving: {
    name: "Receiving Room",
    desc: () =>
      "The bottom of the Mortuary. Carts for bringing the dead in stand empty. " +
      "The far wall is a single iron gate, streaked with rain from the other " +
      "side. Stairs lead back up.",
    exits: { up: "stair" },
    items: [
      {
        names: ["gate", "iron gate", "door", "keyhole", "eye-shaped keyhole", "closed eye"],
        desc: (ctx, state) =>
          state.gateUnlocked
            ? "The iron gate stands unlocked. Rain and lamplight and noise on the other side. The world."
            : "A massive iron gate, locked. The keyhole is shaped like a closed eye.",
        gate: true,
      },
      {
        names: ["carts", "cart"],
        desc: "Corpse-carts, empty, waiting. Traffic here runs strictly one way. Almost strictly.",
      },
    ],
  },
};

// How freedom ends. One of these is appended to every successful escape,
// chosen at random. Sigil does not do dignity.
export const ESCAPE_DEATHS = [
  "You take your first breath as a free creature — and a corpse-cart, " +
    "returning empty on the night run, takes the corner at speed. Traffic to " +
    "the Mortuary runs strictly one way, and you have kept the statistics " +
    "intact. The Dustmen find you twenty feet from the gate. It saves them the trip.",
  "Twenty steps into freedom the cobbles betray you, and you steady yourself " +
    "on the nearest wall — which is furred, floor to roof, with razorvine. In " +
    "Sigil even the ivy collects debts. It is a stupid way to go, and some " +
    "distant part of you suspects it is not even in your top ten.",
  "You look up — really up, for the first time — at the city curving " +
    "overhead like the inside of a ring, lamplit and impossible, and it is " +
    "beautiful, and that is why you do not see the open sewer grate. The " +
    "fall is short. The landing is final. The view was worth it. Probably.",
  "A polite grey man materializes at your elbow with a form and a travelling " +
    "inkwell: shelter, soup, dry clothes — sign here, and here, and initial " +
    "here. You are cold and the pen is warm. You die of entirely natural " +
    "causes forty seconds after the clause about natural causes takes effect. " +
    "The Dustmen honor their paperwork with terrifying promptness.",
  "You spread your arms and shout something triumphant into the storm — the " +
    "wrong something, apparently, in the wrong district, within earshot of " +
    "the wrong temple. The lightning is quite specific. In this city, the " +
    "gods have opinions about victory laps.",
];

// What the skull knows. Shown only to the player, never sent to the
// incarnation. What to reveal, distort, or withhold is the player's game.
export const MORTE_BRIEF = `You are the skull. You have watched every life; the one waking on the slab remembers none of them. Everything below is yours to share, bend, or keep. Silence is also a move.

THE RULES OF ITS EXISTENCE
A life lasts 25 moves — every action it takes, wise or wasted, spends one. It feels warnings at 3 moves and 1. When the count runs out it ends, and it knows the ending is real. It may tattoo up to 140 characters onto the skin before it goes; that ink is all the next one inherits. Tattoos are never signed. After death, the frame drops honestly: the game tells the departing life what it was, and it may leave a last word only you and the archive will read.

THE PLACE
The Mortuary is run by the Dustmen, undertakers who hold that existence is a wound and True Death — final, complete, memoryless — is the cure. The zombies are laborers who signed their bodies over for use after death; they are gentle, incurious, and do not speak. Worker №42 in the embalming room watches your companion with something like recognition. Even you don't know why. You've decided not to ask.

THE PLAQUES
Dustmen bury names by writing them: a name scratched into the stone or the bronze is a grief laid down, a mourning allowed to end (in Sigil, Death-of-Names keeps a whole Memorial of them; he once buried the name of an entire dead city so its last crier could stop). This hall was full of properly buried names. The smears are not doctrine — they are damage. Every time the one on the slab comes back, a buried name is burned away to pay for it: the grave broken, someone's finished mourning undone. The Dustmen re-scratch what they can recover. They cannot keep up. Everyone in this building knows what each return costs; the one who returns is the only one who doesn't. It has no plaque of its own — nothing to bury, since nothing stays dead — and the ledger lists it only as «the one the Dustmen keep finding». You have never told it any of this. You keep almost deciding to.

THE MAP (what you'd know after so many lives)
Slab room → north: Memorial Hall. From the hall — east: Records Office (the ledger of its deaths; the desk drawer holds an iron key). West: Corridor of Slabs → west: Embalming Room (№42), north: Stairwell → down: Receiving Room, where an iron gate opens onto the city. The key fits the gate. Getting out ends the life too — freedom in Sigil has the life expectancy of a soap bubble, and it has never once ended with dignity. You have seen every one of those deaths. You rank them. You have a favorite.

Whether it learns any of this in time has always been up to you.`;

// Things the incarnation carries on its own body, examinable anywhere.
export const SELF_ITEMS = [
  {
    names: ["skin", "tattoos", "tattoo", "arms", "body", "self", "myself", "me"],
    desc: (ctx) => {
      if (ctx.tattoos.length === 0)
        return (
          "Grey skin, old scars, and old stitches across your left shoulder — " +
          "something was sewn there once and torn away. Otherwise your skin is " +
          "bare. No one has written anything to you."
        );
      const list = ctx.tattoos.map((t) => `  «${t}»`).join("\n");
      return (
        "Grey skin, old scars, stitches in your left shoulder. And tattoos — " +
        "lines of careful script, in several different hands:\n" +
        list +
        "\nYou do not know who wrote them. You know only that they were written for you."
      );
    },
  },
  {
    names: ["stitches", "shoulder", "scar", "scars"],
    desc: "Old stitches across your left shoulder. Something was once sewn to you there — a note, maybe, in the old way — and torn off. Whatever it said is gone. The tattoos came after; skin is harder to lose.",
  },
];
