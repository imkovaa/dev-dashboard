// Cache à durée de vie dans localStorage : limite les appels aux APIs (GitHub : 60 requêtes/heure sans token).

const PREFIX = "dashboard:cache:";

export async function cached(key, ttlMs, fetcher) {
  try {
    const entry = JSON.parse(localStorage.getItem(PREFIX + key));
    if (entry && Date.now() - entry.time < ttlMs) return entry.data;
  } catch {
    // Entrée corrompue : on refait l'appel.
  }
  const data = await fetcher();
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ time: Date.now(), data }));
  } catch {
    // Quota plein : on sert la donnée sans la garder.
  }
  return data;
}

export function clearCache() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => localStorage.removeItem(key));
}
