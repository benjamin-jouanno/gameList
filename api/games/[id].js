const { getGameDetails } = require("../../lib/steam");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const appId = typeof request.query.id === "string" ? request.query.id : "";
  if (!/^\d+$/.test(appId)) {
    return response.status(404).json({ error: "API endpoint not found." });
  }

  try {
    const game = await getGameDetails(appId);
    if (!game) {
      return response.status(404).json({ error: "Game details were not available from Steam." });
    }

    return response.status(200).json(game);
  } catch (error) {
    console.error("Game details are unavailable:", error.message);
    return response.status(502).json({ error: "Game search is temporarily unavailable. Try again." });
  }
};
