// État de l'application, persisté dans localStorage, avec un petit système d'événements par sujet.
//
// Sujets émis :
//   "reset"      → tout l'état a changé (import, changement de profil)
//   "layout"     → ajout / suppression / déplacement de widgets
//   "widget"     → la config d'un widget a changé (payload = id)
//   "appearance" → thème, couleurs, fond
//   "settings"   → réglages qui influencent les widgets (unités, devise, format d'heure…)
//   "profile"    → nom, avatar du profil

import { STATE_VERSION } from "./model.js";

const KEY = "dashboard:v2";

export function createStore(storage) {
  let state = null;
  try {
    state = JSON.parse(storage.getItem(KEY));
  } catch {
    state = null;
  }
  if (state?.version !== STATE_VERSION) state = null;

  const listeners = new Map();
  let timer;

  const store = {
    get state() {
      return state;
    },
    get profile() {
      return state ? state.profiles[state.activeProfile] : null;
    },
    get settings() {
      return store.profile?.settings;
    },

    /** Remplace tout l'état. */
    set(next) {
      state = next;
      store.save(true);
      store.emit("reset");
    },

    /** Écrit dans localStorage, regroupé sur 150 ms sauf si `now`. */
    save(now = false) {
      clearTimeout(timer);
      const write = () => {
        if (state) storage.setItem(KEY, JSON.stringify(state));
      };
      if (now) write();
      else timer = setTimeout(write, 150);
    },

    /** Modifie le profil actif puis prévient les abonnés du sujet. */
    update(topic, mutate, payload) {
      mutate(store.profile, state);
      store.save();
      store.emit(topic, payload);
    },

    on(topic, fn) {
      if (!listeners.has(topic)) listeners.set(topic, new Set());
      listeners.get(topic).add(fn);
      return () => listeners.get(topic).delete(fn);
    },

    emit(topic, payload) {
      for (const fn of listeners.get(topic) ?? []) fn(payload);
    },

    clear() {
      clearTimeout(timer);
      storage.removeItem(KEY);
      state = null;
    },
  };
  return store;
}
