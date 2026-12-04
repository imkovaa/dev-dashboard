import { SEARCH_ENGINES } from "../core/defaults.js";
import { openSearch } from "../lib/search.js";
import { capitalize, greetingFor } from "../lib/utils.js";
import { glyph, h, icon } from "../ui/dom.js";

export default {
  type: "hero",
  name: "Accueil",
  icon: "home",
  description: "Salutation personnalisée, date et barre de recherche.",
  size: { w: 8, h: 2, minW: 4, minH: 2, maxH: 3 },
  chromeless: true,
  defaults: { showSearch: true, subtitle: "" },
  settings: [
    { key: "showSearch", label: "Barre de recherche", type: "toggle" },
    { key: "subtitle", label: "Sous-titre", type: "text", placeholder: "Laisse vide pour afficher la date" },
  ],

  render(ctx) {
    const title = h("h1.hero-title");
    const subtitle = h("p.hero-sub");
    ctx.every(30_000, () => {
      const now = new Date();
      title.replaceChildren(`${greetingFor(now.getHours())}, `, h("span.gradient-text", ctx.profile.name));
      subtitle.textContent = ctx.config.subtitle || capitalize(
        now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      );
    });

    const children = [h("div.hero-avatar", { style: { "--avatar": ctx.profile.color } }, glyph(ctx.profile.avatar, 28, "user")), h("div.hero-text", title, subtitle)];
    const hero = h("div.hero", h("div.hero-top", children));

    if (ctx.config.showSearch) {
      const engine = SEARCH_ENGINES[ctx.settings.searchEngine] ?? SEARCH_ENGINES.google;
      const input = h("input.hero-input", {
        type: "search", placeholder: `Rechercher avec ${engine.name}…`, "aria-label": "Rechercher sur le web", autocomplete: "off",
      });
      hero.append(h("form.hero-search", {
        onSubmit: (e) => {
          e.preventDefault();
          const query = input.value.trim();
          if (!query) return;
          openSearch(query, ctx.settings);
          input.value = "";
        },
      }, icon("search", 18), input, h("kbd", "Entrée")));
    }
    ctx.body.append(hero);
  },
};
