const STORAGE_KEY = "game-todo-library-v1";
const statuses = ["todo", "doing", "done"];
const statusNames = {
  todo: "À jouer",
  doing: "En cours",
  done: "Terminé",
};
const emptyMessages = {
  todo: "Lancez une recherche pour ajouter votre premier jeu.",
  doing: "Glissez un jeu ici quand votre aventure commence.",
  done: "Vos prochaines victoires s’afficheront ici.",
};

const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#game-search");
const searchButton = document.querySelector("#search-button");
const searchResults = document.querySelector("#search-results");
const searchStatus = document.querySelector("#search-status");
const gameDialog = document.querySelector("#game-dialog");
const dialogContent = document.querySelector("#dialog-content");
const toast = document.querySelector("#toast");
let games = loadGames();
let searchTimer;
let searchController;
let searchSequence = 0;
let toastTimer;
let selectedIndex = -1;

function loadGames() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) throw new Error("Le backlog sauvegardé est invalide.");
    return stored.filter((game) =>
      game &&
      Number.isInteger(game.id) &&
      typeof game.name === "string" &&
      statuses.includes(game.status),
    );
  } catch (error) {
    console.error("Impossible de lire le backlog sauvegardé :", error);
    showToast("Le backlog ne peut pas être lu. Vérifiez les paramètres de stockage du navigateur.");
    return [];
  }
}

function saveGames(nextGames) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextGames));
    games = nextGames;
    return true;
  } catch (error) {
    console.error("Impossible d’enregistrer le backlog :", error);
    showToast("Enregistrement du backlog impossible. L’espace de stockage du navigateur est peut-être plein.");
    return false;
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3500);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeIcon(name, className = "") {
  const icon = makeElement("span", `icon ${className}`.trim());
  icon.dataset.icon = name;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function makeImage(src, alt, className) {
  const image = makeElement("img", className);
  image.src = src || "/fallback.svg";
  image.alt = alt;
  image.loading = "lazy";
  image.addEventListener("error", () => {
    if (!image.src.endsWith("/fallback.svg")) image.src = "/fallback.svg";
  }, { once: true });
  return image;
}

function decodeHtmlEntities(value) {
  const namedEntities = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    quot: "\"",
  };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|apos|gt|lt|quot);/gi, (entity, code) => {
    if (code[0] !== "#") return namedEntities[code.toLowerCase()] || entity;
    const number = code[1].toLowerCase() === "x"
      ? Number.parseInt(code.slice(2), 16)
      : Number.parseInt(code.slice(1), 10);
    return Number.isInteger(number) && number > 0 && number <= 0x10ffff
      ? String.fromCodePoint(number)
      : entity;
  });
}

function updateSearchStatus(message, isError = false) {
  searchStatus.textContent = message;
  searchStatus.classList.toggle("error", isError);
}

async function requestSearch(query, sequence, signal) {
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "La recherche a échoué.");
    if (sequence !== searchSequence) return;

    renderSearchResults(result.items || []);
    updateSearchStatus(result.items?.length ? "" : "Aucun jeu trouvé. Essayez un autre titre.");
  } catch (error) {
    if (error.name === "AbortError" || sequence !== searchSequence) return;
    console.error("La recherche a échoué :", error);
    updateSearchStatus(
      error instanceof TypeError
        ? "Impossible de joindre le serveur. Vérifiez que l’application est lancée, puis réessayez."
        : error.message || "Recherche indisponible. Réessayez.",
      true,
    );
  }
}

function startSearch(query) {
  clearTimeout(searchTimer);
  if (searchController) searchController.abort();
  const sequence = ++searchSequence;
  searchController = new AbortController();
  updateSearchStatus("Recherche dans le catalogue Steam…");
  searchInput.setAttribute("aria-expanded", "true");
  requestSearch(query, sequence, searchController.signal);
}

function renderSearchResults(results) {
  searchResults.replaceChildren();
  selectedIndex = -1;

  for (const result of results) {
    const alreadyAdded = games.some((game) => game.id === result.id);
    const option = makeElement("button", "suggestion");
    option.id = `suggestion-${result.id}`;
    option.type = "button";
    option.role = "option";
    option.setAttribute("aria-selected", "false");
    option.append(makeImage(result.image, "", "suggestion-image"));
    option.append(makeElement("span", "suggestion-name", result.name));
    const action = makeElement("span", "suggestion-action");
    if (alreadyAdded) action.textContent = "Ajouté";
    else action.append(makeIcon("plus"));
    option.append(action);
    option.disabled = alreadyAdded;
    if (alreadyAdded) option.setAttribute("aria-label", `${result.name}, déjà ajouté`);
    else {
      option.setAttribute("aria-label", `Ajouter ${result.name}`);
      option.addEventListener("click", () => addGame(result, option));
    }
    searchResults.append(option);
  }

  const hasResults = searchResults.childElementCount > 0;
  searchInput.setAttribute("aria-expanded", String(hasResults));
  searchInput.setAttribute("aria-activedescendant", "");
}

async function addGame(result, button) {
  button.disabled = true;
  button.querySelector(".suggestion-action").textContent = "…";

  try {
    const response = await fetch(`/api/games/${result.id}`);
    const details = await response.json();
    if (!response.ok) throw new Error(details.error || "Impossible de charger la fiche du jeu.");
    if (games.some((game) => game.id === details.id)) {
      button.querySelector(".suggestion-action").textContent = "Ajouté";
      showToast(`${details.name} est déjà dans votre backlog.`);
      return;
    }

    if (!saveGames([...games, { ...details, status: "todo", addedAt: Date.now() }])) {
      button.disabled = false;
      button.querySelector(".suggestion-action").replaceChildren(makeIcon("plus"));
      return;
    }

    renderBoard();
    searchInput.value = "";
    clearSuggestions();
    showToast(`${details.name} ajouté à « À jouer ».`);
  } catch (error) {
    console.error("Impossible d’ajouter le jeu :", error);
    button.disabled = false;
    button.querySelector(".suggestion-action").replaceChildren(makeIcon("plus"));
    showToast(error.message || "Impossible d’ajouter ce jeu. Réessayez.");
  }
}

function clearSuggestions() {
  searchResults.replaceChildren();
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.setAttribute("aria-activedescendant", "");
  selectedIndex = -1;
}

function renderBoard() {
  for (const status of statuses) {
    const column = document.querySelector(`[data-status="${status}"]`);
    const list = column.querySelector(`[data-list="${status}"]`);
    const sortMode = column.querySelector(".column-sort").value;
    const compareByName = (first, second) =>
      first.name.localeCompare(second.name, "fr", { sensitivity: "base" });
    const gamesInStatus = games
      .filter((game) => game.status === status)
      .sort((first, second) => {
        if (sortMode === "name") return compareByName(first, second);

        const firstAddedAt = Number(first.addedAt) || 0;
        const secondAddedAt = Number(second.addedAt) || 0;
        const direction = sortMode === "oldest" ? 1 : -1;
        return direction * (firstAddedAt - secondAddedAt) || compareByName(first, second);
      });
    list.replaceChildren();

    if (!gamesInStatus.length) {
      list.append(makeElement("p", "empty-state", emptyMessages[status]));
    } else {
      for (const game of gamesInStatus) {
        const card = makeElement("article", "game-card");
        card.dataset.gameId = String(game.id);
        card.draggable = true;
        const openButton = makeElement("button", "game-card-open");
        openButton.type = "button";
        openButton.setAttribute("aria-label", `Voir la fiche de ${game.name}`);
        openButton.append(makeImage(game.image, "", "game-image"));
        openButton.append(makeElement("span", "game-name", game.name));
        openButton.addEventListener("click", () => openGameDetails(game.id));
        card.append(openButton);

        const nextStatus = statuses[(statuses.indexOf(status) + 1) % statuses.length];
        const moveButton = makeElement("button", "game-move-button");
        moveButton.type = "button";
        moveButton.setAttribute("aria-label", `Déplacer ${game.name} vers ${statusNames[nextStatus]}`);
        moveButton.append(makeElement("span", "", `Vers ${statusNames[nextStatus]}`), makeIcon("chevron-right"));
        moveButton.addEventListener("click", () => {
          if (!updateGameStatus(game.id, nextStatus)) return;
          document.querySelector(`[data-game-id="${game.id}"] .game-move-button`)?.focus();
        });
        card.append(moveButton);

        card.addEventListener("dragstart", (event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/game-todo-id", String(game.id));
          card.classList.add("is-dragging");
        });
        card.addEventListener("dragend", () => {
          card.classList.remove("is-dragging");
          document.querySelectorAll(".status-column.drag-over").forEach((column) => {
            column.classList.remove("drag-over");
          });
        });
        list.append(card);
      }
    }

    document.querySelector(`#${status}-count`).textContent = String(gamesInStatus.length);
  }

  const totalGames = games.length;
  const completedGames = games.filter((game) => game.status === "done").length;
  const completionPercent = totalGames ? Math.round((completedGames / totalGames) * 100) : 0;
  const progress = document.querySelector("#completion-progress");
  document.querySelector("#total-count").textContent = String(totalGames).padStart(2, "0");
  document.querySelector("#completed-count").textContent = String(completedGames);
  document.querySelector("#completion-rate").textContent = `${completionPercent}%`;
  document.querySelector("#progress-fill").style.width = `${completionPercent}%`;
  progress.setAttribute("aria-valuenow", String(completionPercent));
  progress.setAttribute("aria-valuetext", `${completedGames} jeux terminés sur ${totalGames}`);
}

function openGameDetails(id) {
  const game = games.find((item) => item.id === id);
  if (!game) return;
  renderGameDetails(game);
  if (!gameDialog.open) gameDialog.showModal();
}

function renderGameDetails(game) {
  dialogContent.replaceChildren();
  dialogContent.append(makeImage(game.image, `${game.name} — jaquette`, "detail-image"));

  const body = makeElement("div", "detail-body");
  body.append(makeElement("p", "detail-kicker", statusNames[game.status]));
  body.append(makeElement("h2", "detail-title", game.name));
  if (game.description) body.append(makeElement("p", "detail-description", decodeHtmlEntities(game.description)));

  const metadata = [
    ["Date de sortie", game.releaseDate],
    ["Développeur", game.developers?.join(", ")],
    ["Éditeur", game.publishers?.join(", ")],
    ["Genres", game.genres?.join(", ")],
    ["Plateformes", game.platforms?.map((platform) => platform[0].toUpperCase() + platform.slice(1)).join(", ")],
    ["Prix", game.price],
    ["Note Metacritic", game.metacriticScore ? `${game.metacriticScore}/100` : ""],
  ].filter(([, value]) => value);

  if (metadata.length) {
    const list = makeElement("dl", "detail-meta");
    for (const [label, value] of metadata) {
      list.append(makeElement("dt", "", label));
      list.append(makeElement("dd", "", value));
    }
    body.append(list);
  }

  const actions = makeElement("div", "detail-actions");
  const statusLabel = makeElement("label", "status-label", "Statut");
  const statusSelect = makeElement("select", "status-select");
  statusSelect.setAttribute("aria-label", `Statut de ${game.name}`);
  for (const status of statuses) {
    const option = makeElement("option", "", statusNames[status]);
    option.value = status;
    option.selected = game.status === status;
    statusSelect.append(option);
  }
  statusSelect.addEventListener("change", () => updateGameStatus(game.id, statusSelect.value));
  statusLabel.append(statusSelect);
  actions.append(statusLabel);

  if (game.storeUrl) {
    const storeLink = makeElement("a", "store-link");
    storeLink.append(makeElement("span", "", "Voir sur Steam"), makeIcon("arrow-up-right"));
    storeLink.href = game.storeUrl;
    storeLink.target = "_blank";
    storeLink.rel = "noopener noreferrer";
    actions.append(storeLink);
  }

  const remove = makeElement("button", "remove-button");
  remove.append(makeIcon("trash-2"), makeElement("span", "", "Retirer du backlog"));
  remove.type = "button";
  remove.addEventListener("click", () => removeGame(game.id));
  actions.append(remove);
  body.append(actions);
  dialogContent.append(body);
}

function updateGameStatus(id, status) {
  const currentGame = games.find((game) => game.id === id);
  if (!currentGame || currentGame.status === status) return false;

  const nextGames = games.map((game) => game.id === id ? { ...game, status } : game);
  if (!saveGames(nextGames)) return false;

  renderBoard();
  const updatedGame = games.find((game) => game.id === id);
  if (updatedGame) renderGameDetails(updatedGame);
  return true;
}

for (const sortSelect of document.querySelectorAll(".column-sort")) {
  sortSelect.addEventListener("change", renderBoard);
}

for (const column of document.querySelectorAll(".status-column")) {
  column.addEventListener("dragover", (event) => {
    if (!event.dataTransfer.types.includes("text/game-todo-id")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    column.classList.add("drag-over");
  });

  column.addEventListener("dragleave", (event) => {
    if (!column.contains(event.relatedTarget)) column.classList.remove("drag-over");
  });

  column.addEventListener("drop", (event) => {
    if (!event.dataTransfer.types.includes("text/game-todo-id")) return;
    event.preventDefault();
    column.classList.remove("drag-over");

    const gameId = Number(event.dataTransfer.getData("text/game-todo-id"));
    if (Number.isInteger(gameId)) updateGameStatus(gameId, column.dataset.status);
  });
}

function removeGame(id) {
  const name = games.find((game) => game.id === id)?.name;
  if (saveGames(games.filter((game) => game.id !== id))) {
    renderBoard();
    gameDialog.close();
    showToast(`${name || "Jeu"} retiré du backlog.`);
  }
}

function highlightSuggestion(index) {
  const options = [...searchResults.querySelectorAll(".suggestion:not(:disabled)")];
  if (!options.length) return;
  selectedIndex = (index + options.length) % options.length;
  for (const option of searchResults.querySelectorAll(".suggestion")) {
    option.classList.remove("selected");
    option.setAttribute("aria-selected", "false");
  }
  const selected = options[selectedIndex];
  selected.classList.add("selected");
  selected.setAttribute("aria-selected", "true");
  searchInput.setAttribute("aria-activedescendant", selected.id || "");
  selected.scrollIntoView({ block: "nearest" });
}

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  clearTimeout(searchTimer);
  searchSequence += 1;
  if (searchController) searchController.abort();
  clearSuggestions();
  updateSearchStatus("");

  if (query.length < 2) {
    if (query.length === 1) updateSearchStatus("Saisissez au moins 2 caractères.");
    return;
  }

  updateSearchStatus("Recherche…");
  searchTimer = setTimeout(() => {
    startSearch(query);
  }, 350);
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (query.length < 2) {
    updateSearchStatus("Saisissez au moins 2 caractères.");
    searchInput.focus();
    return;
  }
  startSearch(query);
});

searchInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" && searchResults.childElementCount) {
    event.preventDefault();
    highlightSuggestion(selectedIndex + 1);
  } else if (event.key === "ArrowUp" && searchResults.childElementCount) {
    event.preventDefault();
    highlightSuggestion(selectedIndex < 0 ? 0 : selectedIndex - 1);
  } else if (event.key === "Enter" && selectedIndex >= 0) {
    event.preventDefault();
    searchResults.querySelectorAll(".suggestion:not(:disabled)")[selectedIndex]?.click();
  } else if (event.key === "Escape") {
    clearSuggestions();
    updateSearchStatus("");
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-section")) clearSuggestions();
});

document.querySelector("#dialog-close").addEventListener("click", () => gameDialog.close());
gameDialog.addEventListener("click", (event) => {
  if (event.target === gameDialog) gameDialog.close();
});

renderBoard();
