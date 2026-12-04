// Grille de widgets : rendu, glisser-déposer, redimensionnement, animations FLIP.

import { debounce } from "../lib/utils.js";
import { glyph, h, icon } from "../ui/dom.js";
import { openMenu } from "../ui/menu.js";
import { openWidgetSettings } from "../ui/widget-settings.js";
import { clampSize, moveItem, spanFor, uid } from "./model.js";

export function createGrid(root, app) {
  const { store } = app;
  const instances = new Map();
  let cols = 12;

  const readCols = () => parseInt(getComputedStyle(root).getPropertyValue("--cols"), 10) || 12;
  const findWidget = (id) => store.profile?.widgets.find((w) => w.id === id);
  const motionOff = () => document.documentElement.dataset.motion === "off";

  function applySize(inst, widget) {
    inst.el.style.gridColumn = `span ${spanFor(widget.w, cols)}`;
    inst.el.style.gridRow = `span ${widget.h}`;
    inst.el.dataset.h = widget.h; // Permet au CSS d'adapter le contenu à la hauteur.
  }

  /** Anime les widgets de leur ancienne à leur nouvelle position (technique FLIP). */
  function flip(mutate) {
    const els = [...instances.values()].map((i) => i.el).filter((el) => el.isConnected);
    const before = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
    mutate();
    if (motionOff()) return;
    for (const el of els) {
      if (!el.isConnected || el.classList.contains("is-placeholder")) continue;
      const a = before.get(el);
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: 280, easing: "cubic-bezier(.2,.8,.2,1)",
      });
    }
  }

  function render() {
    const profile = store.profile;
    if (!profile) return;
    cols = readCols();
    const ids = new Set(profile.widgets.map((w) => w.id));
    for (const id of [...instances.keys()]) if (!ids.has(id)) destroy(id);
    root.querySelector(".grid-empty")?.remove();

    profile.widgets.forEach((widget, index) => {
      let inst = instances.get(widget.id);
      if (!inst) {
        inst = mount(widget);
        inst.el.style.setProperty("--i", index);
      }
      if (root.children[index] !== inst.el) root.insertBefore(inst.el, root.children[index] ?? null);
      applySize(inst, widget);
    });
    if (!profile.widgets.length) root.append(emptyState());
  }

  function emptyState() {
    return h("div.grid-empty",
      h("div.grid-empty-icon", icon("sparkles", 40)),
      h("h2", "Ton dashboard est tout vide"),
      h("p.muted", "Ajoute tes premiers widgets ou pars d'un modèle tout prêt."),
      h("div.row",
        h("button.btn.btn-primary", { onClick: () => app.openGallery() }, icon("plus", 16), "Ajouter un widget"),
        h("button.btn", { onClick: () => app.openSettings("layout") }, icon("grid", 16), "Choisir un modèle")));
  }

  function actionButton(name, label, onClick) {
    return h("button.icon-btn", { "aria-label": label, title: label, onClick }, icon(name, 15));
  }

  function mount(widget) {
    const def = app.registry.get(widget.type);
    const title = h("span.widget-title-text");
    const actions = h("div.widget-actions");
    const grip = h("button.widget-grip", { "aria-label": "Déplacer (flèches gauche/droite)", title: "Glisser pour déplacer" }, icon("grip", 15));
    const head = h("header.widget-head", grip, h("div.widget-title", def ? h("span.widget-icon", glyph(def.icon, 14)) : null, title), actions);
    const body = h("div.widget-body");
    const resize = h("div.widget-resize", { title: "Redimensionner" });
    const el = h("article.widget", {
      class: def?.chromeless ? "chromeless" : "",
      dataset: { id: widget.id, type: widget.type },
      "aria-label": def?.name ?? widget.type,
    }, head, body, resize);

    const inst = { id: widget.id, el, body, title, def, controller: null };
    el.addEventListener("animationend", (e) => {
      if (e.animationName === "widget-in") el.classList.add("shown");
    });

    if (def?.refresh) actions.append(actionButton("refresh", "Actualiser", () => renderBody(inst, true)));
    actions.append(
      actionButton("sliders", "Paramètres du widget", () => openWidgetSettings(app, findWidget(inst.id))),
      actionButton("more", "Plus d'options", (e) => openMenu(e.currentTarget, menuItems(inst))),
    );

    grip.addEventListener("pointerdown", (e) => startDrag(e, inst));
    grip.addEventListener("keydown", (e) => {
      const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (!delta) return;
      e.preventDefault();
      moveBy(inst.id, delta);
      grip.focus();
    });
    // En mode édition, tout le widget sert de poignée (sauf ses boutons et le coin de redimensionnement).
    el.addEventListener("pointerdown", (e) => {
      if (document.body.classList.contains("editing") && !e.target.closest("button, a, input, select, textarea, .widget-resize")) {
        startDrag(e, inst);
      }
    });
    resize.addEventListener("pointerdown", (e) => startResize(e, inst));

    instances.set(widget.id, inst);
    renderBody(inst);
    return inst;
  }

  function renderBody(inst, force = false) {
    inst.controller?.abort();
    const widget = findWidget(inst.id);
    if (!widget) return;
    inst.body.replaceChildren();
    delete inst.el.dataset.mood;

    if (!inst.def) {
      inst.title.textContent = widget.type;
      inst.body.append(h("div.state", h("div.state-icon", icon("grid", 28)), h("p", `Widget inconnu : ${widget.type}`)));
      return;
    }
    inst.title.textContent = widget.config.title || inst.def.name;

    const controller = new AbortController();
    inst.controller = controller;
    const { signal } = controller;
    const ctx = {
      id: widget.id,
      body: inst.body,
      frame: inst.el,
      config: widget.config,
      settings: store.settings,
      profile: store.profile,
      signal,
      force,
      toast: app.toast,
      data: {
        get: (fallback) => store.profile.data[widget.id] ?? structuredClone(fallback),
        set: (value) => {
          store.profile.data[widget.id] = value;
          store.save();
        },
      },
      /** Change la config et redessine le widget. */
      setConfig: (patch) => store.update("widget", () => Object.assign(widget.config, patch), widget.id),
      /** Change la config sans redessiner (ex : montant tapé). */
      saveConfig: (patch) => {
        Object.assign(widget.config, patch);
        store.save();
      },
      every(ms, fn) {
        fn();
        const timer = setInterval(fn, ms);
        signal.addEventListener("abort", () => clearInterval(timer));
      },
      onCleanup: (fn) => signal.addEventListener("abort", fn),
      refresh: (forceReload = false) => renderBody(inst, forceReload),
    };

    try {
      const result = inst.def.render(ctx);
      result?.catch?.((error) => console.error(error));
    } catch (error) {
      console.error(error);
      inst.body.replaceChildren(h("div.state", h("div.state-icon", icon("frown", 28)), h("p", "Ce widget a planté."),
        h("button.btn.btn-sm", { onClick: () => renderBody(inst) }, "Réessayer")));
    }
  }

  function destroy(id) {
    const inst = instances.get(id);
    inst.controller?.abort();
    inst.el.remove();
    instances.delete(id);
  }

  function rerenderAll() {
    for (const inst of instances.values()) renderBody(inst);
  }

  function menuItems(inst) {
    const widget = findWidget(inst.id);
    const def = inst.def;
    return [
      { label: "Paramètres", icon: "sliders", onClick: () => openWidgetSettings(app, findWidget(inst.id)) },
      { label: "Dupliquer", icon: "copy", onClick: () => duplicate(inst.id) },
      def ? { label: "Taille par défaut", icon: "reset", onClick: () => resizeTo(inst.id, def.size.w, def.size.h) } : null,
      { label: "Déplacer en premier", icon: "left", onClick: () => moveBy(inst.id, -Infinity) },
      { label: "Déplacer en dernier", icon: "right", onClick: () => moveBy(inst.id, Infinity) },
      "-",
      { label: "Supprimer", icon: "trash", danger: true, onClick: () => remove(widget.id) },
    ];
  }

  function moveBy(id, delta) {
    const widgets = store.profile.widgets;
    const from = widgets.findIndex((w) => w.id === id);
    const to = Math.max(0, Math.min(widgets.length - 1, from + delta));
    if (from === to) return;
    store.profile.widgets = moveItem(widgets, from, to);
    store.save();
    flip(render);
  }

  function resizeTo(id, w, hh) {
    const widget = findWidget(id);
    flip(() => {
      widget.w = w;
      widget.h = hh;
      applySize(instances.get(id), widget);
    });
    store.save();
  }

  function duplicate(id) {
    const index = store.profile.widgets.findIndex((w) => w.id === id);
    const copy = { ...structuredClone(store.profile.widgets[index]), id: uid("w") };
    store.update("layout", (p) => {
      p.widgets.splice(index + 1, 0, copy);
      if (p.data[id] !== undefined) p.data[copy.id] = structuredClone(p.data[id]);
    });
    reveal(copy.id);
  }

  function remove(id) {
    const inst = instances.get(id);
    const finish = () => {
      let index = -1;
      let removed;
      let data;
      store.update("layout", (p) => {
        index = p.widgets.findIndex((w) => w.id === id);
        [removed] = p.widgets.splice(index, 1);
        data = p.data[id];
        delete p.data[id];
      });
      app.toast(`${inst.def?.name ?? "Widget"} supprimé`, {
        icon: "trash",
        duration: 6000,
        action: {
          label: "Annuler",
          onClick: () => store.update("layout", (p) => {
            p.widgets.splice(Math.min(index, p.widgets.length), 0, removed);
            if (data !== undefined) p.data[id] = data;
          }),
        },
      });
    };
    if (motionOff() || !inst) return finish();
    inst.el.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.9)" }], { duration: 180, easing: "ease-in" })
      .finished.then(finish);
  }

  function reveal(id) {
    requestAnimationFrame(() => {
      const el = instances.get(id)?.el;
      if (!el) return;
      el.scrollIntoView({ behavior: motionOff() ? "auto" : "smooth", block: "nearest" });
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    });
  }

  function startDrag(event, inst) {
    if (event.button !== 0) return;
    event.preventDefault();
    const el = inst.el;
    const startX = event.clientX;
    const startY = event.clientY;
    let ghost = null;
    let offsetX = 0;
    let offsetY = 0;
    let lastTarget = null;

    const onMove = (e) => {
      if (!ghost) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < 6) return;
        const rect = el.getBoundingClientRect();
        offsetX = startX - rect.left;
        offsetY = startY - rect.top;
        ghost = el.cloneNode(true);
        ghost.classList.add("widget-ghost");
        Object.assign(ghost.style, { width: `${rect.width}px`, height: `${rect.height}px`, gridColumn: "", gridRow: "" });
        document.body.append(ghost);
        el.classList.add("is-placeholder");
        document.body.classList.add("is-dragging");
      }
      ghost.style.transform = `translate(${e.clientX - offsetX}px, ${e.clientY - offsetY}px) rotate(1.2deg) scale(1.02)`;

      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest(".widget");
      if (!target || !root.contains(target) || target === el) {
        if (target === el) lastTarget = null;
        return;
      }
      if (target === lastTarget) return;
      lastTarget = target;
      const widgets = store.profile.widgets;
      const from = widgets.findIndex((w) => w.id === inst.id);
      const to = widgets.findIndex((w) => w.id === target.dataset.id);
      if (from < 0 || to < 0) return;
      flip(() => {
        store.profile.widgets = moveItem(widgets, from, to);
        if (from < to) target.after(el);
        else target.before(el);
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!ghost) return;
      document.body.classList.remove("is-dragging");
      store.save();
      const rect = el.getBoundingClientRect();
      const done = () => {
        ghost.remove();
        el.classList.remove("is-placeholder");
      };
      if (motionOff()) return done();
      ghost.animate(
        [{ transform: ghost.style.transform }, { transform: `translate(${rect.left}px, ${rect.top}px)` }],
        { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
      ).finished.then(done);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function startResize(event, inst) {
    if (event.button !== 0 || cols <= 4) return;
    event.preventDefault();
    event.stopPropagation();
    const widget = findWidget(inst.id);
    const size = inst.def?.size ?? {};
    const style = getComputedStyle(root);
    const gap = parseFloat(style.columnGap) || 16;
    const rowHeight = parseFloat(style.gridAutoRows) || 84;
    const colWidth = (root.clientWidth - gap * (cols - 1)) / cols;
    const rect = inst.el.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;

    const badge = h("div.size-badge");
    inst.el.append(badge);
    inst.el.classList.add("is-resizing");
    document.body.classList.add("is-resizing");
    const showSize = () => (badge.textContent = `${spanFor(widget.w, cols)} × ${widget.h}`);
    showSize();

    const onMove = (e) => {
      const next = clampSize(
        Math.round((rect.width + e.clientX - startX + gap) / (colWidth + gap)),
        Math.round((rect.height + e.clientY - startY + gap) / (rowHeight + gap)),
        size,
        cols,
      );
      if (next.w === spanFor(widget.w, cols) && next.h === widget.h) return;
      flip(() => {
        widget.w = next.w;
        widget.h = next.h;
        applySize(inst, widget);
      });
      showSize();
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      badge.remove();
      inst.el.classList.remove("is-resizing");
      document.body.classList.remove("is-resizing");
      store.save();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  window.addEventListener("resize", debounce(() => {
    const next = readCols();
    if (next === cols) return;
    cols = next;
    for (const inst of instances.values()) applySize(inst, findWidget(inst.id));
  }, 120));

  store.on("layout", () => flip(render));
  store.on("widget", (id) => {
    const inst = instances.get(id);
    if (inst) renderBody(inst);
  });
  store.on("settings", rerenderAll);
  store.on("profile", rerenderAll);
  store.on("reset", () => {
    for (const id of [...instances.keys()]) destroy(id);
    render();
  });

  return { render, rerenderAll, reveal };
}
