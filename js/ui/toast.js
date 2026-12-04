import { glyph, h } from "./dom.js";

export function toast(message, { icon, action, duration = 3500 } = {}) {
  const root = document.getElementById("toasts");
  const el = h(
    "div.toast",
    { role: "status" },
    icon ? h("span.toast-icon", glyph(icon, 16, "sparkles")) : null,
    h("span.toast-msg", message),
    action
      ? h("button.toast-action", {
          onClick: () => {
            action.onClick();
            dismiss();
          },
        }, action.label)
      : null,
  );
  root.append(el);
  while (root.children.length > 4) root.firstElementChild.remove();

  const timer = setTimeout(dismiss, duration);
  function dismiss() {
    clearTimeout(timer);
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 250);
  }
  return dismiss;
}
