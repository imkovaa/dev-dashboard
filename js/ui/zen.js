// Mode zen : tout disparaît sauf une grande horloge sur le fond d'écran.

import { capitalize, greetingFor, pad } from "../lib/utils.js";
import { h } from "./dom.js";
import { pushOverlay } from "./overlay.js";

let closeZen = null;

export function toggleZen(app) {
  if (closeZen) return closeZen();

  const time = h("div.zen-time");
  const date = h("div.zen-date");
  const greeting = h("div.zen-greeting");
  const overlay = h("div.zen", { role: "dialog", "aria-label": "Mode zen", onClick: () => closeZen?.() },
    greeting, time, date, h("p.zen-hint", "Clique ou appuie sur Échap pour revenir"));
  document.body.append(overlay);
  document.body.classList.add("zen-on");

  const tick = () => {
    const now = new Date();
    const s = app.store.settings;
    const hours = s.clock24 ? now.getHours() : now.getHours() % 12 || 12;
    time.textContent = `${pad(hours)}:${pad(now.getMinutes())}`;
    date.textContent = capitalize(now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
    greeting.textContent = `${greetingFor(now.getHours())}, ${app.store.profile.name}`;
  };
  tick();
  const timer = setInterval(tick, 1000);
  const unregister = pushOverlay(() => closeZen?.());

  closeZen = () => {
    clearInterval(timer);
    unregister();
    document.body.classList.remove("zen-on");
    overlay.classList.add("closing");
    setTimeout(() => overlay.remove(), 300);
    closeZen = null;
  };
}
