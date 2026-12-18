// Emberfall Duels — the four suits and every card in the deck.
// Suits are told apart by colour AND shape, never by text alone:
// Ember is a red triangle, Tide a blue circle, Thorn a green diamond,
// Star a violet-gold star.

export const SUITS = {
  ember: { id: "ember", name: "Ember", glyph: "▲", color: "#ff5a36", deep: "#7a1608", soft: "#ffb199",
           resonance: "Resonance: +3 damage" },
  tide:  { id: "tide",  name: "Tide",  glyph: "●", color: "#2ea8ff", deep: "#073a66", soft: "#a8dcff",
           resonance: "Resonance: +4 shield" },
  thorn: { id: "thorn", name: "Thorn", glyph: "◆", color: "#3ed97e", deep: "#0b4d26", soft: "#a9f2c4",
           resonance: "Resonance: heal 3, poison 1" },
  star:  { id: "star",  name: "Star",  glyph: "★", color: "#c792ff", deep: "#3d1666", soft: "#e6ccff",
           resonance: "Resonance: draw 1, +1 energy" },
};

// kind: strike (damage), guard (shield), heal, draw, energy,
//       poison (damage over time), thorns (reflect), finisher (big damage)
export const CARD_LIBRARY = [
  { id: "ember-jab",     name: "Ember Jab",     suit: "ember", cost: 1, value: 4,  kind: "strike",   text: "Deal 4 damage." },
  { id: "cinder-arc",    name: "Cinder Arc",    suit: "ember", cost: 2, value: 7,  kind: "strike",   text: "Deal 7 damage." },
  { id: "ashen-wall",    name: "Ashen Wall",    suit: "ember", cost: 1, value: 6,  kind: "guard",    text: "Gain 6 shield." },
  { id: "kindle",        name: "Kindle",        suit: "ember", cost: 0, value: 1,  kind: "energy",   text: "Gain 1 energy." },
  { id: "pyre-heart",    name: "Pyre Heart",    suit: "ember", cost: 3, value: 11, kind: "finisher", text: "Deal 11 damage." },
  { id: "tide-lash",     name: "Tide Lash",     suit: "tide",  cost: 1, value: 3,  kind: "strike",   text: "Deal 3. Draw 1.", bonus: "draw" },
  { id: "deep-current",  name: "Deep Current",  suit: "tide",  cost: 1, value: 2,  kind: "draw",     text: "Draw 2 cards." },
  { id: "foam-aegis",    name: "Foam Aegis",    suit: "tide",  cost: 2, value: 10, kind: "guard",    text: "Gain 10 shield." },
  { id: "still-water",   name: "Still Water",   suit: "tide",  cost: 1, value: 6,  kind: "heal",     text: "Heal 6 HP." },
  { id: "undertow",      name: "Undertow",      suit: "tide",  cost: 2, value: 6,  kind: "strike",   text: "Deal 6 damage." },
  { id: "thorn-prick",   name: "Thorn Prick",   suit: "thorn", cost: 1, value: 3,  kind: "poison",   text: "Poison 3 each turn." },
  { id: "briar-coat",    name: "Briar Coat",    suit: "thorn", cost: 1, value: 3,  kind: "thorns",   text: "Thorns 3: attackers take 3 back." },
  { id: "verdant-mend",  name: "Verdant Mend",  suit: "thorn", cost: 2, value: 9,  kind: "heal",     text: "Heal 9 HP." },
  { id: "vine-snap",     name: "Vine Snap",     suit: "thorn", cost: 1, value: 4,  kind: "strike",   text: "Deal 4 damage." },
  { id: "root-guard",    name: "Root Guard",    suit: "thorn", cost: 1, value: 7,  kind: "guard",    text: "Gain 7 shield." },
  { id: "star-bolt",     name: "Star Bolt",     suit: "star",  cost: 2, value: 7,  kind: "strike",   text: "Deal 7 damage." },
  { id: "fate-weave",    name: "Fate Weave",    suit: "star",  cost: 1, value: 1,  kind: "draw",     text: "Draw 1. Gain 1 energy.", bonus: "energy" },
  { id: "nova-veil",     name: "Nova Veil",     suit: "star",  cost: 2, value: 8,  kind: "guard",    text: "Gain 8 shield. Heal 2.", bonus: "heal2" },
  { id: "comet-fall",    name: "Comet Fall",    suit: "star",  cost: 3, value: 10, kind: "finisher", text: "Deal 10 damage." },
  { id: "lucky-spark",   name: "Lucky Spark",   suit: "star",  cost: 0, value: 2,  kind: "strike",   text: "Deal 2 damage." },
];

const byId = new Map(CARD_LIBRARY.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// The 24-card duelling deck: cheap tricks early, two finishers to close.
const DECK_RECIPE = [
  "ember-jab", "ember-jab", "cinder-arc", "ashen-wall", "kindle", "pyre-heart",
  "tide-lash", "tide-lash", "deep-current", "foam-aegis", "still-water", "undertow",
  "thorn-prick", "thorn-prick", "briar-coat", "verdant-mend", "vine-snap", "root-guard",
  "star-bolt", "fate-weave", "fate-weave", "nova-veil", "comet-fall", "lucky-spark",
];

let instanceSeq = 0;
export function makeCard(id) {
  return { ...cardById(id), uid: ++instanceSeq };
}

export function buildDeck(rng) {
  const deck = DECK_RECIPE.map(makeCard);
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic RNG so ?seed= replays the same duel.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
