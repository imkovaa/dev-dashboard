// Palette de commandes (Ctrl+K) : recherche floue dans toutes les actions du dashboard.

import { fuzzyScore } from "../lib/utils.js";
import { glyph, h, icon } from "./dom.js";
import { pushOverlay } from "./overlay.js";

let isOpen = false;

export function openPalette(getCommands, { onWebSearch, engineName }) {
  if (isOpen) return;
  isOpen = true;
  const commands = getCommands();
  let results = [];
  let active = 0;

  const input = h("input.palette-input", {
    placeholder: "Tape une commande ou une recherche…", "aria-label": "Commande", autocomplete: "off", spellcheck: false,
  });
  const list = h("ul.palette-list", { role: "listbox" });
  const panel = h("div.palette", { role: "dialog", "aria-label": "Palette de commandes" },
    h("div.palette-search", icon("search", 18), input, h("kbd", "Échap")), list,
    h("div.palette-foot", h("span", h("kbd", "↑"), h("kbd", "↓"), " naviguer"), h("span", h("kbd", "Entrée"), " valider")));
  const backdrop = h("div.modal-backdrop.palette-backdrop", { onPointerdown: (e) => e.target === backdrop && close() }, panel);
  document.getElementById("overlays").append(backdrop);
  const unregister = pushOverlay(close);

  function close() {
    if (!isOpen) return;
    isOpen = false;
    unregister();
    backdrop.classList.add("closing");
    setTimeout(() => backdrop.remove(), 160);
  }

  function run(command) {
    close();
    setTimeout(() => command.run(), 10);
  }

  function draw() {
    const query = input.value.trim();
    let scored = commands
      .map((c) => ({ c, score: fuzzyScore(query, `${c.label} ${c.keywords ?? ""}`) }))
      .filter((x) => x.score !== null);
    // Si des commandes contiennent exactement le texte tapé, on ne garde qu'elles (moins de bruit).
    if (scored.some((x) => x.score >= 500)) scored = scored.filter((x) => x.score >= 500);
    results = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 9)
      .map((x) => x.c);
    if (query) {
      results.push({ label: `Rechercher « ${query} » sur ${engineName}`, icon: "search", group: "Web", run: () => onWebSearch(query) });
    }
    active = Math.min(active, results.length - 1);
    list.replaceChildren(...results.map((c, i) => h("li.palette-item", {
      role: "option",
      "aria-selected": String(i === active),
      class: i === active ? "active" : "",
      onPointermove: () => {
        if (active !== i) {
          active = i;
          highlight();
        }
      },
      onClick: () => run(c),
    },
    h("span.palette-icon", glyph(c.icon ?? "sparkles", 16)),
    h("span.palette-label", c.label),
    c.group ? h("span.palette-group", c.group) : null,
    c.hint ? h("kbd", c.hint) : null)));
  }

  function highlight() {
    [...list.children].forEach((li, i) => {
      li.classList.toggle("active", i === active);
      li.setAttribute("aria-selected", String(i === active));
    });
    list.children[active]?.scrollIntoView({ block: "nearest" });
  }

  input.addEventListener("input", () => {
    active = 0;
    draw();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") active = (active + 1) % results.length;
    else if (e.key === "ArrowUp") active = (active - 1 + results.length) % results.length;
    else if (e.key === "Enter" && results[active]) return run(results[active]);
    else return;
    e.preventDefault();
    highlight();
  });

  draw();
  requestAnimationFrame(() => input.focus());
}
