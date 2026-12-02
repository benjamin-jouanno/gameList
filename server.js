const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const dependencyAssets = require("./lib/assets");
const { searchGames, getGameDetails } = require("./lib/steam");

const port = Number(process.env.PORT) || 3000;
const publicDirectory = path.join(__dirname, "public");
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

async function handleApi(request, response, url) {
  if (url.pathname === "/api/search" && request.method === "GET") {
    const query = (url.searchParams.get("q") || "").trim();
    if (!query || query.length > 100) {
      sendJson(response, 400, { error: "Enter a game name (up to 100 characters)." });
      return;
    }

    sendJson(response, 200, { items: await searchGames(query) });
    return;
  }

  const gameMatch = url.pathname.match(/^\/api\/games\/(\d+)$/);
  if (gameMatch && request.method === "GET") {
    const appId = gameMatch[1];
    const game = await getGameDetails(appId);
    if (!game) {
      sendJson(response, 404, { error: "Game details were not available from Steam." });
      return;
    }

    sendJson(response, 200, game);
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
