import { capitalize, isoWeek, monthMatrix, toDateKey } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

export default {
  type: "calendar",
  name: "Calendrier",
  icon: "calendar",
  description: "Vue du mois avec numéro de semaine.",
  size: { w: 4, h: 4, minW: 3, minH: 3 },
  defaults: {},
  settings: [],

  render(ctx) {
    const today = new Date();
    let cursor = new Date(today.getFullYear(), today.getMonth(), 1);
    const title = h("strong.cal-title");
    const grid = h("div.cal-grid");
    const foot = h("div.widget-foot");

    const go = (delta) => {
      cursor = delta === 0 ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
      draw();
    };

    function draw() {
      title.textContent = capitalize(cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
      const todayKey = toDateKey(today);
      grid.replaceChildren(
        ...WEEKDAYS.map((d) => h("span.cal-weekday", d)),
        ...monthMatrix(cursor.getFullYear(), cursor.getMonth()).map(({ date, inMonth }) => {
          const weekend = date.getDay() === 0 || date.getDay() === 6;
          const classes = [inMonth ? "" : "out", weekend ? "weekend" : "", toDateKey(date) === todayKey ? "today" : ""].filter(Boolean).join(" ");
          return h("span.cal-day", { class: classes }, date.getDate());
        }));
      const start = new Date(today.getFullYear(), 0, 1);
      const dayOfYear = Math.floor((today - start) / 86_400_000) + 1;
      foot.textContent = `Semaine ${isoWeek(today)} · jour ${dayOfYear}`;
    }

    ctx.body.append(h("div.cal",
      h("div.cal-head",
        h("button.icon-btn", { "aria-label": "Mois précédent", onClick: () => go(-1) }, icon("left", 16)),
        title,
        h("button.link-btn", { onClick: () => go(0) }, "Aujourd'hui"),
        h("button.icon-btn", { "aria-label": "Mois suivant", onClick: () => go(1) }, icon("right", 16))),
      grid,
      foot));
    draw();
  },
};
