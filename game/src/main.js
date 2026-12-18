// Emberfall Duels — boot and turn orchestration.
// Wires state (state.js), the rival (opponent.js), rendering (render.js),
// effects (effects.js) and input (input.js) into one playable duel.
// URL options: ?seed=123 replays a duel, ?shot=title|table|victory|defeat
// opens a preset state (used for the game's own screenshots).

import { createGame, startDuel, setupShot, applyCard, checkCombos,
         checkEnd, beginPlayerTurn, logLine } from "./state.js";
import { refreshIntent, runRivalTurn } from "./opponent.js";
import { render } from "./render.js";
import { bindInput } from "./input.js";
import { wait, sfx, floatText, showBanner, shakeStage, spawnEmbers } from "./effects.js";

const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
const game = createGame(seed);

// Keep the 1280×720 stage fitted to any window, centred.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();
spawnEmbers(stage);

const draw = () => render(stage, game);
const banner = (text) => showBanner(stage, text);

// Where floating numbers appear: over each fighter panel.
const FLOAT_AT = { player: [150, 540], rival: [150, 96] };

async function playCard(index) {
  if (game.phase !== "player" || game.busy) return;
  const card = game.player.hand[index];
  if (!card) return;
  if (card.cost > game.player.energy) {
    sfx.denied(game.muted);
    banner(`Need ${card.cost} energy for ${card.name}`);
    return;
  }
  game.busy = true;
  game.player.hand.splice(index, 1);
  game.player.energy -= card.cost;
  game.centerCards.push(card);
  sfx.play(game.muted);
  draw();
  await wait(320);

  const rivalHpBefore = game.rival.hp;
  const verb = applyCard(game, game.player, game.rival, card);
  banner(`${card.name}: ${verb}`);
  if (game.rival.hp < rivalHpBefore) {
    floatText(stage, ...FLOAT_AT.rival, `−${rivalHpBefore - game.rival.hp}`, "float-damage");
    shakeStage(stage);
    sfx.hit(game.muted);
  } else if (card.kind === "heal") {
    floatText(stage, ...FLOAT_AT.player, verb, "float-heal");
    sfx.heal(game.muted);
  } else if (card.kind === "guard") {
    floatText(stage, ...FLOAT_AT.player, verb, "float-shield");
    sfx.shield(game.muted);
  } else if (card.kind === "draw") {
    sfx.draw(game.muted);
  }
  game.player.discard.push(card);
  draw();
  await wait(420);

  for (const event of checkCombos(game, card)) {
    banner(event);
    sfx.combo(game.muted);
    draw();
    await wait(650);
  }
  game.busy = false;
  if (checkEnd(game)) { finish(); return; }
  draw();
}

async function endTurn() {
  if (game.phase !== "player" || game.busy) return;
  game.busy = true;
  sfx.endTurn(game.muted);
  banner("Vex moves…");
  draw();
  await wait(500);

  const playerHpBefore = game.player.hp;
  await runRivalTurn(game, {
    banner,
    wait: async (ms) => { draw(); await wait(ms); },
    showCard: async (card) => {
      game.centerCards.push(card);
      sfx.play(game.muted);
      draw();
      await wait(450);
    },
  });
  if (game.player.hp < playerHpBefore) {
    floatText(stage, ...FLOAT_AT.player, `−${playerHpBefore - game.player.hp}`, "float-damage");
    shakeStage(stage);
    sfx.hit(game.muted);
  }
  game.busy = false;
  if (checkEnd(game)) { finish(); return; }
  beginPlayerTurn(game);
  draw();
}

function finish() {
  draw();
  if (game.phase === "won") sfx.win(game.muted);
  if (game.phase === "lost") sfx.lose(game.muted);
}

function restart() {
  game.seed = Math.floor(Math.random() * 1e9);
  startDuel(game);
  refreshIntent(game);
  logLine(game, "A new duel begins. Vex shuffles ash-black cards.");
  banner("Round 1 — your move");
  draw();
}

function button(action) {
  if (action === "start") {
    if (game.phase === "title") {
      startDuel(game);
      refreshIntent(game);
      banner("Round 1 — your move");
      sfx.combo(game.muted);
      draw();
    } else if (game.phase === "won" || game.phase === "lost") {
      restart();
    }
  } else if (action === "end-turn") {
    endTurn();
  } else if (action === "restart") {
    if (game.phase !== "title") restart();
  } else if (action === "mute") {
    game.muted = !game.muted;
    draw();
  }
}

bindInput(stage, { playCard, button });

// Opening state: title screen, or a screenshot preset.
const shot = params.get("shot");
if (shot === "table" || shot === "victory" || shot === "defeat") {
  setupShot(game, shot);
} else {
  game.phase = "title";
  // A dressed table glows behind the title overlay.
  setupShot(game, "table");
  game.phase = "title";
}
draw();
