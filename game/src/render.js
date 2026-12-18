// Emberfall Duels — DOM rendering. One render() redraws the whole table
// from state; CSS handles hover lift, deal-in stagger and bar transitions.

import { SUITS, cardById } from "./cards.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// A single face-up card: cost gem, big value, suit shape, effect text.
export function cardHtml(card, { small = false, playable = false, index = -1, fan = 0 } = {}) {
  const suit = SUITS[card.suit];
  const kindWord = { strike: "STRIKE", finisher: "FINISHER", guard: "GUARD", heal: "HEAL",
                     draw: "DRAW", energy: "ENERGY", poison: "POISON", thorns: "THORNS" }[card.kind];
  return `
  <article class="card suit-${card.suit} ${small ? "card-small" : ""} ${playable ? "playable" : ""}"
           ${index >= 0 ? `data-play="${index}" role="button" tabindex="0"
           aria-label="Play ${esc(card.name)}, cost ${card.cost}. ${esc(card.text)}"` : ""}
           style="--suit:${suit.color};--deep:${suit.deep};--soft:${suit.soft};--fan:${fan}deg">
    <div class="card-top">
      <span class="cost-gem" title="Energy cost">${card.cost}</span>
      <span class="card-name">${esc(card.name)}</span>
      <span class="suit-glyph">${suit.glyph}</span>
    </div>
    <div class="card-art"><span class="art-glyph">${suit.glyph}</span>
      <span class="card-value">${card.value}</span></div>
    <div class="card-kind">${suit.glyph} ${suit.name} · ${kindWord}</div>
    <p class="card-text">${esc(card.text)}</p>
    ${index >= 0 ? `<span class="hotkey">${index + 1}</span>` : ""}
  </article>`;
}

function hpBar(who) {
  const pct = Math.max(0, Math.round((who.hp / who.maxHp) * 100));
  const tone = pct > 50 ? "hp-good" : pct > 25 ? "hp-hurt" : "hp-critical";
  return `<div class="hp-track"><div class="hp-fill ${tone}" style="width:${pct}%"></div>
          <span class="hp-label">♥ ${who.hp} / ${who.maxHp}</span></div>`;
}

function statusBadges(who) {
  const bits = [];
  if (who.shield > 0) bits.push(`<span class="badge badge-shield">⛨ Shield ${who.shield}</span>`);
  if (who.poison > 0) bits.push(`<span class="badge badge-poison">☠ Poison ${who.poison}</span>`);
  if (who.thorns > 0) bits.push(`<span class="badge badge-thorns">◆ Thorns ${who.thorns}</span>`);
  return bits.length ? `<div class="badges">${bits.join("")}</div>` : "";
}

function fighterPanel(who, side) {
  const initial = side === "rival" ? "V" : "✦";
  return `
  <section class="fighter fighter-${side}">
    <div class="portrait portrait-${side}"><span>${initial}</span></div>
    <div class="fighter-info">
      <h2>${esc(who.name)} <small>${esc(who.title)}</small></h2>
      ${hpBar(who)}
      ${statusBadges(who)}
    </div>
  </section>`;
}

function intentHtml(game) {
  const intent = game.intent;
  if (!intent) return `<aside class="intent"><h3>Vex intends…</h3><p>—</p></aside>`;
  const icon = { attack: "⚔", guard: "⛨", heal: "✚", poison: "☠", charge: "▲" }[intent.kind] ?? "⚔";
  const hint = {
    attack: "Shield up, or race the damage.",
    guard: "A free turn to set up combos.",
    heal: "Hit hard before Vex recovers.",
    poison: "End it fast — poison ticks every turn.",
    charge: "Guard up now, or finish Vex first!",
  }[intent.kind];
  return `<aside class="intent intent-${intent.kind}">
    <h3>${icon} Vex intends…</h3>
    <p class="intent-label">${esc(intent.label)}</p>
    <p class="intent-hint">${hint}</p>
  </aside>`;
}

function comboHtml(game) {
  const played = game.playedThisTurn;
  const chips = Object.values(SUITS).map((suit) => {
    const count = played.filter((s) => s === suit.id).length;
    const lit = game.resonated.has(suit.id);
    return `<div class="combo-chip ${lit ? "combo-lit" : ""}" style="--suit:${suit.color}">
      <span class="combo-glyph">${suit.glyph}</span>
      <span class="combo-name">${suit.name}</span>
      <span class="combo-pips">${"●".repeat(Math.min(count, 2))}${"○".repeat(Math.max(0, 2 - count))}</span>
    </div>`;
  }).join("");
  const harmony = game.harmonyUsed ? "♪ Harmony used" : "♪ Harmony: 3 different suits = draw 1";
  return `<aside class="combo-panel">
    <h3>Combos this turn</h3>${chips}
    <p class="harmony ${game.harmonyUsed ? "harmony-used" : ""}">${harmony}</p>
    <p class="combo-note">2 of a suit = Resonance bonus</p>
    <p class="combo-note">★ Vex deck ${game.rival.deck.length} · discard ${game.rival.discard.length}</p>
  </aside>`;
}

function pileHtml(label, count, suitGlyph) {
  return `<div class="pile"><div class="pile-card">${suitGlyph}</div>
          <span>${label} · ${count}</span></div>`;
}

function energyHtml(game) {
  const p = game.player;
  const gems = Array.from({ length: Math.max(p.maxEnergy, p.energy) }, (_, i) =>
    `<span class="energy-gem ${i < p.energy ? "gem-full" : "gem-empty"}">◆</span>`).join("");
  return `<div class="energy"><span class="energy-label">Energy ${p.energy}/${p.maxEnergy}</span>
          <div class="energy-gems">${gems}</div></div>`;
}

function tableHtml(game) {
  const p = game.player, r = game.rival;
  const yourTurn = game.phase === "player" && !game.busy;
  const rivalHand = r.hand.map((card, i) =>
    cardHtml(card, { small: true, fan: (i - (r.hand.length - 1) / 2) * 3 })).join("");
  const playerHand = p.hand.map((card, i) =>
    cardHtml(card, {
      playable: yourTurn && card.cost <= p.energy,
      index: i,
      fan: (i - (p.hand.length - 1) / 2) * 2.2,
    })).join("");
  const center = game.centerCards.slice(-3).map((card, i) =>
    `<div class="center-card" style="--tilt:${(i - 1) * 7}deg">${cardHtml(card, { small: true })}</div>`).join("");
  const log = game.log.map((line) => `<li>${esc(line)}</li>`).join("");

  return `
  <div class="table-felt"></div>
  ${fighterPanel(r, "rival")}
  <div class="rival-hand" aria-label="Vex's hand">${rivalHand}</div>
  ${intentHtml(game)}

  <aside class="log-panel"><h3>Round ${game.round} · Duel log</h3><ul>${log}</ul></aside>
  <div class="center-zone">
    <div class="vs-emblem">✦</div>
    <div class="center-cards">${center || `<p class="center-empty">Played cards land here</p>`}</div>
    <p class="turn-label">${game.phase === "rival" ? "Vex is moving…" :
      game.phase === "player" ? "Your turn — play cards, then End Turn" : ""}</p>
  </div>
  ${comboHtml(game)}

  <div class="piles piles-left">${pileHtml("Your deck", p.deck.length, "▲")}${pileHtml("Discard", p.discard.length, "●")}</div>

  ${fighterPanel(p, "player")}
  <div class="player-hand" aria-label="Your hand">${playerHand}</div>
  <div class="controls">
    ${energyHtml(game)}
    <button class="end-turn" data-action="end-turn" ${yourTurn ? "" : "disabled"}>
      End Turn <small>E</small></button>
    <div class="control-row">
      <button class="mini-btn" data-action="restart">↻ Restart (R)</button>
      <button class="mini-btn" data-action="mute">${game.muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
    </div>
  </div>`;
}

function titleHtml() {
  const samples = ["pyre-heart", "foam-aegis", "thorn-prick", "comet-fall", "fate-weave"]
    .map((id, i) => `<div class="title-card" style="--fan:${(i - 2) * 9}deg;--lift:${Math.abs(i - 2) * 14}px">
      ${cardHtml(cardById(id))}</div>`).join("");
  return `<div class="overlay overlay-title">
    <p class="title-kicker">A one-on-one card duel</p>
    <h1 class="game-title">EMBERFALL<br><span>DUELS</span></h1>
    <p class="title-sub">Outplay Vex, the Ash Herald — read the telegraphed intent,
      chain suit combos, and burn 32 HP to ash before yours gutters out.</p>
    <div class="title-fan">${samples}</div>
    <div class="how-to">
      <div><strong>▲ ● ◆ ★ Four suits</strong><span>Ember · Tide · Thorn · Star — colour and shape</span></div>
      <div><strong>2 of a suit = Resonance</strong><span>3 different suits = Harmony, draw 1</span></div>
      <div><strong>Keys 1–5 play · E ends turn</strong><span>Or click a glowing card. R restarts.</span></div>
    </div>
    <button class="start-btn" data-action="start">⚔ Start Duel</button>
  </div>`;
}

function endHtml(game) {
  const won = game.phase === "won";
  return `<div class="overlay overlay-end ${won ? "overlay-won" : "overlay-lost"}">
    <p class="title-kicker">${won ? "The ash settles" : "The ember fades"}</p>
    <h1 class="end-title">${won ? "★ VICTORY ★" : "☠ DEFEAT"}</h1>
    <p class="title-sub">${won
      ? "Vex crumbles into ash. Emberfall is yours, duellist."
      : "Vex, the Ash Herald, stands over the cooling coals."}</p>
    <div class="end-stats">
      <div><strong>${game.round}</strong><span>rounds</span></div>
      <div><strong>♥ ${Math.max(0, game.player.hp)}</strong><span>your HP left</span></div>
      <div><strong>♥ ${Math.max(0, game.rival.hp)}</strong><span>Vex HP left</span></div>
    </div>
    <button class="start-btn" data-action="restart">↻ Play Again</button>
    <p class="end-hint">Press R or Enter for a rematch</p>
  </div>`;
}

// Full redraw. The embers layer and banner survive across renders.
export function render(stage, game) {
  const keep = [...stage.querySelectorAll(".embers, .banner")];
  stage.innerHTML = tableHtml(game)
    + (game.phase === "title" ? titleHtml() : "")
    + (game.phase === "won" || game.phase === "lost" ? endHtml(game) : "");
  for (const el of keep) stage.appendChild(el);
  stage.dataset.phase = game.phase;
}
