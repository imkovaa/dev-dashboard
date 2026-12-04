import { debounce } from "../lib/utils.js";
import { h } from "../ui/dom.js";

export default {
  type: "notes",
  name: "Notes",
  icon: "note",
  description: "Bloc-notes avec sauvegarde automatique.",
  size: { w: 4, h: 3, minW: 3, minH: 2 },
  defaults: { size: "md" },
  settings: [{
    key: "size", label: "Taille du texte", type: "segmented",
    options: [{ value: "sm", label: "Petit" }, { value: "md", label: "Moyen" }, { value: "lg", label: "Grand" }],
  }],

  render(ctx) {
    const state = ctx.data.get({ text: "" });
    const status = h("span.notes-status", "Enregistré");
    const words = h("span");

    const area = h("textarea.notes-area", {
      class: `size-${ctx.config.size}`,
      value: state.text,
      placeholder: "Une idée, un lien, une liste de courses…",
      spellcheck: true,
      "aria-label": "Notes",
    });

    const countWords = () => {
      const n = area.value.trim() ? area.value.trim().split(/\s+/).length : 0;
      words.textContent = `${n} mot${n > 1 ? "s" : ""}`;
    };
    const persist = debounce(() => {
      ctx.data.set({ text: area.value });
      status.textContent = "Enregistré";
      status.classList.remove("pending");
    }, 400);

    area.addEventListener("input", () => {
      status.textContent = "…";
      status.classList.add("pending");
      countWords();
      persist();
    });
    ctx.onCleanup(() => {
      if (status.classList.contains("pending")) persist.flush();
    });

    countWords();
    ctx.body.append(h("div.notes", area, h("div.widget-foot.notes-foot", words, status)));
  },
};
