import { fetchGitHub } from "../lib/api.js";
import { cached } from "../lib/cache.js";
import { colorFor, compactNumber, languageShares, MINUTE, timeAgo, topRepos } from "../lib/utils.js";
import { h, icon } from "../ui/dom.js";
import { emptyState, link, load } from "./_shared.js";

function describeEvent(e) {
  switch (e.type) {
    case "PushEvent": return ["commit", e.size ? `${e.size} commit${e.size > 1 ? "s" : ""} poussé${e.size > 1 ? "s" : ""} sur` : "Push sur"];
    case "WatchEvent": return ["star", "A étoilé"];
    case "ForkEvent": return ["fork", "A forké"];
    case "CreateEvent": return ["sparkles", e.refType === "repository" ? "A créé le repo" : `Nouvelle ${e.refType === "tag" ? "version" : "branche"} sur`];
    case "DeleteEvent": return ["trash", "Branche supprimée sur"];
    case "PullRequestEvent": return ["pull-request", `PR ${e.action === "closed" ? "fermée" : e.action === "opened" ? "ouverte" : e.action ?? ""} sur`];
    case "IssuesEvent": return ["issue", `Issue ${e.action === "closed" ? "fermée" : e.action === "opened" ? "ouverte" : e.action ?? ""} sur`];
    case "IssueCommentEvent": return ["message", "A commenté sur"];
    case "PullRequestReviewEvent": return ["eye", "A relu une PR sur"];
    case "ReleaseEvent": return ["rocket", "Nouvelle release de"];
    case "PublicEvent": return ["globe", "A rendu public"];
    default: return ["dot", e.type.replace("Event", "")];
  }
}

export default {
  type: "github",
  name: "GitHub",
  icon: "github",
  description: "Profil, étoiles, langages, meilleurs repos et activité récente.",
  size: { w: 8, h: 5, minW: 4, minH: 3 },
  refresh: true,
  defaults: { username: "torvalds" },
  settings: [{ key: "username", label: "Pseudo GitHub", type: "text", placeholder: "ton-pseudo" }],

  render(ctx) {
    const username = ctx.config.username?.trim();
    if (!username) {
      ctx.body.append(emptyState("github", "Indique un pseudo GitHub dans les paramètres."));
      return;
    }

    return load(ctx, () => cached(`github:${username.toLowerCase()}`, ctx.force ? 0 : 30 * MINUTE, () => fetchGitHub(username)), ({ profile, repos, events }) => {
      const stars = repos.filter((r) => !r.fork).reduce((sum, r) => sum + r.stargazers_count, 0);
      const langs = languageShares(repos);

      const stat = (value, label) => h("div.gh-stat", h("strong", compactNumber(value)), h("span", label));

      const languages = langs.length
        ? h("div.gh-langs",
            h("div.lang-bar", langs.map((l) => h("span", { style: { width: `${l.percent}%`, background: colorFor(l.name) }, title: `${l.name} ${l.percent} %` }))),
            h("div.lang-legend", langs.map((l) => h("span", { style: { "--c": colorFor(l.name) } }, `${l.name} `, h("span.muted", `${l.percent} %`)))))
        : null;

      const repoCards = topRepos(repos, 4).map((r) =>
        link(r.html_url,
          { class: "gh-repo" },
          h("div.gh-repo-head", h("strong", r.name), h("span.muted.small", icon("star", 12), ` ${compactNumber(r.stargazers_count)}`)),
          h("p", r.description ?? "Pas de description"),
          r.language ? h("span.gh-repo-lang", { style: { "--c": colorFor(r.language) } }, r.language) : null));

      const activity = events.slice(0, 6).map((e) => {
        const [name, text] = describeEvent(e);
        return h("li.gh-event",
          h("span.gh-event-icon", icon(name, 14)),
          h("div", h("span", `${text} `), link(`https://github.com/${e.repo}`, { class: "gh-event-repo" }, e.repo?.split("/")[1] ?? e.repo),
            h("div.muted.small", timeAgo(e.created_at))));
      });

      ctx.body.append(h("div.gh",
        h("div.gh-profile",
          h("img.gh-avatar", { src: profile.avatar_url, alt: "", loading: "lazy" }),
          h("div.gh-id",
            link(profile.html_url, { class: "gh-name" }, profile.name ?? profile.login),
            h("div.muted.small", `@${profile.login}`),
            profile.bio ? h("p.gh-bio", profile.bio) : null),
          h("div.gh-stats", stat(profile.public_repos, "repos"), stat(stars, "étoiles"), stat(profile.followers, "followers"))),
        languages,
        h("div.gh-columns",
          h("div", h("h4.gh-section", "Top repos"), h("div.gh-repos", repoCards)),
          activity.length ? h("div", h("h4.gh-section", "Activité"), h("ul.gh-events", activity)) : null)));
    });
  },
};
