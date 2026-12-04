import { uid } from "../core/model.js";
import { h, icon } from "../ui/dom.js";
import { segmented } from "../ui/form.js";

const FILTERS = [
  { value: "all", label: "Toutes" },
  { value: "active", label: "À faire" },
  { value: "done", label: "Faites" },
];

export default {
  type: "todo",
  name: "Tâches",
  icon: "check-square",
  description: "Liste de tâches avec filtres, progression et édition rapide.",
  size: { w: 4, h: 4, minW: 3, minH: 3 },
  defaults: {},
  settings: [],

  render(ctx) {
    const state = ctx.data.get({ items: [] });
    let filter = "all";

    const input = h("input.input", { placeholder: "Nouvelle tâche…", maxLength: 140, "aria-label": "Nouvelle tâche", autocomplete: "off" });
    const list = h("ul.todo-list");
    const progress = h("div.progress", h("span"));
    const count = h("span.muted.small");
    const clearDone = h("button.link-btn", { onClick: () => { state.items = state.items.filter((t) => !t.done); save(); } }, "Effacer les faites");

    function save() {
      ctx.data.set(state);
      draw();
    }

    function item(todo) {
      const text = h("span.todo-text", { title: "Double-clic pour modifier" }, todo.text);
      text.addEventListener("dblclick", () => {
        const edit = h("input.input.todo-edit", { value: todo.text, maxLength: 140 });
        const commit = () => {
          const value = edit.value.trim();
          if (value) todo.text = value;
          save();
        };
        edit.addEventListener("keydown", (e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { e.stopPropagation(); draw(); }
        });
        edit.addEventListener("blur", commit);
        text.replaceWith(edit);
        edit.focus();
        edit.select();
      });
      return h("li.todo", { class: todo.done ? "done" : "" },
        h("button.check", {
          role: "checkbox", "aria-checked": String(todo.done), "aria-label": `Terminer : ${todo.text}`,
          onClick: () => { todo.done = !todo.done; save(); },
        }, icon("check", 14)),
        text,
        h("button.icon-btn.todo-delete", {
          "aria-label": `Supprimer : ${todo.text}`,
          onClick: () => { state.items = state.items.filter((t) => t.id !== todo.id); save(); },
        }, icon("x", 14)));
    }

    function draw() {
      const visible = state.items.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done));
      list.replaceChildren(...visible.map(item));
      if (!visible.length) {
        list.append(h("li.todo-empty", state.items.length ? "Rien dans ce filtre." : "Rien à faire. Profite !"));
      }
      const done = state.items.filter((t) => t.done).length;
      const total = state.items.length;
      progress.firstChild.style.width = `${total ? (done / total) * 100 : 0}%`;
      count.textContent = total ? `${done}/${total} faite${done > 1 ? "s" : ""}` : "";
      clearDone.hidden = done === 0;
    }

    const form = h("form.todo-form", {
      onSubmit: (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        state.items.unshift({ id: uid("t"), text, done: false });
        input.value = "";
        save();
      },
    }, input, h("button.btn.btn-primary.btn-icon", { type: "submit", "aria-label": "Ajouter" }, icon("plus", 16)));

    ctx.body.append(h("div.todo-wrap",
      form,
      h("div.todo-meta", segmented(FILTERS, filter, (v) => { filter = v; draw(); }), count),
      progress,
      list,
      h("div.todo-foot", clearDone)));
    draw();
  },
};
