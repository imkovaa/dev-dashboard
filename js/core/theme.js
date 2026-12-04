// Applique les réglages d'apparence sous forme d'attributs et de variables CSS sur <html>.

import { shiftHue } from "../lib/utils.js";

const media = window.matchMedia("(prefers-color-scheme: light)");

export function resolveMode(mode) {
  return mode === "auto" ? (media.matches ? "light" : "dark") : mode;
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function applyAppearance(settings) {
  const root = document.documentElement;
  const mode = resolveMode(settings.mode);
  root.dataset.theme = mode;
  root.dataset.wallpaper = settings.wallpaper;
  root.dataset.density = settings.density;
  root.dataset.font = settings.font;
  root.dataset.motion = settings.motion ? "on" : "off";

  root.style.setProperty("--accent", settings.accent);
  root.style.setProperty("--accent-2", shiftHue(settings.accent, 40));
  root.style.setProperty("--accent-3", shiftHue(settings.accent, -50));
  root.style.setProperty("--blur", `${settings.blur}px`);
  root.style.setProperty("--radius", `${settings.radius}px`);

  const image = settings.wallpaper === "image" ? safeImageUrl(settings.wallpaperImage) : null;
  if (image) root.style.setProperty("--wallpaper-image", `url(${JSON.stringify(image)})`);
  else root.style.removeProperty("--wallpaper-image");

  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mode === "light" ? "#eef1f8" : "#06070b");
}

export function onSystemThemeChange(fn) {
  media.addEventListener("change", fn);
}
