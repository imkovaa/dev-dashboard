import { SEARCH_ENGINES } from "../core/defaults.js";

export function searchUrl(query, engineKey) {
  const engine = SEARCH_ENGINES[engineKey] ?? SEARCH_ENGINES.google;
  return engine.url + encodeURIComponent(query);
}

export function openSearch(query, settings) {
  const url = searchUrl(query, settings.searchEngine);
  if (settings.searchNewTab) window.open(url, "_blank", "noopener");
  else window.location.href = url;
}
