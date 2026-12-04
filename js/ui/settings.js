// Panneau de paramètres latéral, en onglets. Chaque changement s'applique immédiatement.

import { CURRENCIES, SEARCH_ENGINES, SHORTCUTS, TEMPLATES, THEMES } from "../core/defaults.js";
import { widgetsFromTemplate } from "../core/model.js";
import { clearCache } from "../lib/cache.js";
import { accountSection, colorPicker, templatePicker } from "./account.js";
import { exportData, importData } from "./data.js";
import { h, icon } from "./dom.js";
import { field, range, section, segmented, toggle } from "./form.js";
import { confirmDialog, openModal } from "./modal.js";

const TABS = [
  ["appearance", "Apparence", "palette"],
  ["general", "Général", "sliders"],
  ["account", "Profil", "user"],
  ["layout", "Disposition", "grid"],
  ["data", "Données", "download"],
  ["shortcuts", "Raccourcis", "keyboard"],
  ["about", "À propos", "sparkles"],
];

const WALLPAPERS = [
  { value: "aurora", label: "Aurore" },
  { value: "mesh", label: "Maillage" },
  { value: "gradient", label: "Dégradé" },
  { value: "solid", label: "Uni" },
  { value: "image", label: "Image" },
];

function inline(label, control, hint) {
  return h("div.field.field-inline", h("div.field-label", label, hint ? h("small", hint) : null), control);
}

function themeCard(key, theme, settings, onPick) {
  const t = theme.settings;
  const active = t.accent === settings.accent && t.mode === settings.mode && t.wallpaper === settings.wallpaper;
  return h("button.theme-card", { class: active ? "active" : "", onClick: () => onPick(key) },
    h("span.theme-preview", { dataset: { mode: t.mode }, style: { "--c": t.accent } }, h("span"), h("span"), h("span")),
    h("span.theme-name", theme.name, active ? icon("check", 14) : null));
}

const SECTIONS = {
  appearance(app, rerender) {
    const s = app.store.settings;
    const set = (patch) => app.store.update("appearance", (p) => Object.assign(p.settings, patch));
    return [
      section("Thèmes", h("div.theme-grid", Object.entries(THEMES).map(([key, theme]) =>
        themeCard(key, theme, s, () => { set(theme.settings); rerender(); })))),
      section("Mode", segmented([
        { value: "dark", label: "Sombre", icon: "moon" }, { value: "light", label: "Clair", icon: "sun" }, { value: "auto", label: "Auto", icon: "monitor" },
      ], s.mode, (v) => set({ mode: v }))),
      section("Couleur d'accent", colorPicker(s.accent, (v) => set({ accent: v }))),
      section("Fond d'écran",
        segmented(WALLPAPERS, s.wallpaper, (v) => { set({ wallpaper: v }); rerender(); }),
        s.wallpaper === "image"
          ? field({ label: "Adresse de l'image", type: "url", placeholder: "https://images.unsplash.com/…", maxLength: 500 }, s.wallpaperImage, (v) => set({ wallpaperImage: v }))
          : null),
      section("Effet verre",
        h("div.field", h("div.field-label", "Flou"), range({ value: s.blur, min: 0, max: 40, unit: " px" }, (v) => set({ blur: v }))),
        h("div.field", h("div.field-label", "Arrondi des coins"), range({ value: s.radius, min: 4, max: 32, unit: " px" }, (v) => set({ radius: v })))),
      section("Mise en page",
        inline("Densité", segmented([{ value: "comfortable", label: "Aérée" }, { value: "compact", label: "Compacte" }], s.density, (v) => set({ density: v }))),
        inline("Police", segmented([
          { value: "system", label: "Système" }, { value: "rounded", label: "Arrondie" }, { value: "mono", label: "Mono" }, { value: "serif", label: "Serif" },
        ], s.font, (v) => set({ font: v }))),
        inline("Animations", toggle(s.motion, (v) => set({ motion: v }), "Animations"))),
    ];
  },

  general(app) {
    const s = app.store.settings;
    const set = (patch) => app.store.update("settings", (p) => Object.assign(p.settings, patch));
    return [
      section("Heure",
        inline("Format 24 h", toggle(s.clock24, (v) => set({ clock24: v }), "Format 24 h")),
        inline("Afficher les secondes", toggle(s.showSeconds, (v) => set({ showSeconds: v }), "Afficher les secondes"))),
      section("Unités",
        inline("Température", segmented([{ value: "metric", label: "°C · km/h" }, { value: "imperial", label: "°F · mph" }], s.units, (v) => set({ units: v }))),
        field({ label: "Devise (crypto)", type: "select", options: CURRENCIES }, s.currency, (v) => set({ currency: v }))),
      section("Recherche",
        field({ label: "Moteur de recherche", type: "select", options: Object.entries(SEARCH_ENGINES).map(([value, e]) => ({ value, label: e.name })) }, s.searchEngine, (v) => set({ searchEngine: v })),
        inline("Ouvrir dans un nouvel onglet", toggle(s.searchNewTab, (v) => set({ searchNewTab: v }), "Nouvel onglet"))),
    ];
  },

  account: accountSection,

  layout(app) {
    let choice = "dev";
    const count = app.store.profile.widgets.length;
    return [
      section("Modèles",
        h("p.muted.small", "Remplace la disposition actuelle par un modèle. Les tâches et notes des widgets retirés sont effacées."),
        templatePicker(choice, (v) => (choice = v)),
        h("div.row", h("button.btn.btn-primary", {
          onClick: async () => {
            const ok = await confirmDialog({
              title: `Appliquer le modèle ${TEMPLATES[choice].name} ?`,
              message: `Tes ${count} widget${count > 1 ? "s" : ""} actuels seront remplacés.`,
              confirm: "Appliquer",
            });
            if (!ok) return;
            app.store.update("layout", (p) => {
              p.widgets = widgetsFromTemplate(choice, app.registry);
              p.data = {};
            });
            app.toast(`Modèle ${TEMPLATES[choice].name} appliqué`, { icon: TEMPLATES[choice].icon });
          },
        }, "Appliquer le modèle"))),
      section("Widgets",
        h("p.muted.small", `${count} widget${count > 1 ? "s" : ""} sur ce profil. Astuce : en mode édition (touche E), glisse les widgets par leur en-tête et tire le coin pour les redimensionner.`),
        h("div.row",
          h("button.btn", { onClick: () => app.openGallery() }, icon("plus", 15), "Ajouter un widget"),
          h("button.btn", { onClick: () => app.setEditing(true) }, icon("grid", 15), "Mode édition"))),
    ];
  },

  data(app) {
    return [
      section("Sauvegarde",
        h("p.muted.small", "Tout est stocké dans ce navigateur. Exporte un fichier pour le garder ou le transférer sur un autre appareil."),
        h("div.row",
          h("button.btn", { onClick: () => exportData(app) }, icon("download", 15), "Exporter"),
          h("button.btn", { onClick: () => importData(app) }, icon("upload", 15), "Importer"))),
      section("Cache",
        h("p.muted.small", "Les réponses des APIs (météo, crypto, GitHub…) sont gardées quelques minutes pour aller plus vite."),
        h("button.btn", {
          onClick: () => {
            clearCache();
            app.grid.rerenderAll();
            app.toast("Cache vidé, données rechargées", { icon: "refresh" });
          },
        }, icon("refresh", 15), "Vider le cache")),
      section("Zone dangereuse",
        h("button.btn.btn-danger", {
          onClick: async () => {
            const ok = await confirmDialog({
              title: "Tout effacer ?",
              message: "Tous les profils, widgets, tâches et notes seront supprimés de ce navigateur. Exporte une sauvegarde avant si tu veux les garder.",
              confirm: "Tout effacer", danger: true,
            });
            if (!ok) return;
            app.store.clear();
            clearCache();
            sessionStorage.clear();
            location.reload();
          },
        }, icon("trash", 15), "Tout effacer")),
    ];
  },

  shortcuts() {
    return [section(null, h("div.shortcuts", SHORTCUTS.map(([keys, label]) =>
      h("div.shortcut", h("span", label), h("span.keys", keys.split(" ").map((k) => h("kbd", k)))))))];
  },

  about() {
    return [section(null,
      h("div.about",
        h("div.brand-mark.big"),
        h("h3", "Dev Dashboard"),
        h("p.muted", "Un tableau de bord personnel en JavaScript pur : aucun framework, aucune dépendance, aucun build."),
        h("ul.about-list",
          h("li", "15 widgets, déplaçables et redimensionnables"),
          h("li", "Profils locaux avec code PIN"),
          h("li", "Thèmes, fonds animés, effet verre"),
          h("li", "Palette de commandes et raccourcis clavier"),
          h("li", "Installable comme une app (PWA), fonctionne hors ligne")),
        h("p.muted.small", "Données : Open-Meteo, CoinGecko, GitHub, Hacker News, Frankfurter (BCE).")))];
  },
};

export function openSettings(app, tab = "appearance") {
  const nav = h("nav.settings-nav", { role: "tablist" });
  const content = h("div.settings-content", { role: "tabpanel" });
  let current = tab;

  function show(key) {
    current = key;
    for (const b of nav.children) {
      b.classList.toggle("active", b.dataset.tab === key);
      b.setAttribute("aria-selected", String(b.dataset.tab === key));
    }
    content.replaceChildren(...SECTIONS[key](app, () => show(current)));
  }

  for (const [key, label, iconName] of TABS) {
    nav.append(h("button.settings-tab", { role: "tab", dataset: { tab: key }, onClick: () => show(key) }, icon(iconName, 16), h("span", label)));
  }

  const modal = openModal({
    title: "Paramètres",
    className: "modal-side",
    body: h("div.settings", nav, content),
  });
  show(tab);
  return modal;
}
