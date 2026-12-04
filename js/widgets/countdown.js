import { pad } from "../lib/utils.js";
import { glyph, h, icon } from "../ui/dom.js";

const nextYear = new Date().getFullYear() + 1;

export default {
  type: "countdown",
  name: "Compte à rebours",
  icon: "hourglass",
  description: "Jours, heures, minutes avant un événement qui compte.",
  size: { w: 4, h: 2, minW: 3, minH: 2 },
  defaults: { label: "Nouvel An", date: `${nextYear}-01-01T00:00`, icon: "sparkles" },
  settings: [
    { key: "label", label: "Événement", type: "text", placeholder: "Vacances, anniversaire, deadline…" },
    { key: "date", label: "Date et heure", type: "datetime-local" },
    { key: "icon", label: "Icône", type: "select", options: [
      ["sparkles", "Fête"], ["cake", "Anniversaire"], ["plane", "Voyage"], ["gift", "Cadeau"], ["flag", "Deadline"],
      ["briefcase", "Travail"], ["heart", "Amour"], ["rocket", "Lancement"], ["book", "Examen"], ["calendar", "Événement"],
    ].map(([value, label]) => ({ value, label })) },
  ],

  render(ctx) {
    const target = new Date(ctx.config.date);
    const head = h("div.cd-head", h("span.cd-icon", glyph(ctx.config.icon, 22, "calendar")),
      h("div", h("strong", ctx.config.label || "Événement"),
        h("div.muted.small", Number.isNaN(target.getTime()) ? "Date invalide" : target.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))));
    const boxes = h("div.cd-boxes");
    ctx.body.append(h("div.cd", head, boxes));

    if (Number.isNaN(target.getTime())) return;
    const box = (value, unit) => h("div.cd-box", h("strong", value), h("span", unit));

    ctx.every(1000, () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        boxes.replaceChildren(h("div.cd-done", icon("sparkles", 18), "C'est le jour !"));
        return;
      }
      const s = Math.floor(diff / 1000);
      boxes.replaceChildren(
        box(Math.floor(s / 86_400), "jours"),
        box(pad(Math.floor((s % 86_400) / 3600)), "h"),
        box(pad(Math.floor((s % 3600) / 60)), "min"),
        box(pad(s % 60), "s"));
    });
  },
};
