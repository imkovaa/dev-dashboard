import { fetchHackerNews } from "../lib/api.js";
import { cached } from "../lib/cache.js";
import { MINUTE, timeAgo } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";
import { link, load } from "./_shared.js";

export default {
  type: "hackernews",
  name: "Hacker News",
  icon: "newspaper",
  description: "Les articles tech qui buzzent en ce moment.",
  size: { w: 4, h: 4, minW: 3, minH: 3 },
  refresh: true,
  defaults: { count: 8 },
  settings: [{ key: "count", label: "Nombre d'articles", type: "number", min: 3, max: 20 }],

  render(ctx) {
    const count = ctx.config.count;
    return load(ctx, () => cached(`hn:${count}`, ctx.force ? 0 : 10 * MINUTE, () => fetchHackerNews(count)), (stories) => {
      ctx.body.append(h("ol.hn", stories.map((s, i) => {
        const discussion = `https://news.ycombinator.com/item?id=${s.id}`;
        let domain = "";
        try {
          domain = s.url ? new URL(s.url).hostname.replace(/^www\./, "") : "";
        } catch {
          domain = "";
        }
        return h("li.hn-item",
          h("span.hn-rank", i + 1),
          h("div",
            link(s.url ?? discussion, { class: "hn-title" }, s.title),
            h("div.hn-meta",
              h("span", `▲ ${s.score}`),
              link(discussion, icon("message", 12), ` ${s.comments}`),
              domain ? h("span", domain) : null,
              h("span", timeAgo(s.time)))));
      })));
    });
  },
};
