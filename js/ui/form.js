// Champs de formulaire générés à partir d'un schéma : { key, label, type, options, min, max, hint… }

import { clamp } from "../lib/utils.js";
import { uid } from "../core/model.js";
import { h, icon } from "./dom.js";

export function toggle(checked, onChange, label = "") {
  return h("label.switch", { title: label },
    h("input", { type: "checkbox", role: "switch", checked, "aria-label": label, onChange: (e) => onChange(e.target.checked) }),
    h("span.switch-track", h("span.switch-thumb")));
}

export function segmented(options, value, onChange) {
  const wrap = h("div.segmented", { role: "radiogroup" });
  for (const option of options) {
    const button = h("button", {
      type: "button",
      role: "radio",
      "aria-checked": String(option.value === value),
      class: option.value === value ? "active" : "",
      onClick: () => {
        for (const b of wrap.children) {
          b.classList.toggle("active", b === button);
          b.setAttribute("aria-checked", String(b === button));
        }
        onChange(option.value);
      },
    }, option.icon ? icon(option.icon, 14) : null, option.label);
    wrap.append(button);
  }
  return wrap;
}

export function range({ value, min, max, step = 1, unit = "" }, onChange) {
  const output = h("output.range-value", `${value}${unit}`);
  const input = h("input.range", {
    type: "range", min, max, step, value,
    onInput: (e) => {
      output.textContent = `${e.target.value}${unit}`;
      onChange(Number(e.target.value));
    },
  });
  return h("div.range-row", input, output);
}

export function field(def, value, onChange) {
  const id = uid("f");
  let control;
  switch (def.type) {
    case "toggle":
      return h("div.field.field-inline",
        h("div.field-label", def.label, def.hint ? h("small", def.hint) : null),
        toggle(Boolean(value), onChange, def.label));
    case "select":
      control = h("select.input", { id, onChange: (e) => onChange(e.target.value) },
        def.options.map((o) => h("option", { value: o.value, selected: o.value === value }, o.label)));
      break;
    case "segmented":
      control = segmented(def.options, value, onChange);
      break;
    case "range":
      control = range({ ...def, value }, onChange);
      break;
    case "number":
      control = h("input.input", {
        id, type: "number", min: def.min, max: def.max, step: def.step ?? 1, value,
        onChange: (e) => {
          const n = Number(e.target.value);
          const safe = Number.isFinite(n) ? clamp(n, def.min ?? -Infinity, def.max ?? Infinity) : def.min ?? 0;
          e.target.value = safe;
          onChange(safe);
        },
      });
      break;
    case "textarea":
      control = h("textarea.input", { id, rows: def.rows ?? 4, value: value ?? "", onInput: (e) => onChange(e.target.value) });
      break;
    default:
      control = h("input.input", {
        id,
        type: def.type ?? "text",
        value: value ?? "",
        placeholder: def.placeholder ?? "",
        maxLength: def.maxLength ?? 200,
        onInput: (e) => onChange(e.target.value.trim()),
      });
  }
  return h("div.field",
    h("label.field-label", { htmlFor: id }, def.label, def.hint ? h("small", def.hint) : null),
    control);
}

export function section(title, ...children) {
  return h("section.form-section", title ? h("h3.form-section-title", title) : null, children);
}
