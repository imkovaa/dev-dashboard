import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  clampSize,
  createProfile,
  createState,
  createWidget,
  migrateV1,
  moveItem,
  spanFor,
  validateState,
} from "../js/core/model.js";
import { createStore } from "../js/core/store.js";

// Faux registre : juste ce que le modèle lit dans une définition de widget.
const def = (type, w = 4, h = 2, defaults = {}) => ({ type, size: { w, h }, defaults });
const registry = new Map(
  ["hero", "clock", "github", "weather", "links", "crypto", "hackernews", "todo"].map((t) => [t, def(t)]),
);
registry.set("weather", def("weather", 4, 3, { city: "Paris" }));
registry.set("github", def("github", 8, 5, { username: "torvalds" }));
registry.set("crypto", def("crypto", 4, 4, { coins: "bitcoin" }));

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

describe("createWidget", () => {
  it("prend la taille et la config par défaut, avec des surcharges", () => {
    const w = createWidget(def("weather", 4, 3, { city: "Paris" }), { config: { city: "Lyon" } });
    assert.equal(w.type, "weather");
    assert.equal(w.w, 4);
    assert.equal(w.h, 3);
    assert.deepEqual(w.config, { city: "Lyon" });
    assert.match(w.id, /^w_/);
  });

  it("ne partage pas l'objet de config par défaut", () => {
    const d = def("x", 2, 2, { list: [1] });
    const a = createWidget(d);
    a.config.list.push(2);
    assert.deepEqual(d.defaults.list, [1]);
  });
});

describe("createProfile", () => {
  it("construit les widgets du modèle choisi, en ignorant les types inconnus", () => {
    const profile = createProfile({ name: "Ayden", template: "dev" }, registry);
    assert.equal(profile.name, "Ayden");
    assert.deepEqual(profile.widgets.map((w) => w.type), ["hero", "clock", "github", "weather", "links", "crypto", "hackernews", "todo"]);
    assert.equal(profile.settings.mode, "dark");
  });

  it("fusionne les réglages fournis avec les défauts", () => {
    const profile = createProfile({ settings: { mode: "light" } }, registry);
    assert.equal(profile.settings.mode, "light");
    assert.equal(profile.settings.clock24, true);
  });
});

describe("migrateV1", () => {
  it("renvoie null sans données v1", () => {
    assert.equal(migrateV1(() => null, registry), null);
  });

  it("reprend ville, pseudo, cryptos, thème et tâches", () => {
    const v1 = {
      settings: { city: "Lyon", github: "octocat", coins: "dogecoin" },
      todos: [{ id: "a", text: "Finir le README", done: true }],
      theme: "light",
    };
    const state = migrateV1((key) => v1[key] ?? null, registry);
    const profile = state.profiles[state.activeProfile];
    const byType = Object.fromEntries(profile.widgets.map((w) => [w.type, w]));
    assert.equal(byType.weather.config.city, "Lyon");
    assert.equal(byType.github.config.username, "octocat");
    assert.equal(byType.crypto.config.coins, "dogecoin");
    assert.equal(profile.settings.mode, "light");
    assert.deepEqual(profile.data[byType.todo.id].items, [{ id: "a", text: "Finir le README", done: true }]);
    assert.ok(validateState(state));
  });
});

describe("validateState", () => {
  it("accepte un état valide et refuse le reste", () => {
    const state = createState(createProfile({}, registry));
    assert.equal(validateState(state), true);
    assert.equal(validateState(null), false);
    assert.equal(validateState({ ...state, version: 1 }), false);
    assert.equal(validateState({ ...state, activeProfile: "nope" }), false);
    const broken = structuredClone(state);
    broken.profiles[state.activeProfile].widgets.push({ id: "x", type: "todo", w: 0, h: 2 });
    assert.equal(validateState(broken), false);
  });
});

describe("grille", () => {
  it("moveItem déplace sans muter la liste d'origine", () => {
    const list = ["a", "b", "c", "d"];
    assert.deepEqual(moveItem(list, 0, 2), ["b", "c", "a", "d"]);
    assert.deepEqual(moveItem(list, 3, 0), ["d", "a", "b", "c"]);
    assert.deepEqual(list, ["a", "b", "c", "d"]);
  });

  it("spanFor passe en pleine largeur sur mobile et ne déborde jamais", () => {
    assert.equal(spanFor(4, 12), 4);
    assert.equal(spanFor(12, 8), 8);
    assert.equal(spanFor(2, 4), 4);
  });

  it("clampSize respecte les tailles min/max du widget et les colonnes", () => {
    const size = { minW: 3, minH: 2, maxH: 5 };
    assert.deepEqual(clampSize(1, 1, size), { w: 3, h: 2 });
    assert.deepEqual(clampSize(20, 9, size, 8), { w: 8, h: 5 });
    assert.deepEqual(clampSize(6, 3, {}), { w: 6, h: 3 });
  });
});

describe("store", () => {
  it("persiste, recharge et notifie par sujet", async () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    assert.equal(store.state, null);

    store.set(createState(createProfile({ name: "A" }, registry)));
    const seen = [];
    store.on("profile", (payload) => seen.push(payload));
    store.update("profile", (p) => (p.name = "B"), "id-123");
    assert.deepEqual(seen, ["id-123"]);

    store.save(true);
    const reloaded = createStore(storage);
    assert.equal(reloaded.profile.name, "B");
  });

  it("ignore un état d'une autre version", () => {
    const storage = memoryStorage();
    storage.setItem("dashboard:v2", JSON.stringify({ version: 1 }));
    assert.equal(createStore(storage).state, null);
  });
});
