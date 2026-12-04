// Profils locaux : choix « Qui est là ? », code PIN, création, édition, suppression.
// Tout reste dans le navigateur : il n'y a pas de serveur ni de vrai compte en ligne.

import { ACCENTS, AVATARS, TEMPLATES } from "../core/defaults.js";
import { createProfile } from "../core/model.js";
import { glyph, h, icon } from "./dom.js";
import { field, section, toggle } from "./form.js";
import { openMenu } from "./menu.js";
import { confirmDialog, openModal } from "./modal.js";

const UNLOCK_KEY = "dashboard:unlocked";

async function hashPin(pin, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function checkPin(profile, pin) {
  return profile.pin && (await hashPin(pin, profile.pin.salt)) === profile.pin.hash;
}

function isUnlocked(profile) {
  return !profile.pin || sessionStorage.getItem(`${UNLOCK_KEY}:${profile.id}`) === "1";
}

function markUnlocked(profile) {
  sessionStorage.setItem(`${UNLOCK_KEY}:${profile.id}`, "1");
}

export function needsPicker(store) {
  const { state, profile } = store;
  const several = Object.keys(state.profiles).length > 1;
  return (several && state.askProfileOnStart && !sessionStorage.getItem(`${UNLOCK_KEY}:chosen`)) || !isUnlocked(profile);
}

function avatarBubble(profile, size = "") {
  return h("span.avatar", { class: size, style: { "--avatar": profile.color } }, glyph(profile.avatar, { lg: 30, xl: 44 }[size] ?? 18, "user"));
}

/** Saisie d'un code PIN à 4 chiffres. Résout true si correct, false si annulé. */
function pinPad(profile, container) {
  return new Promise((resolve) => {
    const dots = h("div.pin-dots", Array.from({ length: 4 }, () => h("span")));
    const input = h("input.pin-input", {
      type: "password", inputMode: "numeric", maxLength: 4, autocomplete: "off", "aria-label": `Code PIN de ${profile.name}`,
    });
    const pad = h("div.pin", h("p", `Code PIN de ${profile.name}`), dots, input,
      h("button.link-btn", { onClick: () => { pad.remove(); resolve(false); } }, "Annuler"));
    container.append(pad);
    input.focus();
    pad.addEventListener("click", () => input.focus());

    input.addEventListener("input", async () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 4);
      [...dots.children].forEach((d, i) => d.classList.toggle("on", i < input.value.length));
      if (input.value.length < 4) return;
      if (await checkPin(profile, input.value)) {
        markUnlocked(profile);
        pad.remove();
        resolve(true);
      } else {
        pad.classList.remove("shake");
        void pad.offsetWidth;
        pad.classList.add("shake");
        input.value = "";
        [...dots.children].forEach((d) => d.classList.remove("on"));
      }
    });
  });
}

/** Écran plein « Qui est là ? ». Résout quand un profil est choisi (et déverrouillé). */
export function showProfilePicker(app) {
  return new Promise((resolve) => {
    const screen = h("div.picker", { role: "dialog", "aria-label": "Choisir un profil" });
    const list = h("div.picker-list");

    function draw() {
      list.replaceChildren(...Object.values(app.store.state.profiles).map((profile) =>
        h("button.picker-profile", {
          onClick: async () => {
            if (!isUnlocked(profile)) {
              list.classList.add("dim");
              const ok = await pinPad(profile, screen);
              list.classList.remove("dim");
              if (!ok) return;
            }
            sessionStorage.setItem(`${UNLOCK_KEY}:chosen`, "1");
            screen.classList.add("closing");
            setTimeout(() => screen.remove(), 350);
            if (app.store.state.activeProfile !== profile.id) app.switchProfile(profile.id);
            resolve();
          },
        },
        avatarBubble(profile, "xl"),
        h("span.picker-name", profile.name, profile.pin ? icon("lock", 13) : null))),
      h("button.picker-profile.add", { onClick: () => openNewProfile(app, () => { draw(); }) },
        h("span.avatar.xl.add", icon("plus", 34)), h("span.picker-name", "Ajouter")));
    }

    screen.append(h("div.picker-inner", h("h1", "Qui est là ?"), list));
    document.body.append(screen);
    draw();
  });
}

export function openNewProfile(app, onCreated) {
  const draft = { name: "", avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)], color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)], template: "minimal" };
  const preview = h("div.profile-preview");
  const drawPreview = () => preview.replaceChildren(avatarBubble(draft, "lg"), h("strong", draft.name || "Nouveau profil"));

  const create = () => {
    const name = draft.name.trim();
    if (!name) {
      app.toast("Donne un nom au profil", { icon: "pencil" });
      return;
    }
    const current = app.store.settings;
    const profile = createProfile({ ...draft, name, settings: { mode: current.mode, accent: draft.color, wallpaper: current.wallpaper } }, app.registry);
    app.store.state.profiles[profile.id] = profile;
    app.store.save(true);
    modal.close();
    app.toast(`Profil ${name} créé`, { icon: draft.avatar });
    onCreated?.(profile);
  };

  const modal = openModal({
    title: "Nouveau profil",
    body: h("form.form", { onSubmit: (e) => { e.preventDefault(); create(); } },
      preview,
      field({ label: "Nom", type: "text", placeholder: "Ex : Travail, Perso, Ayden…", maxLength: 24 }, "", (v) => { draft.name = v; drawPreview(); }),
      section("Avatar", avatarPicker(draft.avatar, (v) => { draft.avatar = v; drawPreview(); })),
      section("Couleur", colorPicker(draft.color, (v) => { draft.color = v; drawPreview(); })),
      section("Modèle de départ", templatePicker(draft.template, (v) => (draft.template = v))),
      h("button", { type: "submit", hidden: true })),
    footer: [
      h("button.btn.btn-ghost", { onClick: () => modal.close() }, "Annuler"),
      h("button.btn.btn-primary", { onClick: create }, "Créer le profil"),
    ],
  });
  drawPreview();
}

export function avatarPicker(value, onChange) {
  const grid = h("div.avatar-grid");
  for (const name of AVATARS) {
    grid.append(h("button.avatar-option", {
      type: "button",
      class: name === value ? "active" : "",
      "aria-label": `Avatar ${name}`,
      onClick: (e) => {
        for (const b of grid.children) b.classList.toggle("active", b === e.currentTarget);
        onChange(name);
      },
    }, icon(name, 20)));
  }
  return grid;
}

export function colorPicker(value, onChange) {
  const wrap = h("div.swatches");
  const select = (color, button) => {
    for (const b of wrap.querySelectorAll(".swatch")) b.classList.toggle("active", b === button);
    onChange(color);
  };
  for (const color of ACCENTS) {
    const button = h("button.swatch", {
      type: "button", class: color === value ? "active" : "", style: { "--c": color }, "aria-label": `Couleur ${color}`,
      onClick: () => select(color, button),
    });
    wrap.append(button);
  }
  const custom = h("label.swatch.custom", { title: "Couleur personnalisée", class: ACCENTS.includes(value) ? "" : "active" },
    h("input", { type: "color", value, onInput: (e) => select(e.target.value, custom) }));
  wrap.append(custom);
  return wrap;
}

export function templatePicker(value, onChange) {
  const wrap = h("div.template-grid");
  for (const [key, t] of Object.entries(TEMPLATES)) {
    wrap.append(h("button.template-card", {
      type: "button",
      class: key === value ? "active" : "",
      onClick: (e) => {
        for (const b of wrap.children) b.classList.toggle("active", b === e.currentTarget);
        onChange(key);
      },
    }, h("span.template-icon", icon(t.icon, 22)), h("strong", t.name), h("span.muted.small", t.description)));
  }
  return wrap;
}

function pinSection(app, rerender) {
  const profile = app.store.profile;
  if (profile.pin) {
    return section("Code PIN",
      h("p.muted.small", "Un code est demandé à l'ouverture de ce profil."),
      h("div.row",
        h("button.btn", {
          onClick: async () => {
            const ok = await confirmDialog({ title: "Retirer le code PIN ?", message: "Le profil s'ouvrira sans code.", confirm: "Retirer" });
            if (!ok) return;
            app.store.update("profile", (p) => { p.pin = null; });
            app.toast("Code PIN retiré", { icon: "unlock" });
            rerender();
          },
        }, "Retirer le code"),
        h("button.btn", { onClick: () => app.lock() }, icon("lock", 15), "Verrouiller maintenant")));
  }
  const input = h("input.input", { type: "password", inputMode: "numeric", maxLength: 4, placeholder: "4 chiffres", "aria-label": "Nouveau code PIN" });
  return section("Code PIN",
    h("p.muted.small", "Protège l'accès à ce profil sur cet appareil. C'est un verrou de confort : les données restent stockées dans le navigateur."),
    h("form.row", {
      onSubmit: async (e) => {
        e.preventDefault();
        if (!/^\d{4}$/.test(input.value)) {
          app.toast("Le code doit faire 4 chiffres", { icon: "alert" });
          return;
        }
        const salt = crypto.randomUUID();
        const hash = await hashPin(input.value, salt);
        app.store.update("profile", (p) => { p.pin = { salt, hash }; });
        markUnlocked(app.store.profile);
        app.toast("Code PIN activé", { icon: "lock" });
        rerender();
      },
    }, input, h("button.btn.btn-primary", { type: "submit" }, "Activer")));
}

/** Onglet « Profil » des paramètres. */
export function accountSection(app, rerender) {
  const { store } = app;
  const profile = store.profile;
  const setProfile = (patch) => store.update("profile", (p) => Object.assign(p, patch));
  const header = h("div.profile-header", avatarBubble(profile, "xl"),
    h("div", h("h3", profile.name), h("p.muted.small", `Profil créé le ${new Date(profile.createdAt).toLocaleDateString("fr-FR")}`)));

  const others = Object.values(store.state.profiles);
  return [
    header,
    section("Identité",
      field({ label: "Prénom ou pseudo", type: "text", maxLength: 24 }, profile.name, (v) => {
        if (!v) return;
        setProfile({ name: v });
        header.querySelector("h3").textContent = v;
      })),
    section("Avatar", avatarPicker(profile.avatar, (v) => { setProfile({ avatar: v }); rerender(); })),
    section("Couleur du profil", colorPicker(profile.color, (v) => { setProfile({ color: v }); header.querySelector(".avatar").style.setProperty("--avatar", v); })),
    pinSection(app, rerender),
    section("Tous les profils",
      h("div.profile-list", others.map((p) => h("div.profile-row",
        avatarBubble(p),
        h("span.profile-row-name", p.name, p.id === profile.id ? h("span.badge", "actif") : null, p.pin ? icon("lock", 13) : null),
        p.id !== profile.id ? h("button.btn.btn-sm", { onClick: () => app.requestSwitch(p.id) }, "Ouvrir") : null,
        others.length > 1
          ? h("button.icon-btn", {
              "aria-label": `Supprimer ${p.name}`,
              onClick: async () => {
                const ok = await confirmDialog({
                  title: `Supprimer le profil ${p.name} ?`,
                  message: "Ses widgets, tâches et notes seront définitivement effacés de ce navigateur.",
                  confirm: "Supprimer", danger: true,
                });
                if (!ok) return;
                delete store.state.profiles[p.id];
                if (store.state.activeProfile === p.id) app.switchProfile(Object.keys(store.state.profiles)[0]);
                else store.save(true);
                rerender();
              },
            }, icon("trash", 15))
          : null))),
      h("div.row",
        h("button.btn", { onClick: () => openNewProfile(app, () => rerender()) }, icon("plus", 15), "Nouveau profil"),
        others.length > 1 ? h("button.btn", { onClick: () => app.showPicker() }, icon("users", 15), "Changer de profil") : null),
      others.length > 1
        ? h("div.field.field-inline", h("div.field-label", "Demander le profil au démarrage"),
            toggle(store.state.askProfileOnStart, (v) => { store.state.askProfileOnStart = v; store.save(); }, "Demander le profil au démarrage"))
        : null),
  ];
}

export function openAccountMenu(app, anchor) {
  const profile = app.store.profile;
  const others = Object.values(app.store.state.profiles).filter((p) => p.id !== profile.id);
  openMenu(anchor, [
    { label: profile.name, icon: profile.avatar, onClick: () => app.openSettings("account") },
    "-",
    ...others.map((p) => ({ label: `Passer à ${p.name}`, icon: p.avatar, onClick: () => app.requestSwitch(p.id) })),
    { label: "Nouveau profil", icon: "plus", onClick: () => openNewProfile(app, (p) => app.requestSwitch(p.id)) },
    others.length ? { label: "Écran de choix du profil", icon: "users", onClick: () => app.showPicker() } : null,
    profile.pin ? { label: "Verrouiller", icon: "lock", onClick: () => app.lock() } : null,
    "-",
    { label: "Paramètres", icon: "sliders", hint: ",", onClick: () => app.openSettings() },
  ]);
}

/** Changer de profil en demandant le PIN si besoin. */
export async function requestSwitch(app, id) {
  const profile = app.store.state.profiles[id];
  if (!profile) return;
  if (!isUnlocked(profile)) {
    const host = h("div.pin-modal");
    const modal = openModal({ title: profile.name, className: "modal-sm", body: host });
    const ok = await pinPad(profile, host);
    modal.close();
    if (!ok) return;
  }
  app.switchProfile(id);
}

export function lockProfile(app) {
  sessionStorage.removeItem(`${UNLOCK_KEY}:${app.store.profile.id}`);
  sessionStorage.removeItem(`${UNLOCK_KEY}:chosen`);
  return showProfilePicker(app);
}
