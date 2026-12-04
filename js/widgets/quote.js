import { h, icon } from "../ui/dom.js";

// Phrases originales écrites pour ce projet.
const LINES = [
  "Commence petit. Mais commence aujourd'hui.",
  "Le code parfait n'existe pas. Le code livré, si.",
  "Un commit par jour vaut mieux qu'un grand projet jamais lancé.",
  "Tous les experts ont un jour écrit leur premier Hello World.",
  "Ce qui est difficile aujourd'hui sera ta routine demain.",
  "Fais-le mal d'abord. Tu le feras bien ensuite.",
  "La motivation lance la machine, l'habitude la fait tourner.",
  "Un bug, c'est juste une question que ton code te pose.",
  "Avance à ton rythme, mais avance.",
  "Ton futur toi te remerciera pour l'effort d'aujourd'hui.",
  "Ferme les onglets inutiles. Dans ton navigateur et dans ta tête.",
  "Personne ne voit les heures de travail, tout le monde voit le résultat.",
  "Une tâche à la fois. C'est déjà beaucoup.",
  "Lire la doc, c'est déjà coder.",
  "Le meilleur moment pour refactoriser, c'est quand tu comprends enfin ton code.",
  "Les petites victoires construisent les grandes.",
  "Si c'est répétitif, automatise-le.",
  "Une pause n'est pas une défaite, c'est une recharge.",
  "La curiosité est le meilleur des tutoriels.",
  "Tu n'as pas besoin d'aller vite, juste de ne pas t'arrêter.",
  "Écris le code que tu aimerais relire dans six mois.",
  "Chaque erreur corrigée est une compétence gagnée.",
  "La discipline, c'est choisir ce que tu veux le plus plutôt que ce que tu veux maintenant.",
  "Le doute est normal. Le projet fini le fera taire.",
  "Construis des choses. C'est comme ça qu'on apprend.",
  "Un bon dashboard ne fait pas le travail, mais il donne envie de s'y mettre.",
];

export default {
  type: "quote",
  name: "Inspiration",
  icon: "lightbulb",
  description: "Une phrase pour bien démarrer la journée.",
  size: { w: 4, h: 2, minW: 3, minH: 2 },
  defaults: {},
  settings: [],

  render(ctx) {
    const day = Math.floor(Date.now() / 86_400_000);
    let index = day % LINES.length;
    const text = h("blockquote.quote-text");
    const show = () => {
      text.classList.remove("in");
      void text.offsetWidth;
      text.textContent = LINES[index];
      text.classList.add("in");
    };
    ctx.body.append(h("div.quote",
      h("span.quote-mark", "“"),
      text,
      h("button.icon-btn.quote-next", {
        "aria-label": "Une autre",
        title: "Une autre",
        onClick: () => {
          index = (index + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
          show();
        },
      }, icon("refresh", 15))));
    show();
  },
};
