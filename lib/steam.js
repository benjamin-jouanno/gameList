async function getSteamJson(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "GameTodo/1.0" },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Steam returned HTTP ${response.status}`);
  }

  return response.json();
}

async function searchGames(query) {
  const parameters = new URLSearchParams({ term: query, l: "fr", cc: "FR" });
  const result = await getSteamJson(
    `https://store.steampowered.com/api/storesearch/?${parameters}`,
  );

  return (result.items || [])
    .filter((item) => item.type === "app")
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      name: item.name,
      image: item.tiny_image,
    }));
}

async function getGameDetails(appId) {
  const parameters = new URLSearchParams({ appids: appId, l: "fr", cc: "FR" });
  const result = await getSteamJson(
    `https://store.steampowered.com/api/appdetails?${parameters}`,
  );
  const entry = result[appId];

  if (!entry || !entry.success || !entry.data) return null;

  const game = entry.data;
  return {
    id: Number(appId),
    name: game.name,
    image: game.header_image || "",
    description: game.short_description || "",
    developers: game.developers || [],
    publishers: game.publishers || [],
    releaseDate: game.release_date?.date || "",
    genres: (game.genres || []).map((genre) => genre.description),
    platforms: Object.entries(game.platforms || {})
      .filter(([, supported]) => supported)
      .map(([platform]) => platform),
    price: game.price_overview?.final_formatted || "",
    metacriticScore: game.metacritic?.score || "",
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
  };
}

module.exports = { searchGames, getGameDetails };
