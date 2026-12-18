// Emberfall Duels — juice: floating numbers, screen shake, card flights
// and small WebAudio blips. Sound only starts after a user gesture and
// can be muted with the speaker button or the M key.

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let audioCtx = null;
function audio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx?.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// One soft synth note: a triangle wave with a quick decay envelope.
function tone(freq, { dur = 0.16, type = "triangle", gain = 0.12, delay = 0, slideTo = null } = {}) {
  const ctx = audio();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play(muted)   { if (!muted) { tone(520, { slideTo: 880 }); tone(1040, { delay: 0.05, gain: 0.06 }); } },
  hit(muted)    { if (!muted) tone(160, { type: "sawtooth", dur: 0.22, gain: 0.1, slideTo: 70 }); },
  shield(muted) { if (!muted) tone(340, { type: "sine", dur: 0.25, gain: 0.1 }); },
  heal(muted)   { if (!muted) { tone(660, { type: "sine" }); tone(990, { type: "sine", delay: 0.09 }); } },
  combo(muted)  { if (!muted) [660, 880, 1320].forEach((f, i) => tone(f, { delay: i * 0.07, gain: 0.09 })); },
  draw(muted)   { if (!muted) tone(740, { dur: 0.08, gain: 0.05 }); },
  endTurn(muted){ if (!muted) tone(440, { slideTo: 330 }); },
  win(muted)    { if (!muted) [523, 659, 784, 1046].forEach((f, i) => tone(f, { delay: i * 0.13, dur: 0.3 })); },
  lose(muted)   { if (!muted) [392, 330, 262, 196].forEach((f, i) => tone(f, { delay: i * 0.16, dur: 0.32, type: "sine" })); },
  denied(muted) { if (!muted) tone(140, { type: "square", dur: 0.1, gain: 0.05 }); },
};

// A number that pops over a fighter panel and drifts away.
export function floatText(stage, x, y, text, className = "") {
  const el = document.createElement("div");
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

// The big centre banner: "▲ Ember Resonance!", "Vex will strike…".
let bannerTimer = null;
export function showBanner(stage, text) {
  let el = stage.querySelector(".banner");
  if (!el) {
    el = document.createElement("div");
    el.className = "banner";
    stage.appendChild(el);
  }
  el.textContent = text;
  el.classList.remove("banner-show");
  void el.offsetWidth; // restart the pop animation
  el.classList.add("banner-show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove("banner-show"), 1500);
}

export function shakeStage(stage) {
  stage.classList.remove("shake");
  void stage.offsetWidth;
  stage.classList.add("shake");
  setTimeout(() => stage.classList.remove("shake"), 420);
}

// Drifting ember motes over the table — pure CSS particles, spawned once.
export function spawnEmbers(stage, count = 26) {
  const layer = document.createElement("div");
  layer.className = "embers";
  for (let i = 0; i < count; i++) {
    const mote = document.createElement("span");
    const size = 2 + Math.random() * 4;
    mote.style.width = mote.style.height = `${size}px`;
    mote.style.left = `${Math.random() * 100}%`;
    mote.style.animationDuration = `${7 + Math.random() * 9}s`;
    mote.style.animationDelay = `${-Math.random() * 12}s`;
    layer.appendChild(mote);
  }
  stage.prepend(layer);
}
