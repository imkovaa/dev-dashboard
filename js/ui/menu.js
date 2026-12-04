import { glyph, h } from "./dom.js";
import { pushOverlay } from "./overlay.js";

let closeCurrent = null;

/** Petit menu contextuel ancré sous un bouton. items : { label, icon, onClick, danger, hint } ou "-". */
export function openMenu(anchor, items) {
  closeCurrent?.();
  const menu = h("div.menu", { role: "menu" },
    items.filter(Boolean).map((item) =>
      item === "-"
        ? h("div.menu-sep")
        : h("button.menu-item", {
            role: "menuitem",
            class: item.danger ? "danger" : "",
            onClick: () => {
              close();
              item.onClick();
            },
          },
          item.icon ? glyph(item.icon, 16) : null,
          h("span", item.label),
          item.hint ? h("kbd", item.hint) : null),
    ),
  );
  document.body.append(menu);

  const rect = anchor.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8));
  let top = rect.bottom + 6;
  if (top + menu.offsetHeight > window.innerHeight - 8) top = rect.top - menu.offsetHeight - 6;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  const onPointerDown = (e) => {
    if (!menu.contains(e.target) && !anchor.contains(e.target)) close();
  };
  setTimeout(() => document.addEventListener("pointerdown", onPointerDown));
  window.addEventListener("scroll", close, { once: true, passive: true });
  menu.addEventListener("keydown", (e) => {
    const buttons = [...menu.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    if (e.key === "ArrowDown") buttons[(index + 1) % buttons.length].focus();
    else if (e.key === "ArrowUp") buttons.at(index - 1).focus();
    else return;
    e.preventDefault();
  });
  const unregister = pushOverlay(close);

  function close() {
    if (closeCurrent !== close) return;
    closeCurrent = null;
    document.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("scroll", close);
    unregister();
    menu.classList.add("closing");
    setTimeout(() => menu.remove(), 120);
  }
  closeCurrent = close;
  menu.querySelector("button")?.focus();
}
