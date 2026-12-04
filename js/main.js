// Point d'entrée : crée le store, branche la grille, la barre du haut et les raccourcis.

import { SEARCH_ENGINES, THEMES } from "./core/defaults.js";
import { createGrid } from "./core/grid.js";
import { createWidget, migrateV1 } from "./core/model.js";
import { registry, widgetList } from "./core/registry.js";
import { createStore } from "./core/store.js";
import { applyAppearance, onSystemThemeChange, resolveMode } from "./core/theme.js";
import { openSearch } from "./lib/search.js";
import { lockProfile, needsPicker, openAccountMenu, requestSwitch, showProfilePicker } from "./ui/account.js";
import { exportData } from "./ui/data.js";
import { $, glyph, hasIcon, isTyping } from "./ui/dom.js";
import { openGallery } from "./ui/gallery.js";
import { runOnboarding } from "./ui/onboarding.js";
import { closeTopOverlay, hasOverlay } from "./ui/overlay.js";
import { openPalette } from "./ui/palette.js";
import { openSettings } from "./ui/settings.js";
import { toast } from "./ui/toast.js";
import { toggleZen } from "./ui/zen.js";

const store = createStore(localStorage);

// Reprise automatique des données de la v1 du dashboard.
let migrated = false;
if (!store.state) {
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(`dashboard:${key}`));
    } catch {
      return null;
    }
  };
  const state = migrateV1(read, registry);
  if (state) {
    store.set(state);
    ["settings", "todos", "theme"].forEach((key) => localStorage.removeItem(`dashboard:${key}`));
    migrated = true;
  }
}

// Les avatars étaient des emojis avant de devenir des icônes : on convertit les anciens profils.
const EMOJI_AVATARS = {
  "🚀": "rocket", "⚡": "zap", "🔥": "flame", "🌙": "moon", "☕": "coffee", "🎧": "music", "🎮": "gamepad",
  "💎": "diamond", "🍀": "leaf", "🌸": "heart", "🧠": "lightbulb", "👾": "ghost",
};
if (store.state) {
  const legacy = Object.values(store.state.profiles).filter((p) => !hasIcon(p.avatar));
  for (const p of legacy) p.avatar = EMOJI_AVATARS[p.avatar] ?? "user";
  if (legacy.length) store.save();
}

const app = {
  store,
  registry,
  toast,
  openGallery: () => openGallery(app),
  openSettings: (tab) => openSettings(app, tab),
  showPicker: () => showProfilePicker(app),
  requestSwitch: (id) => requestSwitch(app, id),
  lock: () => lockProfile(app),

  isEditing: () => document.body.classList.contains("editing"),
  setEditing(on) {
    document.body.classList.toggle("editing", on);
    const button = $("#edit-toggle");
    button.classList.toggle("active", on);
    button.setAttribute("aria-pressed", String(on));
  },
  toggleEditing: () => app.setEditing(!app.isEditing()),

  addWidget(type) {
    const def = registry.get(type);
    const widget = createWidget(def);
    store.update("layout", (p) => p.widgets.push(widget));
    app.grid.reveal(widget.id);
    toast(`${def.name} ajouté`, { icon: def.icon });
  },

  switchProfile(id) {
    store.state.activeProfile = id;
    store.save(true);
    store.emit("reset");
    const p = store.profile;
    toast(`Bienvenue, ${p.name}`, { icon: p.avatar });
  },

  applyTheme(key) {
    store.update("appearance", (p) => Object.assign(p.settings, THEMES[key].settings));
    toast(`Thème ${THEMES[key].name}`, { icon: "palette" });
  },

  toggleMode() {
    const next = resolveMode(store.settings.mode) === "dark" ? "light" : "dark";
    store.update("appearance", (p) => (p.settings.mode = next));
  },
};

app.grid = createGrid($("#grid"), app);

function renderTopbar() {
  const profile = store.profile;
  if (!profile) return;
  const avatar = $("#avatar-btn");
  avatar.replaceChildren(glyph(profile.avatar, 18, "user"));
  avatar.style.setProperty("--avatar", profile.color);
  avatar.title = `${profile.name} : profil et comptes`;
  const engine = SEARCH_ENGINES[store.settings.searchEngine] ?? SEARCH_ENGINES.google;
  $("#palette-hint").textContent = `Rechercher ou lancer une commande…`;
  $("#palette-btn").title = `Palette de commandes (Ctrl K), recherche ${engine.name}`;
  const dark = resolveMode(store.settings.mode) === "dark";
  $("#mode-toggle").replaceChildren(...$(dark ? "#tpl-sun" : "#tpl-moon").content.cloneNode(true).childNodes);
}

function refreshAppearance() {
  if (!store.profile) return;
  applyAppearance(store.settings);
  renderTopbar();
}

store.on("appearance", refreshAppearance);
store.on("settings", renderTopbar);
store.on("profile", renderTopbar);
store.on("reset", refreshAppearance);
onSystemThemeChange(() => store.settings?.mode === "auto" && refreshAppearance());

function commands() {
  const editing = app.isEditing();
  const others = Object.values(store.state.profiles).filter((p) => p.id !== store.profile.id);
  return [
    { label: "Ajouter un widget…", icon: "plus", hint: "A", keywords: "nouveau", run: app.openGallery },
    { label: editing ? "Quitter le mode édition" : "Mode édition", icon: "grid", hint: "E", keywords: "déplacer redimensionner", run: app.toggleEditing },
    { label: "Mode zen", icon: "zen", hint: "Z", keywords: "focus plein écran", run: () => toggleZen(app) },
    { label: "Paramètres", icon: "sliders", hint: ",", keywords: "réglages options", run: () => app.openSettings() },
    { label: "Basculer clair / sombre", icon: "moon", hint: "T", keywords: "thème mode", run: app.toggleMode },
    { label: "Mon profil", icon: "user", keywords: "compte avatar nom pin", run: () => app.openSettings("account") },
    { label: "Changer de modèle de disposition", icon: "grid", keywords: "template layout", run: () => app.openSettings("layout") },
    { label: "Exporter mes données", icon: "download", keywords: "sauvegarde backup", run: () => exportData(app) },
    { label: "Raccourcis clavier", icon: "keyboard", hint: "?", keywords: "aide", run: () => app.openSettings("shortcuts") },
    ...widgetList.map((def) => ({ label: `Ajouter : ${def.name}`, icon: def.icon, group: "Widget", keywords: def.description, run: () => app.addWidget(def.type) })),
    ...Object.entries(THEMES).map(([key, t]) => ({ label: `Thème ${t.name}`, icon: "palette", group: "Thème", run: () => app.applyTheme(key) })),
    ...others.map((p) => ({ label: `Passer au profil ${p.name}`, icon: p.avatar, group: "Profil", run: () => app.requestSwitch(p.id) })),
    store.profile.pin ? { label: "Verrouiller le profil", icon: "lock", run: app.lock } : null,
  ].filter(Boolean);
}

function openCommandPalette() {
  const engine = SEARCH_ENGINES[store.settings.searchEngine] ?? SEARCH_ENGINES.google;
  openPalette(commands, { engineName: engine.name, onWebSearch: (q) => openSearch(q, store.settings) });
}

function bindUi() {
  $("#palette-btn").addEventListener("click", openCommandPalette);
  $("#edit-toggle").addEventListener("click", app.toggleEditing);
  $("#add-btn").addEventListener("click", app.openGallery);
  $("#zen-btn").addEventListener("click", () => toggleZen(app));
  $("#mode-toggle").addEventListener("click", app.toggleMode);
  $("#settings-btn").addEventListener("click", () => app.openSettings());
  $("#avatar-btn").addEventListener("click", (e) => openAccountMenu(app, e.currentTarget));
  $("#edit-add").addEventListener("click", app.openGallery);
  $("#edit-done").addEventListener("click", () => app.setEditing(false));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    if (e.key === "Escape") {
      if (closeTopOverlay()) return;
      if (app.isEditing()) app.setEditing(false);
      return;
    }
    const blocked = isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || hasOverlay() || document.querySelector(".picker, .onboarding");
    if (blocked) return;
    const actions = {
      "/": openCommandPalette,
      e: app.toggleEditing,
      a: app.openGallery,
      z: () => toggleZen(app),
      ",": () => app.openSettings(),
      t: app.toggleMode,
      "?": () => app.openSettings("shortcuts"),
    };
    const action = actions[e.key.toLowerCase()];
    if (!action) return;
    e.preventDefault();
    action();
  });

  window.addEventListener("pagehide", () => store.save(true));
}

async function boot() {
  bindUi();
  if (!store.state) {
    await runOnboarding(app);
  } else {
    applyAppearance(store.settings);
    if (needsPicker(store)) await showProfilePicker(app);
  }
  refreshAppearance();
  app.grid.render();
  document.body.classList.add("ready");
  if (migrated) toast("Ton ancien dashboard a été importé", { icon: "sparkles" });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

boot();
