// Modèle de données, sans DOM : création de profils et widgets, migration, validation, calculs de grille.

import { clamp } from "../lib/utils.js";
import { DEFAULT_SETTINGS, TEMPLATES } from "./defaults.js";

export const STATE_VERSION = 2;

export function uid(prefix = "id") {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

export function createWidget(def, { w, h, config } = {}) {
  return {
    id: uid("w"),
    type: def.type,
    w: w ?? def.size.w,
    h: h ?? def.size.h,
    config: structuredClone({ ...def.defaults, ...config }),
  };
}

export function widgetsFromTemplate(templateKey, registry) {
  const template = TEMPLATES[templateKey] ?? TEMPLATES.dev;
  return template.widgets
    .filter((entry) => registry.has(entry.type))
    .map((entry) => createWidget(registry.get(entry.type), entry));
}

export function createProfile(
  { name = "Moi", avatar = "rocket", color = "#7c5cff", template = "dev", settings = {} } = {},
  registry,
) {
  return {
    id: uid("p"),
    name,
    avatar,
    color,
    createdAt: new Date().toISOString(),
    pin: null,
    settings: { ...DEFAULT_SETTINGS, ...settings },
    widgets: widgetsFromTemplate(template, registry),
    data: {},
  };
}

export function createState(profile) {
  return {
    version: STATE_VERSION,
    activeProfile: profile.id,
    askProfileOnStart: true,
    profiles: { [profile.id]: profile },
  };
}

/**
 * Reprend les données de la v1 (réglages, tâches, thème) dans un profil v2.
 * `read(key)` renvoie la valeur v1 déjà parsée, ou null.
 */
export function migrateV1(read, registry) {
  const settings = read("settings");
  const todos = read("todos");
  const theme = read("theme");
  if (!settings && !todos && !theme) return null;

  const profile = createProfile(
    { template: "dev", settings: theme === "light" || theme === "dark" ? { mode: theme } : {} },
    registry,
  );
  for (const widget of profile.widgets) {
    if (widget.type === "weather" && settings?.city) widget.config.city = settings.city;
    if (widget.type === "github" && settings?.github) widget.config.username = settings.github;
    if (widget.type === "crypto" && settings?.coins) widget.config.coins = settings.coins;
    if (widget.type === "todo" && Array.isArray(todos)) {
      profile.data[widget.id] = {
        items: todos.map((t) => ({ id: t.id ?? uid("t"), text: String(t.text), done: Boolean(t.done) })),
      };
    }
  }
  return createState(profile);
}

/** Vérifie la forme d'un état (utilisé à l'import d'une sauvegarde). */
export function validateState(state) {
  if (!state || state.version !== STATE_VERSION || typeof state.profiles !== "object") return false;
  if (!state.profiles[state.activeProfile]) return false;
  return Object.values(state.profiles).every(
    (p) =>
      typeof p.id === "string" &&
      typeof p.name === "string" &&
      p.settings && typeof p.settings === "object" &&
      Array.isArray(p.widgets) &&
      p.widgets.every((w) => typeof w.id === "string" && typeof w.type === "string" && w.w > 0 && w.h > 0),
  );
}

export function moveItem(list, from, to) {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/** Largeur réelle d'un widget selon le nombre de colonnes disponibles (mobile = pleine largeur). */
export function spanFor(width, cols) {
  return cols <= 4 ? cols : Math.min(width, cols);
}

export function clampSize(w, h, size = {}, cols = 12) {
  return {
    w: clamp(w, size.minW ?? 2, Math.min(size.maxW ?? 12, cols)),
    h: clamp(h, size.minH ?? 1, size.maxH ?? 8),
  };
}
