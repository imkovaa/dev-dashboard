import { fetchMarkets } from "../lib/api.js";
import { cached } from "../lib/cache.js";
import { downsample, formatPercent, formatPrice, MINUTE } from "../lib/utils.js";
import { h } from "../ui/dom.js";
import { emptyState, load, sparkline } from "./_shared.js";

export default {
  type: "crypto",
  name: "Crypto",
  icon: "coins",
  description: "Cours en direct, variation 24 h et tendance sur 7 jours.",
  size: { w: 4, h: 4, minW: 3, minH: 2 },
  refresh: true,
  defaults: { coins: "bitcoin,ethereum,solana" },
  settings: [{
    key: "coins", label: "Cryptos", type: "text",
    hint: "Identifiants CoinGecko séparés par des virgules (ex : bitcoin, cardano, dogecoin)",
  }],

  render(ctx) {
    const currency = ctx.settings.currency;
    const ids = ctx.config.coins.split(",").map((c) => c.trim().toLowerCase()).filter(Boolean);
    if (!ids.length) {
      ctx.body.append(emptyState("coins", "Ajoute des cryptos dans les paramètres du widget."));
      return;
    }
    const key = ids.join(",");

    return load(ctx, () => cached(`markets:${key}:${currency}`, ctx.force ? 0 : 5 * MINUTE, () => fetchMarkets(key, currency)), (coins) => {
      const byId = new Map(coins.map((c) => [c.id, c]));
      const rows = ids.map((id) => {
        const coin = byId.get(id);
        if (!coin) return h("div.coin.missing", h("span.coin-name", id), h("span.muted.small", "introuvable"));
        const up = coin.change >= 0;
        return h("div.coin",
          h("img.coin-logo", { src: coin.image, alt: "", loading: "lazy", width: 28, height: 28 }),
          h("div.coin-id", h("strong", coin.name), h("span.muted", coin.symbol.toUpperCase())),
          sparkline(downsample(coin.spark, 48), { width: 80, height: 28, className: up ? "up" : "down" }),
          h("div.coin-price",
            h("strong", formatPrice(coin.price, currency)),
            h(`span.pill.${up ? "up" : "down"}`, `${up ? "▲" : "▼"} ${formatPercent(Math.abs(coin.change))}`)));
      });
      ctx.body.append(h("div.coins", rows), h("p.widget-foot", "Tendance 7 jours · CoinGecko"));
    });
  },
};
