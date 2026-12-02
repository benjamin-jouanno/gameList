const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = Number(process.env.PORT) || 3000;
const publicDirectory = path.join(__dirname, "public");
const dependencyAssets = new Map([
  ["/fonts/manrope-400.woff2", path.join(__dirname, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-400-normal.woff2")],
  ["/fonts/manrope-500.woff2", path.join(__dirname, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-500-normal.woff2")],
  ["/fonts/manrope-600.woff2", path.join(__dirname, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-600-normal.woff2")],
  ["/fonts/manrope-700.woff2", path.join(__dirname, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-700-normal.woff2")],
  ["/fonts/jetbrains-mono-400.woff2", path.join(__dirname, "node_modules", "@fontsource", "jetbrains-mono", "files", "jetbrains-mono-latin-400-normal.woff2")],
  ["/fonts/press-start-2p-400.woff2", path.join(__dirname, "node_modules", "@fontsource", "press-start-2p", "files", "press-start-2p-latin-400-normal.woff2")],
  ...["arrow-up-right", "check", "chevron-right", "circle-check", "circle-play", "gamepad-2", "library-big", "plus", "search", "sparkles", "trash-2", "wand-sparkles", "x"]
    .map((icon) => [
      `/icons/${icon}.svg`,
      path.join(__dirname, "node_modules", "lucide-static", "icons", `${icon}.svg`),
    ]),
]);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(data));
}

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

async function handleApi(request, response, url) {
  if (url.pathname === "/api/search" && request.method === "GET") {
    const query = (url.searchParams.get("q") || "").trim();
    if (!query || query.length > 100) {
      sendJson(response, 400, { error: "Enter a game name (up to 100 characters)." });
      return;
    }

    const parameters = new URLSearchParams({ term: query, l: "fr", cc: "FR" });
    const result = await getSteamJson(
      `https://store.steampowered.com/api/storesearch/?${parameters}`,
    );

    sendJson(response, 200, {
      items: (result.items || [])
        .filter((item) => item.type === "app")
        .slice(0, 8)
        .map((item) => ({
          id: item.id,
          name: item.name,
          image: item.tiny_image,
        })),
    });
    return;
  }

  const gameMatch = url.pathname.match(/^\/api\/games\/(\d+)$/);
  if (gameMatch && request.method === "GET") {
    const appId = gameMatch[1];
    const parameters = new URLSearchParams({ appids: appId, l: "fr", cc: "FR" });
    const result = await getSteamJson(
      `https://store.steampowered.com/api/appdetails?${parameters}`,
    );
    const entry = result[appId];

    if (!entry || !entry.success || !entry.data) {
      sendJson(response, 404, { error: "Game details were not available from Steam." });
      return;
    }

    const game = entry.data;
    sendJson(response, 200, {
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
    });
    return;
  }

  sendJson(response, 404, { error: "API endpoint not found." });
}

function serveStatic(response, pathname) {
  const dependencyAsset = dependencyAssets.get(pathname);
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = dependencyAsset || path.resolve(publicDirectory, `.${requestedPath}`);

  if (!dependencyAsset && !filePath.startsWith(`${publicDirectory}${path.sep}`)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end(error.code === "ENOENT" ? "Not found" : "Unable to read file");
      return;
    }

    response.writeHead(200, {
      "Cache-Control": "no-cache",
      "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(content);
  });
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname.startsWith("/api/")) {
    handleApi(request, response, url).catch((error) => {
      console.error("API request failed:", error.message);
      if (!response.headersSent) {
        sendJson(response, 502, { error: "Game search is temporarily unavailable. Try again." });
      }
    });
    return;
  }

  if (request.method !== "GET") {
    response.writeHead(405, { Allow: "GET" });
    response.end("Method not allowed");
    return;
  }

  serveStatic(response, url.pathname);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Game Todo is listening on port ${port}`);
});
