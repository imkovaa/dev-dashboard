// Données de configuration : thèmes, modèles de disposition, réglages par défaut.

export const DEFAULT_SETTINGS = {
  mode: "dark",
  accent: "#7c5cff",
  wallpaper: "aurora",
  wallpaperImage: "",
  blur: 18,
  radius: 20,
  density: "comfortable",
  font: "system",
  motion: true,
  clock24: true,
  showSeconds: false,
  units: "metric",
  currency: "eur",
  searchEngine: "google",
  searchNewTab: false,
};

export const THEMES = {
  minuit: { name: "Minuit", settings: { mode: "dark", accent: "#7c5cff", wallpaper: "aurora" } },
  ocean: { name: "Océan", settings: { mode: "dark", accent: "#22b8cf", wallpaper: "aurora" } },
  boreale: { name: "Boréale", settings: { mode: "dark", accent: "#2ee6a6", wallpaper: "aurora" } },
  neon: { name: "Néon", settings: { mode: "dark", accent: "#f72585", wallpaper: "mesh" } },
  braise: { name: "Braise", settings: { mode: "dark", accent: "#ff7a45", wallpaper: "mesh" } },
  sakura: { name: "Sakura", settings: { mode: "light", accent: "#ec4899", wallpaper: "mesh" } },
  lagon: { name: "Lagon", settings: { mode: "light", accent: "#0ea5e9", wallpaper: "gradient" } },
  papier: { name: "Papier", settings: { mode: "light", accent: "#4f46e5", wallpaper: "solid" } },
};

export const ACCENTS = [
  "#7c5cff", "#4f46e5", "#3b82f6", "#22b8cf", "#14b8a6", "#2ee6a6",
  "#84cc16", "#f59e0b", "#ff7a45", "#ef4444", "#f72585", "#ec4899",
];

export const AVATARS = [
  "rocket", "zap", "flame", "heart", "star", "code", "music", "gamepad",
  "coffee", "leaf", "diamond", "ghost", "mountain", "anchor", "camera", "book",
  "target", "briefcase", "globe", "moon", "sun", "lightbulb", "dumbbell", "plane",
];

export const SEARCH_ENGINES = {
  google: { name: "Google", url: "https://www.google.com/search?q=" },
  duckduckgo: { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  bing: { name: "Bing", url: "https://www.bing.com/search?q=" },
  brave: { name: "Brave", url: "https://search.brave.com/search?q=" },
  ecosia: { name: "Ecosia", url: "https://www.ecosia.org/search?q=" },
};

export const CURRENCIES = [
  { value: "eur", label: "Euro (€)" },
  { value: "usd", label: "Dollar US ($)" },
  { value: "gbp", label: "Livre sterling (£)" },
  { value: "chf", label: "Franc suisse (CHF)" },
  { value: "cad", label: "Dollar canadien (CA$)" },
  { value: "jpy", label: "Yen (¥)" },
];

export const TEMPLATES = {
  dev: {
    name: "Dev",
    icon: "code",
    description: "GitHub, Hacker News, crypto, météo et tâches.",
    widgets: [
      { type: "hero", w: 8, h: 2 },
      { type: "clock", w: 4, h: 2 },
      { type: "github", w: 8, h: 5 },
      { type: "weather", w: 4, h: 3 },
      { type: "links", w: 4, h: 2 },
      { type: "crypto", w: 4, h: 4 },
      { type: "hackernews", w: 4, h: 4 },
      { type: "todo", w: 4, h: 4 },
    ],
  },
  productivite: {
    name: "Productivité",
    icon: "target",
    description: "Pomodoro, tâches, habitudes, notes et calendrier.",
    widgets: [
      { type: "hero", w: 8, h: 2 },
      { type: "quote", w: 4, h: 2 },
      { type: "todo", w: 4, h: 4 },
      { type: "pomodoro", w: 4, h: 4 },
      { type: "calendar", w: 4, h: 4 },
      { type: "notes", w: 6, h: 3 },
      { type: "habits", w: 6, h: 3 },
      { type: "countdown", w: 6, h: 2 },
      { type: "links", w: 6, h: 2 },
    ],
  },
  minimal: {
    name: "Minimal",
    icon: "leaf",
    description: "L'essentiel : heure, météo, tâches et favoris.",
    widgets: [
      { type: "hero", w: 12, h: 2 },
      { type: "weather", w: 4, h: 3 },
      { type: "clock", w: 4, h: 3, config: { style: "analog" } },
      { type: "todo", w: 4, h: 3 },
      { type: "links", w: 12, h: 2 },
    ],
  },
};

export const SHORTCUTS = [
  ["Ctrl K", "Palette de commandes"],
  ["/", "Palette de commandes"],
  ["E", "Activer / quitter le mode édition"],
  ["A", "Ajouter un widget"],
  ["Z", "Mode zen"],
  [",", "Paramètres"],
  ["T", "Basculer clair / sombre"],
  ["?", "Afficher les raccourcis"],
  ["Échap", "Fermer / quitter"],
  ["← →", "Déplacer un widget (focus sur sa poignée)"],
];
