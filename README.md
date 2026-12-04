# Dev Dashboard

![Deploy](https://github.com/<ton-pseudo>/dev-dashboard/actions/workflows/deploy.yml/badge.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)
![Zero deps](https://img.shields.io/badge/dépendances-0-brightgreen)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)

Un tableau de bord personnel **entièrement personnalisable**, en **JavaScript pur** : aucun framework, aucune dépendance, aucun build. Widgets déplaçables et redimensionnables, thèmes, profils avec code PIN, palette de commandes, installable comme une app.

**Démo : https://&lt;ton-pseudo&gt;.github.io/dev-dashboard/**

<!-- Ajoute une capture : ![Aperçu](docs/screenshot.png) -->

## Fonctionnalités

### 15 widgets
| | | |
|---|---|---|
| Accueil + recherche web | Horloge (numérique / analogique, fuseaux) | Météo + courbe 24 h |
| Tâches (filtres, édition) | Pomodoro (survit au rechargement) | Notes (sauvegarde auto) |
| Favoris avec icônes | Habitudes + séries | Calendrier |
| Compte à rebours | Inspiration | GitHub (langages, repos, activité) |
| Crypto + tendance 7 j | Hacker News | Convertisseur de devises |

Chaque widget a ses propres paramètres, peut être dupliqué, et existe en plusieurs exemplaires.

### Disposition libre
- **Glisser-déposer** les widgets (souris ou tactile), avec animations FLIP
- **Redimensionner** en tirant le coin, la grille de 12 colonnes s'aligne toute seule
- **Clavier** : flèches sur la poignée d'un widget pour le déplacer
- 3 **modèles** de départ (Dev, Productivité, Minimal)
- Suppression avec **Annuler**

### Apparence
- 8 thèmes, mode clair / sombre / auto
- Couleur d'accent libre (les couleurs secondaires en sont dérivées)
- Fonds : aurore animée, maillage, dégradé, uni ou image perso
- Effet verre (flou réglable), arrondi, densité, police
- Respecte `prefers-reduced-motion`, animations désactivables

### Profils
- Plusieurs profils sur le même navigateur, écran « Qui est là ? »
- Code PIN optionnel (haché en SHA-256 avec sel, via Web Crypto)
- Chaque profil a ses widgets, ses réglages et ses données
- Export / import de toutes les données en JSON

> Les profils sont **locaux** : il n'y a pas de serveur. Le PIN est un verrou de confort, les données restent dans le navigateur.

### Productivité
- **Palette de commandes** (`Ctrl K`) avec recherche floue
- Raccourcis : `E` édition, `A` ajouter, `Z` zen, `T` thème, `,` paramètres, `?` aide
- **Mode zen** : une grande horloge, rien d'autre
- **PWA** : installable et utilisable hors ligne

## Architecture

```
js/
├── main.js              # assemblage, barre du haut, raccourcis
├── core/
│   ├── store.js         # état + persistance + événements par sujet
│   ├── model.js         # logique pure : profils, migration, validation, grille
│   ├── grid.js          # rendu, glisser-déposer, redimensionnement, FLIP
│   ├── registry.js      # catalogue des widgets
│   ├── theme.js         # réglages → variables CSS
│   └── defaults.js      # thèmes, modèles, valeurs par défaut
├── widgets/             # un fichier par widget, même interface
├── ui/                  # modales, menus, palette, paramètres, profils, onboarding
└── lib/                 # utilitaires purs, appels API, cache
```

**Un widget = un objet** `{ type, name, icon, size, defaults, settings, render(ctx) }`. La grille lui fournit un `ctx` (config, données persistées, minuteries auto-nettoyées, `AbortSignal`). Ajouter un widget, c'est créer un fichier et l'enregistrer dans `registry.js`. Le panneau de paramètres est généré à partir du schéma `settings`.

**Points techniques :**
- **Store à sujets** (`layout`, `widget`, `appearance`…) : changer la couleur ne recharge pas les widgets, changer d'unité ne touche pas au thème.
- **Cache avec durée de vie** sur les APIs : ça reste sous le quota GitHub de 60 requêtes/heure.
- **Sécurité** : tout le texte passe par des nœuds texte (`h()`), les URLs sont validées (pas de `javascript:`), les liens externes ont `rel="noopener"`.
- **Migration** : les données de la v1 sont reprises automatiquement.

## Lancer en local

Les modules ES ne marchent pas en `file://`, il faut un petit serveur :

```bash
npm start            # ou : python -m http.server
```

## Tests

```bash
npm test
```

31 tests avec le test runner natif de Node : modèle de données, migration, validation, store, grille, dates et fuseaux, recherche floue, sparklines, sécurité des URLs.

## Déploiement

1. Push sur `main`.
2. Dans le repo GitHub : **Settings → Pages → Source : GitHub Actions**.
3. Le workflow lance les tests puis publie le site.

## Données

[Open-Meteo](https://open-meteo.com) · [CoinGecko](https://www.coingecko.com/en/api) · [GitHub REST API](https://docs.github.com/rest) · [Hacker News API](https://github.com/HackerNews/API) · [Frankfurter](https://frankfurter.dev) (taux BCE). Aucune clé API requise.

## Licence

MIT
