// Emberfall Duels — keyboard and mouse input.
// Keys 1–5 play the card in that slot, E/Space ends the turn,
// R restarts the duel, M mutes, Enter starts from title/end screens.

export function bindInput(stage, actions) {
  stage.addEventListener("click", (event) => {
    const cardEl = event.target.closest("[data-play]");
    if (cardEl) {
      actions.playCard(Number(cardEl.dataset.play));
      return;
    }
    const btn = event.target.closest("[data-action]");
    if (btn && !btn.disabled) actions.button(btn.dataset.action);
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "8") actions.playCard(Number(key) - 1);
    else if (key === "e" || key === " ") { event.preventDefault(); actions.button("end-turn"); }
    else if (key === "r") actions.button("restart");
    else if (key === "m") actions.button("mute");
    else if (key === "enter") actions.button("start");
  });
}
