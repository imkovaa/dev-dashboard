import { capitalize, pad, timeParts } from "../lib/utils.js";
import { h, svg } from "../ui/dom.js";

export const ZONES = [
  { value: "local", label: "Heure locale" },
  { value: "Europe/Paris", label: "Paris" },
  { value: "Europe/London", label: "Londres" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Los_Angeles", label: "Los Angeles" },
  { value: "America/Toronto", label: "Montréal" },
  { value: "America/Sao_Paulo", label: "São Paulo" },
  { value: "Africa/Casablanca", label: "Casablanca" },
  { value: "Africa/Abidjan", label: "Abidjan" },
  { value: "Asia/Dubai", label: "Dubaï" },
  { value: "Asia/Kolkata", label: "Mumbai" },
  { value: "Asia/Shanghai", label: "Shanghai" },
  { value: "Asia/Tokyo", label: "Tokyo" },
  { value: "Australia/Sydney", label: "Sydney" },
];

function analogFace() {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const major = i % 5 === 0;
    return svg("line", {
      x1: 50, y1: major ? 6 : 7.5, x2: 50, y2: major ? 12 : 9.5,
      class: major ? "tick major" : "tick", transform: `rotate(${i * 6} 50 50)`,
    });
  });
  const hand = (cls, length, width) =>
    svg("line", { x1: 50, y1: 56, x2: 50, y2: 50 - length, class: `hand ${cls}`, "stroke-width": width });
  const hour = hand("hour", 24, 3.5);
  const minute = hand("minute", 34, 2.5);
  const second = hand("second", 38, 1.2);
  const face = svg("svg", { class: "clock-face", viewBox: "0 0 100 100", role: "img" },
    svg("circle", { cx: 50, cy: 50, r: 47, class: "rim" }),
    ticks, hour, minute, second,
    svg("circle", { cx: 50, cy: 50, r: 2.6, class: "pivot" }));
  return { face, hour, minute, second };
}

export default {
  type: "clock",
  name: "Horloge",
  icon: "clock",
  description: "Numérique ou analogique, dans le fuseau de ton choix.",
  size: { w: 4, h: 2, minW: 2, minH: 2 },
  chromeless: true,
  defaults: { style: "digital", zone: "local" },
  settings: [
    { key: "style", label: "Style", type: "segmented", options: [{ value: "digital", label: "Numérique" }, { value: "analog", label: "Analogique" }] },
    { key: "zone", label: "Fuseau horaire", type: "select", options: ZONES },
  ],

  render(ctx) {
    const { zone, style } = ctx.config;
    const zoneOptions = zone === "local" ? {} : { timeZone: zone };
    const zoneLabel = zone === "local" ? "" : ZONES.find((z) => z.value === zone)?.label ?? zone;
    const time = h("div.clock-time");
    const date = h("div.clock-date");
    const label = zoneLabel ? h("div.clock-zone", zoneLabel) : null;

    const formatTime = ({ h: hours, m, s }) => {
      const display = ctx.settings.clock24 ? hours : hours % 12 || 12;
      const parts = [`${pad(display)}:${pad(m)}`];
      if (ctx.settings.showSeconds) parts.push(h("span.clock-seconds", `:${pad(s)}`));
      if (!ctx.settings.clock24) parts.push(h("span.clock-ampm", hours < 12 ? "AM" : "PM"));
      return parts;
    };

    if (style === "analog") {
      const { face, hour, minute, second } = analogFace();
      ctx.body.append(h("div.clock.analog", face, h("div.clock-side", time, date, label)));
      ctx.every(1000, () => {
        const now = new Date();
        const t = timeParts(now, zone);
        hour.setAttribute("transform", `rotate(${(t.h % 12) * 30 + t.m * 0.5} 50 50)`);
        minute.setAttribute("transform", `rotate(${t.m * 6 + t.s * 0.1} 50 50)`);
        second.setAttribute("transform", `rotate(${t.s * 6} 50 50)`);
        time.replaceChildren(...formatTime({ ...t, s: t.s }));
        date.textContent = capitalize(now.toLocaleDateString("fr-FR", { ...zoneOptions, weekday: "short", day: "numeric", month: "short" }));
      });
      return;
    }

    ctx.body.append(h("div.clock.digital", time, date, label));
    ctx.every(1000, () => {
      const now = new Date();
      time.replaceChildren(...formatTime(timeParts(now, zone)));
      date.textContent = capitalize(now.toLocaleDateString("fr-FR", { ...zoneOptions, weekday: "long", day: "numeric", month: "long" }));
    });
  },
};
