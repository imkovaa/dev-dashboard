import { h, icon } from "./dom.js";
import { pushOverlay } from "./overlay.js";

export function openModal({ title, body, footer, className = "", onClose, dismissible = true } = {}) {
  const panel = h(
    "div.modal-panel",
    { class: className, role: "dialog", "aria-modal": "true", "aria-label": title ?? "", tabIndex: -1 },
    title
      ? h("header.modal-head", h("h2", title),
          dismissible ? h("button.icon-btn", { "aria-label": "Fermer", onClick: () => close() }, icon("x")) : null)
      : null,
    h("div.modal-body", body),
    footer ? h("footer.modal-foot", footer) : null,
  );
  const backdrop = h("div.modal-backdrop", {
    onPointerdown: (e) => {
      if (dismissible && e.target === backdrop) close();
    },
  }, panel);

  const previousFocus = document.activeElement;
  document.getElementById("overlays").append(backdrop);
  const unregister = pushOverlay(() => dismissible && close());
  let closed = false;

  function close(result) {
    if (closed) return;
    closed = true;
    unregister();
    backdrop.classList.add("closing");
    setTimeout(() => backdrop.remove(), 200);
    previousFocus?.focus?.({ preventScroll: true });
    onClose?.(result);
  }

  requestAnimationFrame(() => {
    const target = panel.querySelector("[autofocus]") ?? panel.querySelector(".modal-body input, .modal-body select, .modal-body textarea") ?? panel;
    target.focus({ preventScroll: true });
  });

  return { close, panel, el: backdrop };
}

export function confirmDialog({ title, message, confirm = "Confirmer", danger = false }) {
  return new Promise((resolve) => {
    let accepted = false;
    const modal = openModal({
      title,
      className: "modal-sm",
      body: h("p.muted", message),
      footer: [
        h("button.btn.btn-ghost", { onClick: () => modal.close() }, "Annuler"),
        h(`button.btn.${danger ? "btn-danger" : "btn-primary"}`, {
          autofocus: true,
          onClick: () => {
            accepted = true;
            modal.close();
          },
        }, confirm),
      ],
      onClose: () => resolve(accepted),
    });
  });
}
