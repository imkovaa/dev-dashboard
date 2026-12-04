// Outils communs aux widgets : chargement avec squelette, états d'erreur et vides, sparklines.

import { sparkPath } from "../lib/utils.js";
import { glyph, h, icon, svg } from "../ui/dom.js";

export function skeleton(rows = 3) {
  return h("div.skeleton", { "aria-label": "Chargement" },
    Array.from({ length: rows }, (_, i) => h("div.skeleton-line", { style: { width: `${92 - i * 17}%` } })));
}

export function errorState(error, retry) {
  const limited = error.status === 403 || error.status === 429;
  return h("div.state",
    h("div.state-icon", icon(limited ? "hourglass" : "alert", 28)),
    h("p", limited ? "Limite d'appels de l'API atteinte. Réessaie dans quelques minutes." : error.message || "Erreur de chargement"),
    h("button.btn.btn-sm", { onClick: retry }, icon("refresh", 14), "Réessayer"));
}

export function emptyState(name, text) {
  return h("div.state", h("div.state-icon", glyph(name, 28)), h("p", text));
}

/** Affiche un squelette, charge, puis dessine. Ignore le résultat si le widget a été rerendu entre-temps. */
export async function load(ctx, fetcher, draw) {
  ctx.body.replaceChildren(skeleton());
  try {
    const data = await fetcher();
    if (ctx.signal.aborted) return;
    ctx.body.replaceChildren();
    draw(data);
  } catch (error) {
    if (ctx.signal.aborted) return;
    console.error(error);
    ctx.body.replaceChildren(errorState(error, () => ctx.refresh(true)));
  }
}

let gradientId = 0;

export function sparkline(values, { width = 100, height = 32, className = "" } = {}) {
  const { line, area } = sparkPath(values, width, height);
  const id = `spark-${++gradientId}`;
  return svg("svg", { class: `spark ${className}`, viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: "none", "aria-hidden": "true" },
    svg("defs", null,
      svg("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 },
        svg("stop", { offset: "0%", "stop-color": "currentColor", "stop-opacity": 0.35 }),
        svg("stop", { offset: "100%", "stop-color": "currentColor", "stop-opacity": 0 }))),
    svg("path", { d: area, fill: `url(#${id})` }),
    svg("path", {
      d: line, fill: "none", stroke: "currentColor", "stroke-width": 2,
      "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round", "stroke-linecap": "round",
    }));
}

/** Lien externe sûr. Le 2e argument peut être un objet de props ({ class }) ou directement un enfant. */
export function link(href, props, ...children) {
  const isProps = props != null && typeof props === "object" && !(props instanceof Node) && !Array.isArray(props);
  if (!isProps) children.unshift(props);
  return h("a", { ...(isProps ? props : {}), href, target: "_blank", rel: "noopener noreferrer" }, ...children);
}
