const fs = require("node:fs");
const path = require("node:path");
const dependencyAssets = require("../lib/assets");

const publicDirectory = path.join(__dirname, "..", "public");

for (const [url, source] of dependencyAssets) {
  const relativePath = url.slice(1).split("/").join(path.sep);
  const destination = path.join(publicDirectory, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}
