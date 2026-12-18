// Emberfall Duels — Vex, the Ash Herald: the rival's brain.
// Vex always telegraphs its next move (the intent banner), so every
// rival turn is a puzzle you can read and counter: shield the big hit,
// race the heal, or finish Vex before the charge lands.

import { applyCard, checkEnd, dealDamage, drawUpToHand, heal, logLine } from "./state.js";

// Pick next turn's intent from Vex's hand and the state of the duel.
export function chooseIntent(game) {
  const r = game.rival, p = game.player;
  if (game.chargedHit) {
    return { kind: "charge", amount: game.chargedHit,
             label: `Charged hit lands: ${game.chargedHit} damage!` };
  }
  // No finishers before round 4: the opening turns teach, not execute.
  const strikes = r.hand.filter((c) =>
    c.kind === "strike" || (c.kind === "finisher" && game.round >= 4));
  const guards = r.hand.filter((c) => c.kind === "guard");
  const heals = r.hand.filter((c) => c.kind === "heal");
  const roll = game.rng();

  if (r.hp <= 10 && heals.length && roll < 0.75) {
    const card = heals[0];
    return { kind: "heal", amount: card.value, card, label: `Vex will heal ${card.value}` };
  }
  if (game.round >= 3 && roll < 0.22 && !game.chargedLast) {
    game.chargedLast = true;
    return { kind: "charge", amount: 0, label: "Vex is charging a huge hit…" };
  }
  game.chargedLast = false;
  if (p.poison === 0 && r.hand.some((c) => c.kind === "poison") && roll < 0.4) {
    const card = r.hand.find((c) => c.kind === "poison");
    return { kind: "poison", amount: card.value, card, label: `Vex will poison you (${card.value})` };
  }
  if (strikes.length && (roll < 0.8 || !guards.length)) {
    // Play up to two strikes within a budget that grows with the duel,
    // capped so a telegraphed hit is always survivable behind a guard.
    let budget = Math.min(4, 2 + Math.floor(game.round / 3));
    const cards = [];
    for (const c of [...strikes].sort((a, b) => b.value - a.value)) {
      const total = cards.reduce((sum, x) => sum + x.value, 0);
      if (c.cost <= budget && cards.length < 2 && total + c.value <= 13) {
        cards.push(c); budget -= c.cost;
      }
    }
    const amount = cards.reduce((sum, c) => sum + c.value, 0);
    return { kind: "attack", amount, cards, label: `Vex will strike for ${amount}` };
  }
  if (guards.length) {
    const card = guards.sort((a, b) => b.value - a.value)[0];
    return { kind: "guard", amount: card.value, card, label: `Vex will guard (+${card.value} shield)` };
  }
  return { kind: "attack", amount: 4, cards: [], label: "Vex will strike for 4" };
}

export function refreshIntent(game) {
  drawUpToHand(game, game.rival);
  game.intent = chooseIntent(game);
}

// Run Vex's telegraphed turn. `showCard(card)` animates each played card
// to the centre; `wait(ms)` paces the sequence. Resolves when done.
export async function runRivalTurn(game, { showCard, wait, banner }) {
  const r = game.rival, p = game.player;
  game.phase = "rival";

  if (p.poison > 0) {
    banner(`☠ Poison ticks for ${p.poison}`);
    dealDamage(game, p, p.poison, "Poison");
    p.poison = Math.max(0, p.poison - 1);
    await wait(650);
    if (checkEnd(game)) return;
  }

  const intent = game.intent ?? chooseIntent(game);
  const playFromHand = async (card) => {
    const i = r.hand.indexOf(card);
    if (i >= 0) r.hand.splice(i, 1);
    await showCard(card);
    const verb = applyCard(game, r, p, card);
    banner(`${card.name}: ${verb}`);
    r.discard.push(card);
    await wait(700);
  };

  if (game.chargedHit) {
    const amount = game.chargedHit;
    game.chargedHit = 0;
    banner(`▲ Ashen Cataclysm — ${amount} damage!`);
    logLine(game, `Vex unleashes the charged hit for ${amount}.`);
    dealDamage(game, p, amount, "Ashen Cataclysm");
    await wait(900);
    if (checkEnd(game)) return;
  } else switch (intent.kind) {
    case "attack":
      if (intent.cards?.length) {
        for (const card of intent.cards) {
          await playFromHand(card);
          if (checkEnd(game)) return;
        }
      } else {
        banner(`Vex strikes for ${intent.amount}`);
        dealDamage(game, p, intent.amount, "Vex");
        await wait(700);
      }
      break;
    case "guard":
    case "heal":
    case "poison":
      if (intent.card) await playFromHand(intent.card);
      break;
    case "charge":
      game.chargedHit = 14;
      banner("Vex gathers ash… next turn: 14 damage!");
      logLine(game, "Vex is charging. Shield up or finish it!");
      await wait(800);
      break;
  }
  if (checkEnd(game)) return;

  // A little sustain so the duel has an arc, then telegraph what's next.
  if (r.hp > 0 && r.hp < r.maxHp && game.rng() < 0.3) heal(r, 1);
  game.round += 1;
  refreshIntent(game);
}
