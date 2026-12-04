import { fetchWeather } from "../lib/api.js";
import { cached } from "../lib/cache.js";
import { describeWeather, MINUTE } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";
import { load, sparkline } from "./_shared.js";

export default {
  type: "weather",
  name: "Météo",
  icon: "cloud-sun",
  description: "Conditions actuelles, courbe des 24 h et prévisions sur 4 jours.",
  size: { w: 4, h: 3, minW: 3, minH: 2 },
  refresh: true,
  defaults: { city: "Paris" },
  settings: [{ key: "city", label: "Ville", type: "text", placeholder: "Paris, Lyon, Montréal…" }],

  render(ctx) {
    const units = ctx.settings.units;
    const city = ctx.config.city || "Paris";
    const deg = (v) => `${Math.round(v)}°`;
    const wind = units === "imperial" ? "mph" : "km/h";

    return load(ctx, () => cached(`weather:${city}:${units}`, ctx.force ? 0 : 15 * MINUTE, () => fetchWeather(city, units)), (data) => {
      const now = describeWeather(data.current.weather_code);
      ctx.frame.dataset.mood = data.current.is_day === 0 && now.mood === "clear" ? "night" : now.mood;

      const start = Math.max(0, data.hourly.time.findIndex((t) => t >= data.current.time.slice(0, 13)));
      const temps = data.hourly.temperature_2m.slice(start, start + 24);
      const hours = data.hourly.time.slice(start, start + 24);

      const days = data.daily.time.slice(1, 5).map((day, i) => {
        const d = describeWeather(data.daily.weather_code[i + 1]);
        return h("div.wx-day",
          h("span.wx-day-name", new Date(day).toLocaleDateString("fr-FR", { weekday: "short" })),
          h("span.wx-day-icon", { title: d.label }, icon(d.icon, 20)),
          h("span", deg(data.daily.temperature_2m_max[i + 1]), h("span.muted", ` ${deg(data.daily.temperature_2m_min[i + 1])}`)));
      });

      ctx.body.append(h("div.wx",
        h("div.wx-now",
          h("span.wx-icon", icon(now.icon, 46)),
          h("div",
            h("div.wx-temp", deg(data.current.temperature_2m)),
            h("div.wx-label", now.label),
            h("div.wx-place", icon("pin", 13), `${data.place}, ${data.country}`))),
        h("div.wx-chips",
          h("span.chip", `Ressenti ${deg(data.current.apparent_temperature)}`),
          h("span.chip", icon("wind", 13), `${Math.round(data.current.wind_speed_10m)} ${wind}`),
          h("span.chip", icon("droplet", 13), `${data.current.relative_humidity_2m} %`)),
        temps.length > 1
          ? h("div.wx-hourly",
              h("div.wx-hourly-labels",
                h("span", "24 h"),
                h("span", `${deg(Math.min(...temps))} → ${deg(Math.max(...temps))}`)),
              sparkline(temps, { width: 240, height: 44, className: "accent" }),
              h("div.wx-hourly-axis", [0, 6, 12, 18].map((i) => h("span", hours[i]?.slice(11, 13) + "h"))))
          : null,
        h("div.wx-days", days)));
    });
  },
};
