// Sauvegarde et restauration de toutes les données dans un fichier JSON.

import { validateState } from "../core/model.js";
import { toDateKey } from "../lib/utils.js";
import { confirmDialog } from "./modal.js";

export function exportData(app) {
  const blob = new Blob([JSON.stringify(app.store.state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: `dashboard-${toDateKey(new Date())}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  app.toast("Sauvegarde téléchargée", { icon: "download" });
}

export function importData(app) {
  const input = Object.assign(document.createElement("input"), { type: "file", accept: "application/json,.json" });
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    let state;
    try {
      state = JSON.parse(await file.text());
    } catch {
      app.toast("Ce fichier n'est pas un JSON valide", { icon: "alert" });
      return;
    }
    if (!validateState(state)) {
      app.toast("Ce fichier n'est pas une sauvegarde du dashboard", { icon: "alert" });
      return;
    }
    const profiles = Object.keys(state.profiles).length;
    const ok = await confirmDialog({
      title: "Restaurer la sauvegarde ?",
      message: `Elle contient ${profiles} profil${profiles > 1 ? "s" : ""}. Tes données actuelles seront remplacées.`,
      confirm: "Restaurer",
      danger: true,
    });
    if (!ok) return;
    app.store.set(state);
    app.toast("Sauvegarde restaurée", { icon: "check" });
  });
  input.click();
}
