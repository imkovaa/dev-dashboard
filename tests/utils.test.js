import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  describeWeather,
  escapeHtml,
  formatPercent,
  greetingFor,
  languageShares,
  topRepos,
} from "../js/lib/utils.js";

describe("greetingFor", () => {
  it("adapte le message à l'heure", () => {
    assert.equal(greetingFor(3), "Bonne nuit");
    assert.equal(greetingFor(9), "Bonjour");
    assert.equal(greetingFor(15), "Bon après-midi");
    assert.equal(greetingFor(21), "Bonsoir");
  });
});

describe("describeWeather", () => {
  it("traduit les codes WMO", () => {
    assert.equal(describeWeather(0).label, "Ciel dégagé");
    assert.equal(describeWeather(63).label, "Pluie");
    assert.equal(describeWeather(95).icon, "cloud-lightning");
  });

  it("gère un code inconnu", () => {
    assert.equal(describeWeather(1234).label, "Inconnu");
  });
});

describe("formatPercent", () => {
  it("ajoute le signe +", () => {
    assert.equal(formatPercent(2.5), "+2.50 %");
    assert.equal(formatPercent(-1), "-1.00 %");
  });
});

describe("languageShares", () => {
  const repo = (language, fork = false) => ({ language, fork });

  it("calcule les pourcentages en ignorant forks et repos sans langage", () => {
    const shares = languageShares([repo("Python"), repo("Python"), repo("JS"), repo(null), repo("Go", true)]);
    assert.deepEqual(shares, [
      { name: "Python", percent: 66.7 },
      { name: "JS", percent: 33.3 },
    ]);
  });

  it("regroupe le reste dans Autres", () => {
    const shares = languageShares([repo("A"), repo("A"), repo("B"), repo("C")], 1);
    assert.deepEqual(shares.map((s) => s.name), ["A", "Autres"]);
  });

  it("renvoie une liste vide sans données", () => {
    assert.deepEqual(languageShares([]), []);
  });
});

describe("topRepos", () => {
  it("trie par étoiles et exclut les forks", () => {
    const repos = [
      { name: "a", stargazers_count: 1, fork: false, pushed_at: "2024" },
      { name: "b", stargazers_count: 50, fork: true, pushed_at: "2024" },
      { name: "c", stargazers_count: 10, fork: false, pushed_at: "2024" },
    ];
    assert.deepEqual(topRepos(repos).map((r) => r.name), ["c", "a"]);
  });
});

describe("escapeHtml", () => {
  it("neutralise les balises", () => {
    assert.equal(escapeHtml('<img src=x onerror="alert(1)">'), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });
});
