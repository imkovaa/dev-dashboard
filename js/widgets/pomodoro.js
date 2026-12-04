import { formatDuration, toDateKey } from "../lib/utils.js";
import { h, icon, svg } from "../ui/dom.js";

const MODES = {
  work: { label: "Focus", icon: "target" },
  short: { label: "Pause", icon: "coffee" },
  long: { label: "Longue pause", icon: "leaf" },
};
const BASE_TITLE = document.title;
const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function chime() {
  try {
    const audio = new AudioContext();
    [0, 0.18, 0.36].forEach((delay, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = [660, 880, 990][i];
      osc.type = "sine";
      gain.gain.setValueAtTime(0.0001, audio.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + delay + 0.5);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + delay);
      osc.stop(audio.currentTime + delay + 0.55);
    });
  } catch {
    // Audio indisponible : pas grave.
  }
}

export default {
  type: "pomodoro",
  name: "Pomodoro",
  icon: "timer",
  description: "Minuteur focus / pause, qui continue même si tu recharges la page.",
  size: { w: 4, h: 4, minW: 3, minH: 3 },
  defaults: { work: 25, short: 5, long: 15, rounds: 4, sound: true, notify: false },
  settings: [
    { key: "work", label: "Focus (minutes)", type: "number", min: 1, max: 120 },
    { key: "short", label: "Pause courte (minutes)", type: "number", min: 1, max: 60 },
    { key: "long", label: "Pause longue (minutes)", type: "number", min: 1, max: 60 },
    { key: "rounds", label: "Sessions avant la pause longue", type: "number", min: 2, max: 8 },
    { key: "sound", label: "Son de fin", type: "toggle" },
    { key: "notify", label: "Notification du navigateur", type: "toggle" },
  ],

  render(ctx) {
    const c = ctx.config;
    const durations = { work: c.work * 60, short: c.short * 60, long: c.long * 60 };
    const today = toDateKey(new Date());
    const state = ctx.data.get({ mode: "work", running: false, endsAt: null, remaining: durations.work, round: 1, done: 0, day: today });
    if (state.day !== today) Object.assign(state, { day: today, done: 0, round: 1 });
    if (!state.running && state.remaining > durations[state.mode]) state.remaining = durations[state.mode];

    const remaining = () => (state.running ? Math.max(0, Math.round((state.endsAt - Date.now()) / 1000)) : state.remaining);
    const save = () => ctx.data.set(state);

    const ring = svg("circle", { cx: 50, cy: 50, r: RADIUS, class: "pomo-progress", "stroke-dasharray": CIRCUMFERENCE });
    const time = h("div.pomo-time");
    const label = h("div.pomo-label");
    const playButton = h("button.btn.btn-primary.pomo-play", { onClick: () => (state.running ? pause() : start()) });
    const tabs = h("div.pomo-tabs");
    const dots = h("div.pomo-dots");
    const root = h("div.pomo");

    function setMode(mode) {
      Object.assign(state, { mode, running: false, endsAt: null, remaining: durations[mode] });
      save();
      draw();
    }

    function start() {
      if (c.notify && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
      Object.assign(state, { running: true, endsAt: Date.now() + remaining() * 1000 });
      save();
      draw();
    }

    function pause() {
      Object.assign(state, { remaining: remaining(), running: false, endsAt: null });
      save();
      draw();
    }

    function complete(silent = false) {
      const finished = state.mode;
      let next = "work";
      if (finished === "work") {
        state.done++;
        next = state.round % c.rounds === 0 ? "long" : "short";
        state.round++;
      }
      Object.assign(state, { mode: next, running: false, endsAt: null, remaining: durations[next] });
      save();
      draw();
      if (silent) return;
      const message = finished === "work" ? "Session terminée, place à la pause" : "Pause finie, on s'y remet";
      ctx.toast(message, { icon: "timer" });
      if (c.sound) chime();
      if (c.notify && "Notification" in window && Notification.permission === "granted") {
        new Notification("Pomodoro", { body: message, icon: "icon.svg" });
      }
    }

    function draw() {
      const left = remaining();
      const total = durations[state.mode];
      ring.setAttribute("stroke-dashoffset", String(CIRCUMFERENCE * (1 - left / total)));
      time.textContent = formatDuration(left);
      label.replaceChildren(icon(MODES[state.mode].icon, 13), MODES[state.mode].label);
      playButton.replaceChildren(icon(state.running ? "pause" : "play", 18), state.running ? "Pause" : "Démarrer");
      root.dataset.mode = state.mode;
      root.classList.toggle("running", state.running);
      for (const tab of tabs.children) tab.classList.toggle("active", tab.dataset.mode === state.mode);
      dots.replaceChildren(
        ...Array.from({ length: c.rounds }, (_, i) => h("span", { class: i < (state.round - 1) % c.rounds || (state.round > 1 && (state.round - 1) % c.rounds === 0 && state.mode === "long") ? "on" : "" })),
        h("span.pomo-count", `${state.done} aujourd'hui`));
      document.title = state.running ? `${formatDuration(left)} · ${MODES[state.mode].label}` : BASE_TITLE;
    }

    for (const [mode, { label: text }] of Object.entries(MODES)) {
      tabs.append(h("button", { dataset: { mode }, onClick: () => setMode(mode) }, text));
    }

    root.append(
      tabs,
      h("div.pomo-ring",
        svg("svg", { viewBox: "0 0 100 100" }, svg("circle", { cx: 50, cy: 50, r: RADIUS, class: "pomo-track" }), ring),
        h("div.pomo-center", time, label)),
      h("div.pomo-controls",
        h("button.icon-btn", { "aria-label": "Recommencer", title: "Recommencer", onClick: () => setMode(state.mode) }, icon("reset", 18)),
        playButton,
        h("button.icon-btn", { "aria-label": "Passer", title: "Passer", onClick: () => complete(true) }, icon("skip", 18))),
      dots);
    ctx.body.append(root);

    // Si le minuteur s'est terminé pendant que la page était fermée, on avance sans sonner.
    if (state.running && remaining() === 0) complete(true);
    ctx.every(500, () => {
      if (state.running && remaining() === 0) complete();
      else draw();
    });
    ctx.onCleanup(() => {
      document.title = BASE_TITLE;
    });
  },
};
