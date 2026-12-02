const path = require("node:path");

const rootDirectory = path.join(__dirname, "..");

module.exports = new Map([
  ["/fonts/manrope-400.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-400-normal.woff2")],
  ["/fonts/manrope-500.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-500-normal.woff2")],
  ["/fonts/manrope-600.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-600-normal.woff2")],
  ["/fonts/manrope-700.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "manrope", "files", "manrope-latin-700-normal.woff2")],
  ["/fonts/jetbrains-mono-400.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "jetbrains-mono", "files", "jetbrains-mono-latin-400-normal.woff2")],
  ["/fonts/press-start-2p-400.woff2", path.join(rootDirectory, "node_modules", "@fontsource", "press-start-2p", "files", "press-start-2p-latin-400-normal.woff2")],
  ...["arrow-up-right", "check", "chevron-right", "circle-check", "circle-play", "gamepad-2", "library-big", "plus", "search", "sparkles", "trash-2", "wand-sparkles", "x"]
    .map((icon) => [
      `/icons/${icon}.svg`,
      path.join(rootDirectory, "node_modules", "lucide-static", "icons", `${icon}.svg`),
    ]),
]);
