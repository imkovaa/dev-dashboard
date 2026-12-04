// Appels aux APIs publiques (aucune clé requise). On ne garde que les champs utiles pour alléger le cache.

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const error = new Error(`Erreur HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function fetchWeather(city, units = "metric") {
  const name = city.split(",")[0].trim();
  const geo = await getJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=fr`,
  );
  const place = geo.results?.[0];
  if (!place) throw new Error(`Ville introuvable : ${city}`);

  const imperial = units === "imperial";
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,is_day",
    hourly: "temperature_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "5",
    temperature_unit: imperial ? "fahrenheit" : "celsius",
    wind_speed_unit: imperial ? "mph" : "kmh",
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params}`);
  return {
    place: place.name,
    country: place.country_code,
    current: data.current,
    hourly: data.hourly,
    daily: data.daily,
  };
}

export async function fetchMarkets(ids, currency = "eur") {
  const params = new URLSearchParams({
    vs_currency: currency,
    ids,
    sparkline: "true",
    price_change_percentage: "24h",
  });
  const coins = await getJson(`https://api.coingecko.com/api/v3/coins/markets?${params}`);
  return coins.map((c) => ({
    id: c.id,
    name: c.name,
    symbol: c.symbol,
    image: c.image,
    price: c.current_price,
    change: c.price_change_percentage_24h ?? 0,
    spark: c.sparkline_in_7d?.price ?? [],
  }));
}

export async function fetchGitHub(username) {
  const user = encodeURIComponent(username);
  const [profile, repos, events] = await Promise.all([
    getJson(`https://api.github.com/users/${user}`),
    getJson(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`),
    getJson(`https://api.github.com/users/${user}/events/public?per_page=15`).catch(() => []),
  ]);
  return {
    profile: {
      login: profile.login,
      name: profile.name,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      html_url: profile.html_url,
      public_repos: profile.public_repos,
      followers: profile.followers,
      following: profile.following,
    },
    repos: repos.map((r) => ({
      name: r.name,
      html_url: r.html_url,
      description: r.description,
      language: r.language,
      stargazers_count: r.stargazers_count,
      forks_count: r.forks_count,
      fork: r.fork,
      pushed_at: r.pushed_at,
    })),
    events: events.map((e) => ({
      type: e.type,
      repo: e.repo?.name,
      action: e.payload?.action,
      refType: e.payload?.ref_type,
      size: e.payload?.size ?? e.payload?.commits?.length,
      created_at: e.created_at,
    })),
  };
}

export async function fetchHackerNews(count = 8) {
  const base = "https://hacker-news.firebaseio.com/v0";
  const ids = await getJson(`${base}/topstories.json`);
  const items = await Promise.all(ids.slice(0, count).map((id) => getJson(`${base}/item/${id}.json`)));
  return items.filter(Boolean).map((item) => ({
    id: item.id,
    title: item.title,
    url: item.url,
    score: item.score,
    comments: item.descendants ?? 0,
    time: item.time * 1000,
  }));
}

export async function fetchRates(base = "EUR") {
  const data = await getJson(`https://api.frankfurter.app/latest?from=${encodeURIComponent(base)}`);
  return { base: data.base, date: data.date, rates: { ...data.rates, [data.base]: 1 } };
}
