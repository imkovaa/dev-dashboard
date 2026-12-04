import { widgetList } from "../core/registry.js";
import { fuzzyScore } from "../lib/utils.js";
import { glyph, h, icon } from "./dom.js";
import { openModal } from "./modal.js";

export function openGallery(app) {
  const counts = new Map();
  for (const w of app.store.profile.widgets) counts.set(w.type, (counts.get(w.type) ?? 0) + 1);

  const grid = h("div.gallery");
  const search = h("input.input.gallery-search", { type: "search", placeholder: "Chercher un widget…", autofocus: true, "aria-label": "Chercher un widget" });

  function draw() {
    const query = search.value;
    const defs = widgetList
      .map((def) => ({ def, score: fuzzyScore(query, `${def.name} ${def.description}`) }))
      .filter((x) => x.score !== null)
      .sort((a, b) => (query ? b.score - a.score : 0));
    grid.replaceChildren(...defs.map(({ def }) => h("button.gallery-card", {
      onClick: () => {
        modal.close();
        app.addWidget(def.type);
      },
    },
    h("span.gallery-icon", glyph(def.icon, 22)),
    h("span.gallery-text",
      h("strong", def.name, counts.get(def.type) ? h("span.badge", `×${counts.get(def.type)}`) : null),
      h("span.muted.small", def.description)),
    h("span.gallery-add", icon("plus", 16)))));
    if (!defs.length) grid.append(h("p.muted", "Aucun widget ne correspond."));
  }

  search.addEventListener("input", draw);
  const modal = openModal({
    title: "Ajouter un widget",
    className: "modal-lg",
    body: [search, grid],
  });
  draw();
}
