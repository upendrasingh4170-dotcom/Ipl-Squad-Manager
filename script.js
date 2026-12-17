// GET HTML ELEMENTS

let selectedTeam = null;
let playingSlots = Array(12).fill(null);
let impactPlayer = null;
let activeFilter = "All";
let draggedPlayer = null;
let dragSource = null;
let draggedSlotIndex = null;

// DOM Elements
const teamsContainer = document.getElementById("teams-container");
const selectedTeamName = document.getElementById("selected-team-name");
const availablePlayersContainer = document.getElementById("available-players");
const playingXIContainer = document.getElementById("playing-xi");
const availableCount = document.getElementById("available-count");
const playingCount = document.getElementById("playing-count");
const impactPlayerContainer = document.getElementById("impact-player");
const playerSearch = document.getElementById("player-search");

// Display IPL Teams
function displayTeams() {
  teamsContainer.innerHTML = "";

  IPL_TEAMS.forEach((team) => {
    const card = document.createElement("div");
    card.className = "team-card";

    if (selectedTeam && selectedTeam.id === team.id) {
      card.classList.add("active");
    }

    card.innerHTML = `
            <h3>${team.name}</h3>
            <p>${team.id}</p>
        `;

    card.addEventListener("click", () => selectTeam(team));
    teamsContainer.appendChild(card);
  });
}

// Select Team
function selectTeam(team) {
  selectedTeam = team;
  playingSlots = Array(12).fill(null);
  impactPlayer = null;
  activeFilter = "All";
  draggedPlayer = null;
  dragSource = null;

  selectedTeamName.textContent = team.name;

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "All");
  });

  displayTeams();
  renderAll();
}

// Get Team Players
function getTeamPlayers() {
  if (!selectedTeam) return [];

  return IPL_PLAYERS.filter((player) => player.team === selectedTeam.id);
}

// Display Available Players

const playerImageCache = {};

async function getPlayerImage(playerName) {
  if (playerImageCache[playerName] !== undefined) {
    return playerImageCache[playerName];
  }
  const savedImage = localStorage.getItem("player_image_" + playerName);

  if (savedImage) {
    playerImageCache[playerName] = savedImage;
    return savedImage;
  }

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(playerName + " cricketer")}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=200&format=json&origin=*`;

    const response = await fetch(url);
    const data = await response.json();

    const pages = data.query?.pages;
    const page = pages ? Object.values(pages)[0] : null;

    const image = page?.thumbnail?.source || null;
    if (image) {
      localStorage.setItem("player_image_" + playerName, image);
    }

    playerImageCache[playerName] = image;
    return image;
  } catch (error) {
    console.log("Player image unavailable:", playerName);
    playerImageCache[playerName] = null;
    return null;
  }
}

function displayAvailablePlayers() {
  availablePlayersContainer.innerHTML = "";

  if (!selectedTeam) {
    availablePlayersContainer.innerHTML = "<p>Please select a team first.</p>";
    availableCount.textContent = "0";
    return;
  }

  const selectedIds = playingSlots.filter(Boolean).map((player) => player.id);

  const searchText = playerSearch.value.toLowerCase();

  const players = getTeamPlayers().filter((player) => {
    const notSelected = !selectedIds.includes(player.id);
    const notImpact = !impactPlayer || impactPlayer.id !== player.id;

    const matchesFilter =
      activeFilter === "All" || player.role === activeFilter;

    const matchesSearch = player.name.toLowerCase().includes(searchText);

    return notSelected && notImpact && matchesFilter && matchesSearch;
  });

  availableCount.textContent = players.length;

  if (players.length === 0) {
    availablePlayersContainer.innerHTML = "<p>No players available.</p>";
    return;
  }

  players.forEach((player) => {
    const card = document.createElement("div");
    card.className = "player-card";
    card.draggable = true;
    card.dataset.playerId = player.id;

    card.innerHTML = `
            <img
                class="player-photo"
                src="https://ui-avatars.com/api/?name=${encodeURIComponent(player.name)}&background=26344c&color=fff&size=128"
                alt="${player.name}"
            >

            <div class="player-info">
                <h4>${player.name}</h4>
                <p>${player.role}</p>
                <small>${player.country}</small>
            </div>

            <div class="player-buttons">
                <button class="add-btn">+ Add</button>
                
            </div>
        `;

    card.addEventListener("dragstart", (event) => {
      draggedPlayer = player;
      dragSource = "available";
      draggedSlotIndex = null;

      event.dataTransfer.setData("text/plain", String(player.id));
      event.dataTransfer.effectAllowed = "move";

      card.classList.add("dragging");
    });

    card.addEventListener("dragend", () => {
      card.classList.remove("dragging");
      clearDragHighlights();
    });

    card.querySelector(".add-btn").addEventListener("click", () => {
      addPlayer(player.id);
    });

    availablePlayersContainer.appendChild(card);
    const playerPhoto = card.querySelector(".player-photo");

    getPlayerImage(player.name).then((imageUrl) => {
      if (imageUrl && playerPhoto.isConnected) {
        playerPhoto.src = imageUrl;
      }
    });
  });
}

// Add Player to First Empty Slot
function addPlayer(playerId) {
  const player = getTeamPlayers().find((p) => p.id === playerId);

  if (!player) return;

  const emptyIndex = playingSlots.findIndex((slot) => slot === null);

  if (emptyIndex === -1) {
    alert("Playing XI is already full!");
    return;
  }

  playingSlots[emptyIndex] = player;
  renderAll();
}

// Display All 11 Playing XI Slots
function displayPlayingXI() {
  playingXIContainer.innerHTML = "";

  playingSlots.forEach((player, index) => {
    const card = document.createElement("div");

    card.dataset.slotIndex = index;

    if (player) {
      card.className = "player-card playing-slot filled-slot";
      card.draggable = true;

      card.innerHTML = `
                <img
    class="player-photo"
    src="https://ui-avatars.com/api/?name=${encodeURIComponent(player.name)}&background=26344c&color=fff&size=128"
    alt="${player.name}"
>

                <div class="player-info">
                    <span class="slot-number">#${index + 1}</span>
                    <h4>${player.name}</h4>
                    <p>${player.role}</p>
                    <small>${player.country}</small>
                </div>
            `;

      card.addEventListener("dragstart", (event) => {
        draggedPlayer = player;
        dragSource = "playing";
        draggedSlotIndex = index;

        event.dataTransfer.setData("text/plain", String(player.id));
        event.dataTransfer.effectAllowed = "move";

        card.classList.add("dragging");
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        clearDragHighlights();
      });
    } else {
      card.className = "playing-slot empty-slot";
      card.innerHTML = `
                <div class="slot-placeholder">
                    <span class="slot-number">#${index + 1}</span>
                    <div class="plus-icon">+</div>
                    <p>Drag player here</p>
                </div>
            `;
    }

    card.addEventListener("dragover", (event) => {
      event.preventDefault();
      card.classList.add("drag-over-slot");
      event.dataTransfer.dropEffect = "move";
    });

    card.addEventListener("dragleave", () => {
      card.classList.remove("drag-over-slot");
    });

    card.addEventListener("drop", (event) => {
      event.preventDefault();
      card.classList.remove("drag-over-slot");

      handleSlotDrop(index);
    });

    playingXIContainer.appendChild(card);
    if (player) {
      const playerPhoto = card.querySelector(".player-photo");

      getPlayerImage(player.name).then((imageUrl) => {
        if (imageUrl && playerPhoto.isConnected) {
          playerPhoto.src = imageUrl;
        }
      });
    }
  });

  const count = playingSlots.filter(Boolean).length;
  playingCount.textContent = `${count}/12`;
}

// Handle Drop into Playing XI Slot
function handleSlotDrop(targetIndex) {
  if (!draggedPlayer || !dragSource) return;

  if (dragSource === "available") {
    const existingIndex = playingSlots.findIndex(
      (player) => player && player.id === draggedPlayer.id,
    );

    if (existingIndex !== -1) return;

    // If occupied, old player automatically returns to Available Players
    playingSlots[targetIndex] = draggedPlayer;
  }

  if (dragSource === "playing") {
    if (draggedSlotIndex === null) return;

    if (draggedSlotIndex === targetIndex) return;

    // Swap players or move into an empty slot
    const temp = playingSlots[targetIndex];

    playingSlots[targetIndex] = playingSlots[draggedSlotIndex];
    playingSlots[draggedSlotIndex] = temp;
  }

  draggedPlayer = null;
  dragSource = null;
  draggedSlotIndex = null;

  renderAll();
}

// Remove Player by Dragging to Available Players
availablePlayersContainer.addEventListener("dragover", (event) => {
  if (dragSource === "playing") {
    event.preventDefault();
    availablePlayersContainer.classList.add("drag-over");
    event.dataTransfer.dropEffect = "move";
  }
});

availablePlayersContainer.addEventListener("dragleave", (event) => {
  if (!availablePlayersContainer.contains(event.relatedTarget)) {
    availablePlayersContainer.classList.remove("drag-over");
  }
});

availablePlayersContainer.addEventListener("drop", (event) => {
  if (dragSource !== "playing") return;

  event.preventDefault();

  availablePlayersContainer.classList.remove("drag-over");

  if (draggedSlotIndex !== null) {
    playingSlots[draggedSlotIndex] = null;
  }

  draggedPlayer = null;
  dragSource = null;
  draggedSlotIndex = null;

  renderAll();
});

// Clear Drag Highlights
function clearDragHighlights() {
  document
    .querySelectorAll(".drag-over-slot, .drag-over")
    .forEach((element) => {
      element.classList.remove("drag-over-slot", "drag-over");
    });
}

// Set Impact Player
function setImpactPlayer(playerId) {
  const player = getTeamPlayers().find((p) => p.id === playerId);

  if (!player) return;

  if (impactPlayer && impactPlayer.id === playerId) return;

  impactPlayer = player;
  renderAll();
}

// Display Impact Player
function displayImpactPlayer() {
  if (!impactPlayer) {
    impactPlayerContainer.innerHTML = `
            <p>No Impact Player selected</p>
        `;
    return;
  }

  impactPlayerContainer.innerHTML = `
        <div class="player-card impact-player-card">
            <img
                class="player-photo"
                src="https://ui-avatars.com/api/?name=${encodeURIComponent(impactPlayer.name)}&background=26344c&color=fff&size=128"
                alt="${impactPlayer.name}"
            >

            <div class="player-info">
                <h4>${impactPlayer.name}</h4>
                <p>${impactPlayer.role}</p>
                <small>${impactPlayer.country}</small>
            </div>

            <button id="remove-impact-btn" class="remove-btn">
                Remove
            </button>
        </div>
    `;

  document.getElementById("remove-impact-btn").addEventListener("click", () => {
    impactPlayer = null;
    renderAll();
  });
}

// Search Players
playerSearch.addEventListener("input", displayAvailablePlayers);

// Player Filters
document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    displayAvailablePlayers();
  });
});

// Clear Playing XI
document.getElementById("clear-btn").addEventListener("click", () => {
  playingSlots = Array(11).fill(null);
  renderAll();
});

// Reset Team Selection
document.getElementById("reset-btn").addEventListener("click", () => {
  playingSlots = Array(11).fill(null);
  impactPlayer = null;
  activeFilter = "All";
  playerSearch.value = "";

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "All");
  });

  renderAll();
});

// Render All Sections
function renderAll() {
  displayAvailablePlayers();
  displayPlayingXI();
  displayImpactPlayer();
}

// Save Lineup
document.getElementById("save-btn").addEventListener("click", () => {
  if (!selectedTeam) {
    alert("Please select a team first!");
    return;
  }

  const count = playingSlots.filter(Boolean).length;

  if (count === 0) {
    alert("Please add players to Playing XI first!");
    return;
  }

  const savedLineups = JSON.parse(localStorage.getItem("savedLineups") || "[]");

  const lineup = {
    id: Date.now(),
    team: selectedTeam.name,
    slots: [...playingSlots],
    players: playingSlots.filter(Boolean),
    impactPlayer: impactPlayer,
    savedAt: new Date().toLocaleString(),
  };

  savedLineups.push(lineup);

  localStorage.setItem("savedLineups", JSON.stringify(savedLineups));

  displaySavedLineups();
  alert("Playing XI saved successfully!");
});

// Display Saved Lineups
function displaySavedLineups() {
  const savedLineupsContainer = document.getElementById("saved-lineups");

  if (!savedLineupsContainer) return;

  const savedLineups = JSON.parse(localStorage.getItem("savedLineups") || "[]");

  savedLineupsContainer.innerHTML = "";

  if (savedLineups.length === 0) {
    savedLineupsContainer.innerHTML = "<p>No saved lineups yet.</p>";
    return;
  }

  savedLineups.forEach((lineup) => {
    const card = document.createElement("div");
    card.className = "saved-lineup-card";

    card.innerHTML = `
            <h4>${lineup.team}</h4>
            <p>${lineup.players.length} Players</p>
            <small>${lineup.savedAt}</small>

            <div class="saved-buttons">
                <button class="load-btn">Load</button>
                <button class="delete-btn">Delete</button>
            </div>
        `;

    card.querySelector(".load-btn").addEventListener("click", () => {
      loadLineup(lineup.id);
    });

    card.querySelector(".delete-btn").addEventListener("click", () => {
      deleteLineup(lineup.id);
    });

    savedLineupsContainer.appendChild(card);
  });
}

// Delete Saved Lineup
function deleteLineup(id) {
  let savedLineups = JSON.parse(localStorage.getItem("savedLineups") || "[]");

  savedLineups = savedLineups.filter((lineup) => lineup.id !== id);

  localStorage.setItem("savedLineups", JSON.stringify(savedLineups));

  displaySavedLineups();
}

// Load Saved Lineup
function loadLineup(id) {
  const savedLineups = JSON.parse(localStorage.getItem("savedLineups") || "[]");

  const lineup = savedLineups.find((item) => item.id === id);

  if (!lineup) return;

  const team = IPL_TEAMS.find((item) => item.name === lineup.team);

  if (!team) {
    alert("Team not found!");
    return;
  }

  selectTeam(team);

  if (Array.isArray(lineup.slots)) {
    playingSlots = [...lineup.slots].slice(0, 12);

    while (playingSlots.length < 12) {
      playingSlots.push(null);
    }
  } else {
    // Support older saved lineups
    playingSlots = [...(lineup.players || [])].slice(0, 12);

    while (playingSlots.length < 12) {
      playingSlots.push(null);
    }
  }

  impactPlayer = lineup.impactPlayer || null;

  renderAll();

  selectedTeamName.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });

  alert("Lineup loaded successfully!");
}

// Initial Setup
displayTeams();
displaySavedLineups();
renderAll();
