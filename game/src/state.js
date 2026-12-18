// Emberfall Duels — game state and turn rules.
// Pure logic: no DOM here. render.js draws whatever this state says,
// opponent.js decides what the rival does with it.

import { buildDeck, makeCard, shuffle, seededRng, SUITS } from "./cards.js";

export const MAX_HP = 32;
export const HAND_SIZE = 5;

function makeFighter(name, title) {
  return {
    name, title,
    hp: MAX_HP, maxHp: MAX_HP,
    shield: 0, poison: 0, thorns: 0,
    energy: 3, maxEnergy: 3,
    hand: [], deck: [], discard: [],
  };
}

export function createGame(seed = 1) {
  const rng = seededRng(seed);
  const game = {
    seed, rng,
    phase: "title",           // title | player | rival | won | lost
    round: 1,
    player: makeFighter("You", "Emberfall duellist"),
    rival: makeFighter("Vex", "the Ash Herald"),
    intent: null,             // what the rival telegraphs for its next turn
    playedThisTurn: [],       // suits the player has played, for combos
    resonated: new Set(),     // suits whose Resonance already fired
    harmonyUsed: false,
    centerCards: [],          // cards shown face-up in the middle of the table
    log: [],
    muted: false,
    busy: false,              // true while an animation sequence runs
  };
  game.player.deck = buildDeck(rng);
  game.rival.deck = buildDeck(rng);
  return game;
}

export function logLine(game, text) {
  game.log.unshift(text);
  game.log = game.log.slice(0, 6);
}

export function drawCards(game, who, count) {
  for (let i = 0; i < count; i++) {
    if (who.deck.length === 0) {
      if (who.discard.length === 0) return;
      who.deck = shuffle(who.discard.splice(0), game.rng);
      logLine(game, `${who.name} shuffles the discard back in.`);
    }
    if (who.hand.length < 8) who.hand.push(who.deck.pop());
  }
}

export function drawUpToHand(game, who) {
  drawCards(game, who, Math.max(0, HAND_SIZE - who.hand.length));
}

// Damage goes through shield first. Returns what actually landed.
export function dealDamage(game, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const landed = amount - blocked;
  target.hp = Math.max(0, target.hp - landed);
  if (blocked > 0) logLine(game, `${target.name}'s shield absorbs ${blocked}.`);
  if (landed > 0) logLine(game, `${sourceName} hits ${target.name} for ${landed}.`);
  return landed;
}

export function heal(who, amount) {
  who.hp = Math.min(who.maxHp, who.hp + amount);
}

export function checkEnd(game) {
  if (game.rival.hp <= 0 && game.phase !== "won") {
    game.phase = "won";
    logLine(game, "Vex crumbles into ash. The duel is yours!");
    return true;
  }
  if (game.player.hp <= 0 && game.phase !== "lost") {
    game.phase = "lost";
    logLine(game, "Your ember gutters out…");
    return true;
  }
  return false;
}

// Apply one card's effect for `who` against `foe`. Returns a short verb
// phrase for the floating banner ("−8 HP", "+10 shield", …).
export function applyCard(game, who, foe, card) {
  switch (card.kind) {
    case "strike":
    case "finisher": {
      const landed = dealDamage(game, foe, card.value, card.name);
      if (foe.thorns > 0 && landed > 0) {
        dealDamage(game, who, foe.thorns, "Thorns");
      }
      if (card.bonus === "draw") drawCards(game, who, 1);
      return `−${card.value} HP`;
    }
    case "guard": {
      who.shield += card.value;
      if (card.bonus === "heal2") heal(who, 2);
      logLine(game, `${who.name} gains ${card.value} shield.`);
      return `+${card.value} shield`;
    }
    case "heal":
      heal(who, card.value);
      logLine(game, `${who.name} heals ${card.value} HP.`);
      return `+${card.value} HP`;
    case "draw":
      drawCards(game, who, card.value);
      if (card.bonus === "energy") who.energy += 1;
      logLine(game, `${who.name} draws ${card.value}.`);
      return `draw ${card.value}`;
    case "energy":
      who.energy += card.value;
      logLine(game, `${who.name} gains ${card.value} energy.`);
      return `+${card.value} energy`;
    case "poison":
      foe.poison += card.value;
      logLine(game, `${foe.name} is poisoned (${foe.poison}).`);
      return `poison ${card.value}`;
    case "thorns":
      who.thorns += card.value;
      logLine(game, `${who.name} grows thorns ${who.thorns}.`);
      return `thorns ${card.value}`;
    default:
      return "";
  }
}

// Combo check after the player plays a card. Two of one suit in a turn
// fires that suit's Resonance; three different suits fires Harmony.
export function checkCombos(game, card) {
  const events = [];
  game.playedThisTurn.push(card.suit);
  const sameSuit = game.playedThisTurn.filter((s) => s === card.suit).length;
  if (sameSuit >= 2 && !game.resonated.has(card.suit)) {
    game.resonated.add(card.suit);
    const p = game.player, r = game.rival;
    if (card.suit === "ember") dealDamage(game, r, 3, "Ember Resonance");
    if (card.suit === "tide") p.shield += 4;
    if (card.suit === "thorn") { heal(p, 3); r.poison += 1; }
    if (card.suit === "star") { drawCards(game, p, 1); p.energy += 1; }
    logLine(game, `${SUITS[card.suit].name} Resonance! ${SUITS[card.suit].resonance.split(": ")[1]}.`);
    events.push(`${SUITS[card.suit].glyph} ${SUITS[card.suit].name} Resonance!`);
  }
  const distinct = new Set(game.playedThisTurn);
  if (!game.harmonyUsed && game.playedThisTurn.length >= 3 && distinct.size === game.playedThisTurn.length) {
    game.harmonyUsed = true;
    drawCards(game, game.player, 1);
    logLine(game, "Harmony! Three suits in accord — draw 1.");
    events.push("♪ Harmony — draw 1");
  }
  return events;
}

// Start of the player's turn: poison ticks, energy refills and grows
// (+1 every 3 rounds, max 5), hand refills to five.
export function beginPlayerTurn(game) {
  const p = game.player, r = game.rival;
  if (r.poison > 0) {
    dealDamage(game, r, r.poison, "Poison");
    r.poison = Math.max(0, r.poison - 1);
    if (checkEnd(game)) return;
  }
  p.maxEnergy = Math.min(5, 3 + Math.floor((game.round - 1) / 3));
  p.energy = p.maxEnergy;
  p.shield = Math.floor(p.shield / 2);
  game.playedThisTurn = [];
  game.resonated = new Set();
  game.harmonyUsed = false;
  game.centerCards = game.centerCards.slice(-2);
  drawUpToHand(game, p);
  game.phase = "player";
  logLine(game, `Round ${game.round} — your move.`);
}

export function startDuel(game) {
  const fresh = createGame(game.seed);
  Object.assign(game, fresh, { muted: game.muted });
  drawUpToHand(game, game.player);
  drawUpToHand(game, game.rival);
  game.round = 1;
  beginPlayerTurn(game);
  logLine(game, "Vex, the Ash Herald, accepts your challenge.");
}

// ---- Screenshot presets: real states, set up deterministically. ----
// ?shot=table drops you into round 4 mid-duel; victory/defeat show the
// end screens over that same table.
export function setupShot(game, shot) {
  startDuel(game);
  const p = game.player, r = game.rival;
  game.round = 4;
  p.hp = 23; p.shield = 6; p.energy = 2; p.maxEnergy = 4; p.thorns = 3;
  r.hp = 19; r.shield = 4; r.poison = 2;
  p.hand = ["cinder-arc", "foam-aegis", "thorn-prick", "fate-weave", "pyre-heart"].map(makeCard);
  r.hand = ["ember-jab", "ashen-wall", "star-bolt", "still-water", "vine-snap"].map(makeCard);
  p.deck = p.deck.slice(0, 11); p.discard = p.discard.concat([makeCard("kindle"), makeCard("tide-lash"), makeCard("root-guard")]);
  r.deck = r.deck.slice(0, 12); r.discard = [makeCard("lucky-spark"), makeCard("briar-coat")];
  game.centerCards = [makeCard("ember-jab"), makeCard("tide-lash")];
  game.playedThisTurn = ["ember", "ember", "tide"];
  game.resonated = new Set(["ember"]);
  game.intent = { kind: "attack", amount: 9, label: "Vex will strike for 9" };
  game.log = [
    "Ember Resonance! +3 damage.",
    "Tide Lash hits Vex for 3.",
    "Ember Jab hits Vex for 4.",
    "Round 4 — your move.",
  ];
  game.phase = "player";
  if (shot === "victory") { r.hp = 0; p.hp = 17; game.phase = "won"; }
  if (shot === "defeat") { p.hp = 0; r.hp = 8; game.phase = "lost"; }
}
