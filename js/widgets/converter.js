import { fetchRates } from "../lib/api.js";
import { cached } from "../lib/cache.js";
import { MINUTE } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";
import { load } from "./_shared.js";

const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD", "JPY", "AUD", "CNY", "BRL", "MXN", "INR", "KRW", "TRY", "ZAR", "SEK", "NOK", "DKK", "PLN", "HKD", "SGD", "NZD"];

export default {
  type: "converter",
  name: "Convertisseur",
  icon: "exchange",
  description: "Conversion de devises aux taux de la BCE.",
  size: { w: 4, h: 3, minW: 3, minH: 3 },
  refresh: true,
  defaults: { from: "EUR", to: "USD", amount: 100 },
  settings: [],

  render(ctx) {
    const { from, to } = ctx.config;
    return load(ctx, () => cached(`rates:${from}`, ctx.force ? 0 : 60 * MINUTE, () => fetchRates(from)), (data) => {
      const format = (value, currency) =>
        new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: value < 1 ? 4 : 2 }).format(value);
      const result = h("div.fx-result");
      const rateLine = h("div.widget-foot");
      const amount = h("input.input.fx-amount", { type: "number", min: 0, step: "any", value: ctx.config.amount, "aria-label": "Montant" });

      const select = (value, onChange) =>
        h("select.input", { onChange: (e) => onChange(e.target.value), "aria-label": "Devise" },
          CURRENCIES.map((c) => h("option", { value: c, selected: c === value }, c)));

      const update = () => {
        const rate = data.rates[to];
        const value = Number(amount.value) || 0;
        result.textContent = rate ? format(value * rate, to) : "Devise indisponible";
        rateLine.textContent = rate ? `1 ${from} = ${rate.toLocaleString("fr-FR", { maximumFractionDigits: 4 })} ${to} · taux du ${new Date(data.date).toLocaleDateString("fr-FR")}` : "";
      };
      amount.addEventListener("input", () => {
        update();
        ctx.saveConfig({ amount: Number(amount.value) || 0 });
      });

      ctx.body.append(h("div.fx",
        amount,
        h("div.fx-pair",
          select(from, (v) => ctx.setConfig({ from: v })),
          h("button.icon-btn", { "aria-label": "Inverser", title: "Inverser", onClick: () => ctx.setConfig({ from: to, to: from }) }, icon("swap", 16)),
          select(to, (v) => ctx.setConfig({ to: v }))),
        result,
        rateLine));
      update();
    });
  },
};
