import { uid } from "../core/model.js";
import { streak, toDateKey } from "../lib/utils.js";
import { glyph, h, icon } from "../ui/dom.js";

const DEFAULT_HABITS = [
  { name: "Sport", icon: "dumbbell" },
  { name: "Lecture", icon: "book" },
  { name: "Coder 1 h", icon: "code" },
];

// Clic sur l'icône d'une habitude : on passe à la suivante de cette liste.
const HABIT_ICONS = ["target", "dumbbell", "book", "code", "droplet", "leaf", "coffee", "music", "heart", "moon", "pencil", "star"];

export default {
  type: "habits",
  name: "Habitudes",
  icon: "flame",
  description: "Coche tes habitudes chaque jour et garde ta série en vie.",
  size: { w: 6, h: 3, minW: 4, minH: 2 },
  defaults: {},
  settings: [],

  render(ctx) {
    const state = ctx.data.get({ habits: DEFAULT_HABITS.map((x) => ({ ...x, id: uid("h"), days: {} })) });
    const table = h("div.habits");
    const save = () => {
      ctx.data.set(state);
      draw();
    };

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
    const todayKey = toDateKey(new Date());

    function draw() {
      const header = h("div.habit-row.habit-header",
        h("span"),
        days.map((d) => h("span.habit-day", { class: toDateKey(d) === todayKey ? "today" : "" },
          d.toLocaleDateString("fr-FR", { weekday: "narrow" }), h("small", d.getDate()))),
        h("span.habit-streak-head", icon("flame", 13)));

      const rows = state.habits.map((habit) => h("div.habit-row",
        h("div.habit-name",
          h("button.habit-icon", {
            "aria-label": `Changer l'icône de ${habit.name}`,
            title: "Changer l'icône",
            onClick: () => {
              habit.icon = HABIT_ICONS[(HABIT_ICONS.indexOf(habit.icon) + 1) % HABIT_ICONS.length];
              save();
            },
          }, glyph(habit.icon, 14, "target")),
          h("span.habit-label", habit.name),
          h("button.habit-remove", {
            "aria-label": `Supprimer ${habit.name}`,
            onClick: () => { state.habits = state.habits.filter((x) => x.id !== habit.id); save(); },
          }, icon("x", 12))),
        days.map((d) => {
          const key = toDateKey(d);
          const done = Boolean(habit.days[key]);
          return h("button.habit-cell", {
            class: done ? "on" : "",
            "aria-pressed": String(done),
            "aria-label": `${habit.name}, ${d.toLocaleDateString("fr-FR")}`,
            onClick: () => {
              if (done) delete habit.days[key];
              else habit.days[key] = true;
              save();
            },
          }, done ? icon("check", 14) : null);
        }),
        h("span.habit-streak", streak(habit.days))));

      table.replaceChildren(header, ...rows);
      if (!state.habits.length) table.append(h("p.muted.small", "Ajoute ta première habitude ci-dessous."));
    }

    const input = h("input.input", { placeholder: "Nouvelle habitude (ex : Méditer)", maxLength: 40, "aria-label": "Nouvelle habitude" });
    const form = h("form.habit-form", {
      onSubmit: (e) => {
        e.preventDefault();
        const raw = input.value.trim();
        if (!raw) return;
        state.habits.push({ id: uid("h"), icon: "target", name: raw, days: {} });
        input.value = "";
        save();
      },
    }, input, h("button.btn.btn-primary.btn-icon", { type: "submit", "aria-label": "Ajouter" }, icon("plus", 16)));

    ctx.body.append(table, form);
    draw();
  },
};
