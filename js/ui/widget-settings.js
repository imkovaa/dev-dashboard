import { h } from "./dom.js";
import { field } from "./form.js";
import { openModal } from "./modal.js";

export function openWidgetSettings(app, widget) {
  const def = app.registry.get(widget.type);
  if (!def) return;
  const draft = structuredClone(widget.config);
  const fields = [{ key: "title", label: "Titre", type: "text", placeholder: def.name }, ...(def.settings ?? [])];

  const save = () => {
    app.store.update("widget", () => {
      widget.config = draft;
    }, widget.id);
    modal.close();
    app.toast(`${def.name} mis à jour`, { icon: def.icon });
  };

  const modal = openModal({
    title: def.name,
    className: "modal-sm",
    body: h("form.form", {
      onSubmit: (e) => {
        e.preventDefault();
        save();
      },
    },
    h("p.muted.small", def.description),
    fields.map((f) => field(f, draft[f.key] ?? "", (value) => (draft[f.key] = value))),
    h("button", { type: "submit", hidden: true })),
    footer: [
      h("button.btn.btn-ghost", { onClick: () => modal.close() }, "Annuler"),
      h("button.btn.btn-primary", { onClick: save }, "Enregistrer"),
    ],
  });
}
