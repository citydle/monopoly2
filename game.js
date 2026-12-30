// ========== STATE ==========
let board = JSON.parse(JSON.stringify(DEFAULT_BOARD));
let chanceCards = JSON.parse(JSON.stringify(DEFAULT_CHANCE));
let chestCards = JSON.parse(JSON.stringify(DEFAULT_CHEST));
let players = [];
let currentPlayerIndex = 0;
let gameStarted = false;
let canRoll = true;
let doublesCount = 0;
let editingSpaceId = null;

const PLAYER_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#eab308", "#a855f7", "#f97316"];

// ========== DOM ==========
const setupScreen = document.getElementById("setup-screen");
const gameScreen = document.getElementById("game-screen");
const boardPreview = document.getElementById("board-preview");
const gameBoard = document.getElementById("game-board");
const playerSetup = document.getElementById("player-setup");
const spaceEditor = document.getElementById("space-editor");
const chanceList = document.getElementById("chance-list");
const chestList = document.getElementById("chest-list");

// ========== INIT ==========
function init() {
  loadFromLocalStorage();
  renderPlayerSetup();
  renderBoard(boardPreview, true);
  renderCardsEditor();
  bindEvents();
}

function bindEvents() {
  document.getElementById("add-player-btn").addEventListener("click", addPlayerRow);
  document.getElementById("start-game-btn").addEventListener("click", startGame);
  document.getElementById("reset-defaults-btn").addEventListener("click", resetDefaults);
  document.getElementById("save-space-btn").addEventListener("click", saveSpace);
  document.getElementById("cancel-space-btn").addEventListener("click", () => {
    spaceEditor.classList.add("hidden");
    editingSpaceId = null;
  });
  document.getElementById("add-chance-btn").addEventListener("click", () => addCard("chance"));
  document.getElementById("add-chest-btn").addEventListener("click", () => addCard("chest"));
  document.getElementById("roll-btn").addEventListener("click", rollDice);
  document.getElementById("end-turn-btn").addEventListener("click", endTurn);
  document.getElementById("back-to-setup-btn").addEventListener("click", backToSetup);
  document.getElementById("modal-ok").addEventListener("click", hideModal);
}

// ========== PLAYERS SETUP ==========
function renderPlayerSetup() {
  if (players.length === 0) {
    players = [
      { name: "Player 1", type: "human", color: PLAYER_COLORS[0], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [] },
      { name: "Player 2", type: "ai", color: PLAYER_COLORS[1], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [] },
      { name: "Player 3", type: "human", color: PLAYER_COLORS[2], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [] },
      { name: "Player 4", type: "ai", color: PLAYER_COLORS[3], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [] }
    ];
  }
  playerSetup.innerHTML = "";
  players.forEach((p, i) => {
    const row = document.createElement("div");
    row.className = "player-row";
    row.innerHTML = `
      <span class="color-dot" style="background:${p.color}"></span>
      <input type="text" value="${p.name}" data-idx="${i}" class="player-name" />
      <select data-idx="${i}" class="player-type">
        <option value="human" ${p.type === "human" ? "selected" : ""}>Human</option>
        <option value="ai" ${p.type === "ai" ? "selected" : ""}>AI</option>
      </select>
      <button class="btn secondary remove-player" data-idx="${i}" ${players.length <= 4 ? "disabled" : ""}>✕</button>
    `;
    playerSetup.appendChild(row);
  });

  playerSetup.querySelectorAll(".player-name").forEach(inp => {
    inp.addEventListener("change", e => {
      players[+e.target.dataset.idx].name = e.target.value || `Player ${+e.target.dataset.idx + 1}`;
    });
  });
  playerSetup.querySelectorAll(".player-type").forEach(sel => {
    sel.addEventListener("change", e => {
      players[+e.target.dataset.idx].type = e.target.value;
    });
  });
  playerSetup.querySelectorAll(".remove-player").forEach(btn => {
    btn.addEventListener("click", e => {
      const idx = +e.target.dataset.idx;
      if (players.length > 4) {
        players.splice(idx, 1);
        renderPlayerSetup();
      }
    });
  });
}

function addPlayerRow() {
  if (players.length >= 6) return;
  const color = PLAYER_COLORS[players.length % PLAYER_COLORS.length];
  players.push({
    name: `Player ${players.length + 1}`,
    type: "human",
    color,
    money: 1500,
    position: 0,
    inJail: false,
    jailTurns: 0,
    properties: []
  });
  renderPlayerSetup();
  if (players.length >= 6) document.getElementById("add-player-btn").disabled = true;
}

// ========== BOARD RENDER ==========
function renderBoard(container, editable = false) {
  container.innerHTML = "";
  // Create 11×11 grid cells; only the perimeter is used
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const cell = document.createElement("div");
      cell.className = "space";
      // Find which board index lives here
      let space = null;
      for (let i = 0; i < 40; i++) {
        const pos = getGridPos(i);
        if (pos.row === r && pos.col === c) {
          space = board[i];
          break;
        }
      }
      if (!space) {
        // center area
        cell.style.background = "#0f172a";
        cell.style.border = "none";
        if (r === 5 && c === 5) {
          cell.innerHTML = `<div style="font-size:0.7rem;color:#64748b;text-align:center">CUSTOM<br>MONOPOLY</div>`;
        }
        container.appendChild(cell);
        continue;
      }

      cell.dataset.id = space.id;
      if (space.color) cell.classList.add(space.color);
      if (space.type === "go") cell.classList.add("go", "corner");
      else if (space.type === "corner") {
        cell.classList.add("corner");
        if (space.name.toLowerCase().includes("jail")) cell.classList.add("jail");
        if (space.name.toLowerCase().includes("free")) cell.classList.add("free");
        if (space.name.toLowerCase().includes("go to")) cell.classList.add("gotojail");
      }
      if (space.type === "railroad") cell.classList.add("railroad");
      if (space.type === "utility") cell.classList.add("utility");

      let html = "";
      if (space.color) html += `<div class="color-bar"></div>`;
      html += `<div class="name">${space.name}</div>`;
      if (space.price > 0 && space.type !== "tax") {
        html += `<div class="price">$${space.price}</div>`;
      } else if (space.type === "tax") {
        html += `<div class="price">Pay $${space.price}</div>`;
      }
      html += `<div class="tokens" data-space="${space.id}"></div>`;
      cell.innerHTML = html;

      if (editable) {
        cell.addEventListener("click", () => openSpaceEditor(space.id));
      }
      container.appendChild(cell);
    }
  }
}

function openSpaceEditor(id) {
  editingSpaceId = id;
  const s = board[id];
  document.getElementById("editor-title").textContent = `Edit: ${s.name}`;
  document.getElementById("edit-name").value = s.name;
  document.getElementById("edit-type").value = s.type;
  document.getElementById("edit-price").value = s.price;
  document.getElementById("edit-rent").value = s.rent;
  document.getElementById("edit-color").value = s.color || "";
  spaceEditor.classList.remove("hidden");
}

function saveSpace() {
  if (editingSpaceId === null) return;
  const s = board[editingSpaceId];
  s.name = document.getElementById("edit-name").value.trim() || s.name;
  s.type = document.getElementById("edit-type").value;
  s.price = parseInt(document.getElementById("edit-price").value) || 0;
  s.rent = parseInt(document.getElementById("edit-rent").value) || 0;
  s.color = document.getElementById("edit-color").value;
  spaceEditor.classList.add("hidden");
  editingSpaceId = null;
  renderBoard(boardPreview, true);
  saveToLocalStorage();
}

// ========== CARDS EDITOR ==========
function renderCardsEditor() {
  chanceList.innerHTML = "";
  chestList.innerHTML = "";
  chanceCards.forEach((c, i) => chanceList.appendChild(createCardItem(c, i, "chance")));
  chestCards.forEach((c, i) => chestList.appendChild(createCardItem(c, i, "chest")));
}

function createCardItem(card, index, type) {
  const div = document.createElement("div");
  div.className = "card-item";
  div.innerHTML = `
    <textarea data-type="${type}" data-idx="${index}" class="card-text">${card.text}</textarea>
    <div class="money-row">
      Money change:
      <input type="number" value="${card.money || 0}" data-type="${type}" data-idx="${index}" class="card-money" />
    </div>
    <button class="btn secondary remove-card" data-type="${type}" data-idx="${index}">Remove</button>
  `;
  div.querySelector(".card-text").addEventListener("change", e => {
    const arr = type === "chance" ? chanceCards : chestCards;
    arr[+e.target.dataset.idx].text = e.target.value;
  });
  div.querySelector(".card-money").addEventListener("change", e => {
    const arr = type === "chance" ? chanceCards : chestCards;
    arr[+e.target.dataset.idx].money = parseInt(e.target.value) || 0;
  });
  div.querySelector(".remove-card").addEventListener("click", e => {
    const arr = type === "chance" ? chanceCards : chestCards;
    arr.splice(+e.target.dataset.idx, 1);
    renderCardsEditor();
  });
  return div;
}

function addCard(type) {
  const arr = type === "chance" ? chanceCards : chestCards;
  arr.push({ text: "New card – edit me", money: 0 });
  renderCardsEditor();
}

// ========== GAME ==========
function startGame() {
  // sync player names/types
  playerSetup.querySelectorAll(".player-name").forEach(inp => {
    players[+inp.dataset.idx].name = inp.value || `Player ${+inp.dataset.idx + 1}`;
  });
  playerSetup.querySelectorAll(".player-type").forEach(sel => {
    players[+sel.dataset.idx].type = sel.value;
  });

  if (players.length < 4 || players.length > 6) {
    alert("Please have 4–6 players.");
    return;
  }

  // reset player state
  players.forEach(p => {
    p.money = 1500;
    p.position = 0;
    p.inJail = false;
    p.jailTurns = 0;
    p.properties = [];
  });

  currentPlayerIndex = 0;
  doublesCount = 0;
  canRoll = true;
  gameStarted = true;

  setupScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  renderBoard(gameBoard, false);
  updateUI();
  saveToLocalStorage();

  // if first player is AI, auto play
  setTimeout(() => maybeAITurn(), 600);
}

function backToSetup() {
  if (!confirm("Return to setup? Current game progress will be lost.")) return;
  gameStarted = false;
  gameScreen.classList.add("hidden");
  setupScreen.classList.remove("hidden");
  renderBoard(boardPreview, true);
  renderPlayerSetup();
}

function updateUI() {
  const p = players[currentPlayerIndex];
  document.getElementById("current-player-name").textContent = p.name + (p.type === "ai" ? " (AI)" : "");
  document.getElementById("current-player-name").style.color = p.color;
  document.getElementById("current-player-money").textContent = `$${p.money}`;

  // players list
  const list = document.getElementById("players-list");
  list.innerHTML = "";
  players.forEach((pl, i) => {
    const card = document.createElement("div");
    card.className = "player-card" + (i === currentPlayerIndex ? " active" : "");
    card.innerHTML = `
      <div class="dot" style="background:${pl.color}"></div>
      <div class="info">
        <div class="name">${pl.name}${pl.type === "ai" ? " 🤖" : ""}</div>
        <div class="money">$${pl.money} • pos ${pl.position}</div>
      </div>
    `;
    list.appendChild(card);
  });

  // tokens on board
  document.querySelectorAll(".tokens").forEach(t => (t.innerHTML = ""));
  players.forEach(pl => {
    const container = gameBoard.querySelector(`.tokens[data-space="${pl.position}"]`);
    if (container) {
      const tok = document.createElement("div");
      tok.className = "token";
      tok.style.background = pl.color;
      container.appendChild(tok);
    }
  });

  document.getElementById("roll-btn").disabled = !canRoll || p.type === "ai";
  document.getElementById("end-turn-btn").disabled = canRoll;
  document.getElementById("action-area").innerHTML = "";
}

function rollDice() {
  if (!canRoll) return;
  const p = players[currentPlayerIndex];
  if (p.type === "ai") return;

  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  document.getElementById("dice-display").textContent = `🎲 ${d1}  🎲 ${d2}`;

  handleDiceResult(d1, d2);
}

function handleDiceResult(d1, d2) {
  const p = players[currentPlayerIndex];
  const total = d1 + d2;
  const isDoubles = d1 === d2;

  if (p.inJail) {
    if (isDoubles) {
      p.inJail = false;
      p.jailTurns = 0;
      showModal("Out of Jail!", `${p.name} rolled doubles and is free!`);
      movePlayer(total);
    } else {
      p.jailTurns++;
      if (p.jailTurns >= 3) {
        p.money -= 50;
        p.inJail = false;
        p.jailTurns = 0;
        showModal("Paid to leave Jail", `${p.name} paid $50 after 3 turns.`);
        movePlayer(total);
      } else {
        showModal("Still in Jail", `${p.name} did not roll doubles. (${p.jailTurns}/3)`);
        canRoll = false;
        updateUI();
        return;
      }
    }
  } else {
    if (isDoubles) {
      doublesCount++;
      if (doublesCount >= 3) {
        p.inJail = true;
        p.position = 10;
        doublesCount = 0;
        canRoll = false;
        showModal("Go to Jail!", "Rolled doubles three times in a row.");
        updateUI();
        return;
      }
    } else {
      doublesCount = 0;
    }
    movePlayer(total);
  }

  canRoll = isDoubles && !p.inJail;
  updateUI();
}

function movePlayer(steps) {
  const p = players[currentPlayerIndex];
  let newPos = p.position + steps;
  if (newPos >= 40) {
    newPos -= 40;
    p.money += 200;
    showModal("Passed GO", `${p.name} collected $200.`);
  }
  p.position = newPos;
  updateUI();
  setTimeout(() => resolveSpace(), 400);
}

function resolveSpace() {
  const p = players[currentPlayerIndex];
  const space = board[p.position];

  if (space.type === "go") {
    // already handled passing
  } else if (space.type === "tax") {
    p.money -= space.price;
    showModal("Tax", `${p.name} paid $${space.price} tax.`);
  } else if (space.type === "chance") {
    drawCard("chance");
  } else if (space.type === "chest") {
    drawCard("chest");
  } else if (space.type === "corner" && space.name.toLowerCase().includes("go to")) {
    p.position = 10;
    p.inJail = true;
    showModal("Go to Jail", `${p.name} is sent to Jail.`);
  } else if (space.type === "property" || space.type === "railroad" || space.type === "utility") {
    handlePropertyLanding(space);
  }

  updateUI();
  // if AI and still can act, continue
  setTimeout(() => maybeAITurn(), 700);
}

function handlePropertyLanding(space) {
  const p = players[currentPlayerIndex];
  const owner = players.find(pl => pl.properties.includes(space.id));

  if (!owner) {
    // can buy?
    if (p.money >= space.price) {
      if (p.type === "ai") {
        // simple AI: buy if money > price * 1.5 or random
        if (p.money > space.price * 1.8 || Math.random() > 0.4) {
          buyProperty(space);
        } else {
          document.getElementById("action-area").innerHTML = `<p>${p.name} (AI) declined to buy ${space.name}.</p>`;
        }
      } else {
        document.getElementById("action-area").innerHTML = `
          <p>Unowned: <strong>${space.name}</strong> – $${space.price}</p>
          <button class="btn primary" id="buy-btn">Buy</button>
          <button class="btn secondary" id="decline-btn">Decline</button>
        `;
        document.getElementById("buy-btn").onclick = () => buyProperty(space);
        document.getElementById("decline-btn").onclick = () => {
          document.getElementById("action-area").innerHTML = `<p>Declined ${space.name}.</p>`;
        };
      }
    } else {
      document.getElementById("action-area").innerHTML = `<p>Cannot afford ${space.name} ($${space.price}).</p>`;
    }
  } else if (owner !== p) {
    // pay rent
    let rent = space.rent;
    if (space.type === "railroad") {
      const ownedRails = owner.properties.filter(id => board[id].type === "railroad").length;
      rent = 25 * Math.pow(2, ownedRails - 1);
    } else if (space.type === "utility") {
      const ownedUtils = owner.properties.filter(id => board[id].type === "utility").length;
      const diceTotal = 7; // approximate; real game uses last roll
      rent = ownedUtils === 1 ? diceTotal * 4 : diceTotal * 10;
    }
    p.money -= rent;
    owner.money += rent;
    showModal("Rent Paid", `${p.name} paid $${rent} rent to ${owner.name} for ${space.name}.`);
  } else {
    document.getElementById("action-area").innerHTML = `<p>You own ${space.name}.</p>`;
  }
}

function buyProperty(space) {
  const p = players[currentPlayerIndex];
  p.money -= space.price;
  p.properties.push(space.id);
  document.getElementById("action-area").innerHTML = `<p>${p.name} bought <strong>${space.name}</strong> for $${space.price}.</p>`;
  updateUI();
}

function drawCard(type) {
  const deck = type === "chance" ? chanceCards : chestCards;
  if (deck.length === 0) return;
  const card = deck[Math.floor(Math.random() * deck.length)];
  const p = players[currentPlayerIndex];

  let msg = card.text;
  if (card.money) {
    p.money += card.money;
    msg += `\n\nMoney change: ${card.money > 0 ? "+" : ""}$${card.money}`;
  }
  if (card.goToJail) {
    p.position = 10;
    p.inJail = true;
    msg += "\n\nSent to Jail.";
  }
  if (card.moveTo !== undefined) {
    if (card.moveTo < p.position) p.money += 200; // passed GO
    p.position = card.moveTo;
    msg += `\n\nMoved to ${board[card.moveTo].name}.`;
  }
  if (card.moveRel) {
    let newPos = p.position + card.moveRel;
    if (newPos < 0) newPos += 40;
    p.position = newPos;
  }
  if (card.getOutOfJail) {
    // simplified: just note it
    msg += "\n\n(You may keep this card – feature simplified.)";
  }

  showModal(type === "chance" ? "Chance" : "Community Chest", msg);
  updateUI();
}

function endTurn() {
  doublesCount = 0;
  currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
  canRoll = true;
  updateUI();
  setTimeout(() => maybeAITurn(), 500);
}

function maybeAITurn() {
  const p = players[currentPlayerIndex];
  if (!gameStarted || p.type !== "ai" || !canRoll) return;

  // AI rolls
  setTimeout(() => {
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    document.getElementById("dice-display").textContent = `🎲 ${d1}  🎲 ${d2}`;
    handleDiceResult(d1, d2);

    // after resolving, if no more rolls needed, end turn after short delay
    setTimeout(() => {
      if (!canRoll) {
        endTurn();
      } else {
        // doubles – roll again
        maybeAITurn();
      }
    }, 1800);
  }, 800);
}

// ========== MODAL ==========
function showModal(title, body) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").textContent = body;
  document.getElementById("modal").classList.remove("hidden");
}

function hideModal() {
  document.getElementById("modal").classList.add("hidden");
}

// ========== STORAGE ==========
function saveToLocalStorage() {
  try {
    localStorage.setItem("customMonopoly", JSON.stringify({
      board, chanceCards, chestCards, players: players.map(p => ({
        name: p.name, type: p.type, color: p.color
      }))
    }));
  } catch (e) {}
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem("customMonopoly");
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.board) board = data.board;
    if (data.chanceCards) chanceCards = data.chanceCards;
    if (data.chestCards) chestCards = data.chestCards;
    if (data.players && data.players.length >= 4) {
      players = data.players.map((p, i) => ({
        name: p.name,
        type: p.type || "human",
        color: p.color || PLAYER_COLORS[i],
        money: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        properties: []
      }));
    }
  } catch (e) {}
}

function resetDefaults() {
  if (!confirm("Reset board and cards to classic Monopoly defaults?")) return;
  board = JSON.parse(JSON.stringify(DEFAULT_BOARD));
  chanceCards = JSON.parse(JSON.stringify(DEFAULT_CHANCE));
  chestCards = JSON.parse(JSON.stringify(DEFAULT_CHEST));
  renderBoard(boardPreview, true);
  renderCardsEditor();
  saveToLocalStorage();
}

// ========== START ==========
init();
