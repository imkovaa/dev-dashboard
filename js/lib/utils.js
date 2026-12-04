// Fonctions pures, sans DOM ni réseau : faciles à tester avec `node --test`.

export const MINUTE = 60_000;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function pad(value) {
  return String(value).padStart(2, "0");
}

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function debounce(fn, ms) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.flush = (...args) => {
    clearTimeout(timer);
    fn(...args);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

/** Message d'accueil selon l'heure. */
export function greetingFor(hour) {
  if (hour < 5) return "Bonne nuit";
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

/** Codes météo WMO (Open-Meteo) → icône, libellé et ambiance (pour teinter le widget). */
const WEATHER_CODES = [
  [[0], "sun", "Ciel dégagé", "clear"],
  [[1, 2], "cloud-sun", "Peu nuageux", "clear"],
  [[3], "cloud", "Couvert", "cloud"],
  [[45, 48], "cloud-fog", "Brouillard", "fog"],
  [[51, 53, 55, 56, 57], "cloud-drizzle", "Bruine", "rain"],
  [[61, 63, 65, 66, 67, 80, 81, 82], "cloud-rain", "Pluie", "rain"],
  [[71, 73, 75, 77, 85, 86], "cloud-snow", "Neige", "snow"],
  [[95, 96, 99], "cloud-lightning", "Orage", "storm"],
];

export function describeWeather(code) {
  const match = WEATHER_CODES.find(([codes]) => codes.includes(code));
  return match
    ? { icon: match[1], label: match[2], mood: match[3] }
    : { icon: "cloud", label: "Inconnu", mood: "cloud" };
}

/** Prix formaté, avec plus de décimales pour les petites valeurs. */
export function formatPrice(value, currency = "EUR") {
  const digits = value >= 10_000 ? 0 : value >= 1 ? 2 : 6;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPercent(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)} %`;
}

/** 1234 → "1,2 k" */
export function compactNumber(value) {
  return new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(value);
}

/** Secondes → "mm:ss" */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/**
 * Agrège les langages des repos (hors forks) en pourcentages, triés.
 * Les langages au-delà de `max` sont regroupés dans "Autres".
 */
export function languageShares(repos, max = 5) {
  const counts = new Map();
  for (const repo of repos) {
    if (repo.fork || !repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return [];

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, max);
  const rest = sorted.slice(max).reduce((sum, [, n]) => sum + n, 0);
  if (rest > 0) top.push(["Autres", rest]);

  return top.map(([name, n]) => ({ name, percent: Math.round((n / total) * 1000) / 10 }));
}

/** Les N repos (hors forks) les plus étoilés. */
export function topRepos(repos, count = 4) {
  return repos
    .filter((repo) => !repo.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, count);
}

/** Couleur stable par nom (hash du nom → teinte). */
export function colorFor(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return `hsl(${hash} 65% 55%)`;
}

/** Échappe le HTML pour injecter du texte venant d'une API sans risque de XSS. */
export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

/** Réduit une longue série à `count` points (pour les sparklines). */
export function downsample(values, count) {
  if (values.length <= count) return values;
  const step = (values.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => values[Math.round(i * step)]);
}

/** Chemins SVG d'une sparkline : `line` (le tracé) et `area` (le remplissage dessous). */
export function sparkPath(values, width, height, padding = 2) {
  if (values.length < 2) return { line: "", area: "", min: values[0] ?? 0, max: values[0] ?? 0 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => [
    padding + (i * (width - 2 * padding)) / (values.length - 1),
    padding + (height - 2 * padding) * (1 - (v - min) / range),
  ]);
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const last = points.at(-1)[0].toFixed(1);
  const first = points[0][0].toFixed(1);
  return { line, area: `${line} L${last} ${height} L${first} ${height} Z`, min, max };
}

/** "il y a 3 heures" */
export function timeAgo(date, now = Date.now()) {
  const seconds = Math.round((new Date(date).getTime() - now) / 1000);
  const units = [
    ["year", 31_536_000], ["month", 2_592_000], ["week", 604_800],
    ["day", 86_400], ["hour", 3_600], ["minute", 60],
  ];
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "à l'instant";
}

/** Heure, minutes, secondes dans un fuseau donné ("local" = fuseau du navigateur). */
export function timeParts(date, timeZone = "local") {
  const options = { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" };
  if (timeZone && timeZone !== "local") options.timeZone = timeZone;
  const parts = new Intl.DateTimeFormat("en-GB", options).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { h: get("hour") % 24, m: get("minute"), s: get("second") };
}

/** Date locale → "AAAA-MM-JJ" (sert de clé pour les habitudes). */
export function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Grille de calendrier : 42 jours (6 semaines), semaine commençant le lundi. */
export function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - offset + i);
    return { date, inMonth: date.getMonth() === month };
  });
}

/** Numéro de semaine ISO 8601. */
export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86_400_000 + 1) / 7);
}

/** Série de jours consécutifs cochés. Si aujourd'hui n'est pas encore coché, la série d'hier compte. */
export function streak(days, today = new Date()) {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days[toDateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days[toDateKey(cursor)]) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

/** Ajoute https:// si besoin et refuse tout ce qui n'est pas http(s) (javascript:, data:…). */
export function normalizeUrl(input) {
  const raw = String(input).trim();
  if (!raw) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withProtocol);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function normalizeText(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Score de recherche floue (palette de commandes). `null` = pas de correspondance.
 * Une sous-chaîne exacte gagne ; sinon les lettres doivent apparaître dans l'ordre.
 */
export function fuzzyScore(query, text) {
  const q = normalizeText(query).trim();
  if (!q) return 0;
  const t = normalizeText(text);
  const index = t.indexOf(q);
  if (index !== -1) return 1000 - index * 5 - (t.length - q.length);

  let score = 0;
  let from = 0;
  let previous = -2;
  for (const char of q.replace(/\s+/g, "")) {
    const found = t.indexOf(char, from);
    if (found === -1) return null;
    score += found === previous + 1 ? 10 : 1;
    if (found === 0 || t[found - 1] === " ") score += 5;
    previous = found;
    from = found + 1;
  }
  return score;
}

export function hexToHsl(hex) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? [...value].map((c) => c + c).join("") : value;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }) {
  const sat = s / 100;
  const light = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Décale la teinte d'une couleur : sert à dériver les couleurs secondaires de l'accent. */
export function shiftHue(hex, degrees) {
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, h: (hsl.h + degrees + 360) % 360 });
}
