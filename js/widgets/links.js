import { uid } from "../core/model.js";
import { colorFor, normalizeUrl } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";

const DEFAULT_LINKS = [
  { label: "GitHub", url: "https://github.com" },
  { label: "YouTube", url: "https://www.youtube.com" },
  { label: "MDN", url: "https://developer.mozilla.org" },
  { label: "Stack Overflow", url: "https://stackoverflow.com" },
  { label: "Gmail", url: "https://mail.google.com" },
  { label: "ChatGPT", url: "https://chatgpt.com" },
];

function favicon(url, label) {
  const host = new URL(url).hostname;
  const letter = h("span.link-letter", { style: { "--c": colorFor(host) } }, label.charAt(0).toUpperCase());
  const img = h("img.link-icon", { src: `https://icons.duckduckgo.com/ip3/${host}.ico`, alt: "", loading: "lazy", width: 28, height: 28 });
  img.addEventListener("error", () => img.replaceWith(letter), { once: true });
  return img;
}

export default {
  type: "links",
  name: "Favoris",
  icon: "link",
  description: "Tes sites préférés en un clic, avec leurs icônes.",
  size: { w: 4, h: 2, minW: 2, minH: 2 },
  defaults: { newTab: true },
  settings: [{ key: "newTab", label: "Ouvrir dans un nouvel onglet", type: "toggle" }],

  render(ctx) {
    const state = ctx.data.get({ links: DEFAULT_LINKS.map((l) => ({ ...l, id: uid("l") })) });
    let editing = false;
    const grid = h("div.links");
    const labelInput = h("input.input", { placeholder: "Nom", maxLength: 30, "aria-label": "Nom du site" });
    const urlInput = h("input.input", { placeholder: "site.com", "aria-label": "Adresse du site" });
    const form = h("form.links-form", {
      onSubmit: (e) => {
        e.preventDefault();
        const url = normalizeUrl(urlInput.value);
        if (!url) {
          ctx.toast("Adresse invalide", { icon: "alert" });
          return;
        }
        const label = labelInput.value.trim() || new URL(url).hostname.replace(/^www\./, "");
        state.links.push({ id: uid("l"), label, url });
        ctx.data.set(state);
        labelInput.value = "";
        urlInput.value = "";
        draw();
        labelInput.focus();
      },
    }, labelInput, urlInput, h("button.btn.btn-primary.btn-icon", { type: "submit", "aria-label": "Ajouter" }, icon("plus", 16)));

    function draw() {
      grid.classList.toggle("editing", editing);
      form.hidden = !editing;
      grid.replaceChildren(...state.links.map((l) => {
        const tile = h("a.link-tile", {
          href: l.url,
          target: ctx.config.newTab ? "_blank" : "_self",
          rel: "noopener noreferrer",
          title: l.url,
        }, favicon(l.url, l.label), h("span.link-label", l.label));
        if (!editing) return tile;
        tile.addEventListener("click", (e) => e.preventDefault());
        return h("div.link-wrap", tile,
          h("button.link-remove", {
            "aria-label": `Retirer ${l.label}`,
            onClick: () => {
              state.links = state.links.filter((x) => x.id !== l.id);
              ctx.data.set(state);
              draw();
            },
          }, icon("x", 12)));
      }));
      grid.append(h("button.link-tile.link-edit-tile", {
        "aria-label": editing ? "Terminer la modification" : "Modifier les favoris",
        onClick: () => {
          editing = !editing;
          draw();
          if (editing) labelInput.focus();
        },
      }, icon(editing ? "check" : "pencil", 18), h("span.link-label", editing ? "Terminé" : "Modifier")));
    }

    ctx.body.append(h("div.links-wrap", grid, form));
    draw();
  },
};
