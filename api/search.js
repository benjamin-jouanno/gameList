const { searchGames } = require("../lib/steam");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const query = typeof request.query.q === "string" ? request.query.q.trim() : "";
  if (!query || query.length > 100) {
    return response.status(400).json({ error: "Enter a game name (up to 100 characters)." });
  }

  try {
    const items = await searchGames(query);
    return response.status(200).json({ items });
  } catch (error) {
    console.error("Game search is unavailable:", error.message);
    return response.status(502).json({ error: "Game search is temporarily unavailable. Try again." });
  }
};
