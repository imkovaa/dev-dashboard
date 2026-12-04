// Premier lancement : prénom, avatar, ambiance, modèle. Puis confettis.

import { AVATARS, DEFAULT_SETTINGS, THEMES } from "../core/defaults.js";
import { createProfile, createState } from "../core/model.js";
import { applyAppearance } from "../core/theme.js";
import { avatarPicker, templatePicker } from "./account.js";
import { confetti } from "./confetti.js";
import { h, icon } from "./dom.js";

export function runOnboarding(app) {
  return new Promise((resolve) => {
    const draft = { name: "", avatar: AVATARS[0], theme: "minuit", template: "dev" };
    let step = 0;

    const content = h("div.onb-content");
    const dots = h("div.onb-dots");
    const back = h("button.btn.btn-ghost", { onClick: () => go(step - 1) }, icon("left", 16), "Retour");
    const next = h("button.btn.btn-primary.btn-lg");
    const screen = h("div.onboarding", { role: "dialog", "aria-label": "Bienvenue" },
      h("div.onb-card", dots, content, h("div.onb-actions", back, next)));
    document.body.append(screen);

    const preview = () => applyAppearance({ ...DEFAULT_SETTINGS, ...THEMES[draft.theme].settings });

    const steps = [
      {
        cta: "C'est parti",
        render: () => [
          h("div.brand-mark.huge"),
          h("h1.onb-title", "Bienvenue sur ton ", h("span.gradient-text", "dashboard")),
          h("p.onb-text", "Météo, tâches, GitHub, crypto, pomodoro… tout ce qui compte, sur une seule page que tu arranges comme tu veux."),
        ],
      },
      {
        cta: "Suivant",
        valid: () => draft.name.trim().length > 0,
        render: () => {
          const input = h("input.input.input-lg", {
            value: draft.name, placeholder: "Ton prénom ou pseudo", maxLength: 24, autofocus: true, "aria-label": "Prénom",
            onInput: (e) => { draft.name = e.target.value; refreshNext(); },
            onKeydown: (e) => { if (e.key === "Enter" && draft.name.trim()) go(step + 1); },
          });
          setTimeout(() => input.focus(), 50);
          return [
            h("h2.onb-title", "Comment tu t'appelles ?"),
            input,
            h("p.onb-label", "Choisis ton avatar"),
            avatarPicker(draft.avatar, (v) => (draft.avatar = v)),
          ];
        },
      },
      {
        cta: "Suivant",
        render: () => [
          h("h2.onb-title", "Choisis ton ambiance"),
          h("p.onb-text", "Tu pourras tout changer plus tard dans les paramètres."),
          h("div.theme-grid.onb-themes", Object.entries(THEMES).map(([key, theme]) =>
            h("button.theme-card", {
              class: key === draft.theme ? "active" : "",
              onClick: (e) => {
                draft.theme = key;
                for (const b of e.currentTarget.parentElement.children) b.classList.toggle("active", b === e.currentTarget);
                preview();
              },
            },
            h("span.theme-preview", { dataset: { mode: theme.settings.mode }, style: { "--c": theme.settings.accent } }, h("span"), h("span"), h("span")),
            h("span.theme-name", theme.name)))),
        ],
      },
      {
        cta: "Créer mon dashboard",
        render: () => [
          h("h2.onb-title", "Par quoi on commence ?"),
          h("p.onb-text", "Un point de départ. Tu ajoutes, déplaces et supprimes les widgets ensuite."),
          templatePicker(draft.template, (v) => (draft.template = v)),
        ],
      },
    ];

    function refreshNext() {
      next.disabled = steps[step].valid ? !steps[step].valid() : false;
    }

    function go(index) {
      if (index < 0) return;
      if (index >= steps.length) return finish();
      step = index;
      content.classList.remove("in");
      void content.offsetWidth;
      content.replaceChildren(...steps[step].render());
      content.classList.add("in");
      next.replaceChildren(steps[step].cta, icon("right", 16));
      back.style.visibility = step === 0 ? "hidden" : "visible";
      dots.replaceChildren(...steps.map((_, i) => h("span", { class: i === step ? "on" : i < step ? "done" : "" })));
      refreshNext();
    }

    function finish() {
      const theme = THEMES[draft.theme].settings;
      const profile = createProfile({
        name: draft.name.trim(), avatar: draft.avatar, color: theme.accent, template: draft.template, settings: theme,
      }, app.registry);
      app.store.set(createState(profile));
      sessionStorage.setItem("dashboard:unlocked:chosen", "1");
      screen.classList.add("closing");
      setTimeout(() => screen.remove(), 400);
      confetti([theme.accent, "#ffffff", "#fbbf24", "#22b8cf", "#f72585"]);
      resolve();
    }

    next.addEventListener("click", () => go(step + 1));
    preview();
    go(0);
  });
}
