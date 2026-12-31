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
let lastDiceTotal = 0;

const PLAYER_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#eab308", "#a855f7", "#f97316"];
const HOUSE_COST = { brown: 50, lightblue: 50, pink: 100, orange: 100, red: 150, yellow: 150, green: 200, darkblue: 200 };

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
  board.forEach(s => {
    if (s.mortgage === undefined) s.mortgage = Math.floor((s.price || 0) / 2);
  });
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
      { name: "Player 1", type: "human", color: PLAYER_COLORS[0], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [], houses: {}, hasGetOutOfJail: false },
      { name: "Player 2", type: "ai", color: PLAYER_COLORS[1], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [], houses: {}, hasGetOutOfJail: false },
      { name: "Player 3", type: "human", color: PLAYER_COLORS[2], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [], houses: {}, hasGetOutOfJail: false },
      { name: "Player 4", type: "ai", color: PLAYER_COLORS[3], money: 1500, position: 0, inJail: false, jailTurns: 0, properties: [], houses: {}, hasGetOutOfJail: false }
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
      if (players.length > 4) {
        players.splice(+e.target.dataset.idx, 1);
        renderPlayerSetup();
      }
    });
  });
}

function addPlayerRow() {
  if (players.length >= 6) return;
  players.push({
    name: `Player ${players.length + 1}`,
    type: "human",
    color: PLAYER_COLORS[players.length % PLAYER_COLORS.length],
    money: 1500,
    position: 0,
    inJail: false,
    jailTurns: 0,
    properties: [],
    houses: {},
    hasGetOutOfJail: false
  });
  renderPlayerSetup();
}

// ========== BOARD ==========
function renderBoard(container, editable = false) {
  container.innerHTML = "";
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const cell = document.createElement("div");
      cell.className = "space";
      let space = null;
      for (let i = 0; i < 40; i++) {
        const pos = getGridPos(i);
        if (pos.row === r && pos.col === c) {
          space = board[i];
          break;
        }
      }
      if (!space) {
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
      if (space.price > 0 && space.type !== "tax") html += `<div class="price">$${space.price}</div>`;
      else if (space.type === "tax") html += `<div class="price">Pay $${space.price}</div>`;
      html += `<div class="tokens" data-space="${space.id}"></div>`;
      cell.innerHTML = html;

      if (editable) cell.addEventListener("click", () => openSpaceEditor(space.id));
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

  let mortInput = document.getElementById("edit-mortgage");
  if (!mortInput) {
    const label = document.createElement("label");
    label.innerHTML = `Mortgage Value <input type="number" id="edit-mortgage" min="0" />`;
    document.getElementById("edit-rent").parentElement.after(label);
    mortInput = document.getElementById("edit-mortgage");
  }
  mortInput.value = s.mortgage || Math.floor((s.price || 0) / 2);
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
  s.mortgage = parseInt(document.getElementById("edit-mortgage")?.value) || Math.floor(s.price / 2);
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

  let spaceOptions = `<option value="">— None —</option>`;
  board.forEach(s => {
    if (["property", "railroad", "utility", "go", "corner"].includes(s.type)) {
      spaceOptions += `<option value="${s.id}" ${card.moveTo === s.id ? "selected" : ""}>${s.name}</option>`;
    }
  });

const action = card.goToJail ? "jail" :
               card.moveTo !== undefined && card.moveTo !== null ? "moveTo" :
               card.moveRel !== undefined && card.moveRel !== null ? "moveRel" :
               card.getOutOfJail ? "getOut" : "none";

  div.innerHTML = `
    <textarea class="card-text">${card.text || ""}</textarea>
    <div class="money-row">Money: <input type="number" class="card-money" value="${card.money || 0}" style="width:80px"></div>
    <div style="margin-top:6px;font-size:0.85rem">
      <label>Special Action:
        <select class="card-action">
          <option value="none" ${action === "none" ? "selected" : ""}>None</option>
          <option value="moveTo" ${action === "moveTo" ? "selected" : ""}>Move to a space</option>
          <option value="jail" ${action === "jail" ? "selected" : ""}>Go to Jail</option>
          <option value="moveRel" ${action === "moveRel" ? "selected" : ""}>Move forward/backward</option>
          <option value="getOut" ${action === "getOut" ? "selected" : ""}>Get Out of Jail Free</option>
        </select>
      </label>
    </div>
    <div class="card-extra" style="margin-top:6px;font-size:0.85rem">
      ${action === "moveTo" ? `<label>Go to: <select class="card-moveto">${spaceOptions}</select></label>` : ""}
      ${action === "moveRel" ? `<label>Spaces: <input type="number" class="card-moverel" value="${card.moveRel || 0}" style="width:70px"></label>` : ""}
    </div>
    <button class="btn secondary remove-card" style="margin-top:8px">Remove</button>
  `;

  const arr = type === "chance" ? chanceCards : chestCards;

  div.querySelector(".card-text").addEventListener("change", e => arr[index].text = e.target.value);
  div.querySelector(".card-money").addEventListener("change", e => arr[index].money = parseInt(e.target.value) || 0);

  div.querySelector(".card-action").addEventListener("change", e => {
    const c = arr[index];
    delete c.moveTo; delete c.moveRel; delete c.goToJail; delete c.getOutOfJail;
    const val = e.target.value;
    if (val === "jail") c.goToJail = true;
    if (val === "moveTo") c.moveTo = 0;
    if (val === "moveRel") c.moveRel = -3;   // default value so it is not 0
    if (val === "getOut") c.getOutOfJail = true;
    renderCardsEditor();
  });

  const mt = div.querySelector(".card-moveto");
  if (mt) mt.addEventListener("change", e => arr[index].moveTo = parseInt(e.target.value));

  const mr = div.querySelector(".card-moverel");
  if (mr) mr.addEventListener("change", e => arr[index].moveRel = parseInt(e.target.value) || 0);

  div.querySelector(".remove-card").addEventListener("click", () => {
    arr.splice(index, 1);
    renderCardsEditor();
  });

  return div;
}

function addCard(type) {
  (type === "chance" ? chanceCards : chestCards).push({ text: "New card – edit me", money: 0 });
  renderCardsEditor();
}

// ========== GAME ==========
function startGame() {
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

  players.forEach(p => {
    p.money = 1500;
    p.position = 0;
    p.inJail = false;
    p.jailTurns = 0;
    p.properties = [];
    p.houses = {};
    p.hasGetOutOfJail = false;
    p.isBankrupt = false;
  });

  board.forEach(s => s.mortgaged = false);

  currentPlayerIndex = 0;
  doublesCount = 0;
  canRoll = true;
  gameStarted = true;

  setupScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  renderBoard(gameBoard, false);
  updateUI();
  saveToLocalStorage();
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

  const list = document.getElementById("players-list");
  list.innerHTML = "";
  players.forEach((pl, i) => {
    const card = document.createElement("div");
    card.className = "player-card" + (i === currentPlayerIndex ? " active" : "");
    let propList = pl.properties.map(id => {
      const s = board[id];
      return `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${s.color || '#64748b'};margin-right:3px"></span>`;
    }).join("");
    card.innerHTML = `
      <div class="dot" style="background:${pl.color}"></div>
      <div class="info">
        <div class="name">${pl.name}${pl.type === "ai" ? " 🤖" : ""}${pl.isBankrupt ? " 💀" : ""}</div>
        <div class="money">$${pl.money}</div>
        <div style="margin-top:3px">${propList}</div>
      </div>`;
    list.appendChild(card);
  });

  document.querySelectorAll(".tokens").forEach(t => t.innerHTML = "");
  players.forEach(pl => {
    if (pl.isBankrupt) return;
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

  renderPropertyPanel(p);

  let tradeBtn = document.getElementById("trade-btn");
  if (!tradeBtn) {
    tradeBtn = document.createElement("button");
    tradeBtn.id = "trade-btn";
    tradeBtn.className = "btn secondary";
    tradeBtn.textContent = "Propose Trade";
    tradeBtn.style.marginTop = "0.5rem";
    document.querySelector(".game-controls").prepend(tradeBtn);
    tradeBtn.addEventListener("click", openTradeModal);
  }
  tradeBtn.style.display = (p.type === "human" && !p.isBankrupt) ? "block" : "none";
}

function renderPropertyPanel(p) {
  const area = document.getElementById("action-area");
  if (area.querySelector(".buy-section")) return;

  if (p.type === "ai" || p.isBankrupt) {
    area.innerHTML = "";
    return;
  }

  if (p.properties.length === 0) {
    area.innerHTML = `<p style="color:#94a3b8;font-size:0.9rem">You own no properties yet.</p>`;
    return;
  }

  let html = `<div class="prop-panel"><strong>Your Properties</strong><br>`;
  p.properties.forEach(id => {
    const s = board[id];
    const houses = p.houses[id] || 0;
    const houseText = houses === 5 ? "🏨 Hotel" : (houses > 0 ? `🏠 ${houses}` : "Empty");
    html += `
      <div style="margin:8px 0;padding:8px;background:#0f172a;border-radius:8px;font-size:0.85rem;border-left:4px solid ${s.color || '#64748b'}">
        <strong>${s.name}</strong> ${s.mortgaged ? "<span style='color:#f87171'>(Mortgaged)</span>" : ""}<br>
        <span style="color:#94a3b8">${houseText}</span><br>
        <div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">
          ${!s.mortgaged ? `
            ${s.type === "property" && ownsFullSet(p, s.color) ? `
              <button class="btn secondary" style="font-size:0.75rem;padding:3px 8px" onclick="buildHouse(${id})">+ House</button>
              ${houses > 0 ? `<button class="btn secondary" style="font-size:0.75rem;padding:3px 8px" onclick="sellHouse(${id})">- House</button>` : ""}
            ` : ""}
            <button class="btn secondary" style="font-size:0.75rem;padding:3px 8px" onclick="mortgageProp(${id})">Mortgage</button>
          ` : `
            <button class="btn secondary" style="font-size:0.75rem;padding:3px 8px" onclick="unmortgageProp(${id})">Unmortgage</button>
          `}
        </div>
      </div>`;
  });
  html += `</div>`;
  area.innerHTML = html;
}

// ========== DICE & MOVEMENT ==========
function rollDice() {
  if (!canRoll) return;
  const p = players[currentPlayerIndex];
  if (p.type === "ai") return;

  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  lastDiceTotal = d1 + d2;
  document.getElementById("dice-display").textContent = `🎲 ${d1}  🎲 ${d2}`;
  handleDiceResult(d1, d2);
}

function handleDiceResult(d1, d2) {
  const p = players[currentPlayerIndex];
  const total = d1 + d2;
  lastDiceTotal = total;
  const isDoubles = d1 === d2;

  if (p.inJail) {
    if (p.type === "human" && p.hasGetOutOfJail) {
      if (confirm(`${p.name} is in Jail.\n\nYou have a Get Out of Jail Free card.\nUse it?`)) {
        p.hasGetOutOfJail = false;
        p.inJail = false;
        p.jailTurns = 0;
        showModal("Free!", "You used Get Out of Jail Free.");
        movePlayer(total);
        return;
      }
    }
    if (isDoubles) {
      p.inJail = false;
      p.jailTurns = 0;
      showModal("Out of Jail!", `${p.name} rolled doubles!`);
      movePlayer(total);
    } else {
      p.jailTurns++;
      if (p.jailTurns >= 3) {
        p.money -= 50;
        p.inJail = false;
        p.jailTurns = 0;
        showModal("Paid $50", "Left jail after 3 turns.");
        movePlayer(total);
      } else {
        showModal("Still in Jail", `${p.name} (${p.jailTurns}/3)`);
        canRoll = false;
        updateUI();
      }
    }
    return;
  }

  if (isDoubles) {
    doublesCount++;
    if (doublesCount >= 3) {
      p.inJail = true;
      p.position = 10;
      doublesCount = 0;
      canRoll = false;
      showModal("Go to Jail!", "3 doubles in a row.");
      updateUI();
      return;
    }
  } else {
    doublesCount = 0;
  }

  movePlayer(total);
  canRoll = isDoubles;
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

  if (space.type === "tax") {
    p.money -= space.price;
    if (checkBankruptcy(p)) return;
    showModal("Tax", `Paid $${space.price}`);
  } else if (space.type === "chance") {
    drawCard("chance");
  } else if (space.type === "chest") {
    drawCard("chest");
  } else if (space.type === "corner" && space.name.toLowerCase().includes("go to")) {
    p.position = 10;
    p.inJail = true;
    showModal("Go to Jail", `${p.name} goes to Jail.`);
  } else if (["property", "railroad", "utility"].includes(space.type)) {
    handlePropertyLanding(space);
  }

  updateUI();
  if (p.type === "ai") {
    setTimeout(() => {
      if (canRoll) maybeAITurn();
      else setTimeout(() => endTurn(), 800);
    }, 900);
  }
}

function handlePropertyLanding(space) {
  const p = players[currentPlayerIndex];
  const owner = players.find(pl => pl.properties.includes(space.id));

  if (!owner) {
    if (p.money >= space.price) {
      if (p.type === "ai") {
        if (p.money > space.price * 1.5 || Math.random() > 0.4) buyProperty(space);
        else document.getElementById("action-area").innerHTML = `<p>${p.name} (AI) declined.</p>`;
      } else {
        document.getElementById("action-area").innerHTML = `
          <div class="buy-section" style="padding:14px;background:#0f172a;border-radius:10px;border:2px solid #38bdf8">
            <p style="margin-bottom:12px"><strong>${space.name}</strong><br>Price: <strong style="color:#38bdf8">$${space.price}</strong></p>
            <button class="btn primary" onclick="buyPropertyById(${space.id})">Buy for $${space.price}</button>
            <button class="btn secondary" onclick="declineBuy()">Decline</button>
          </div>`;
      }
    } else {
      document.getElementById("action-area").innerHTML = `<p style="color:#f87171">Cannot afford ${space.name} ($${space.price})</p>`;
    }
  } else if (owner !== p) {
    if (space.mortgaged) {
      document.getElementById("action-area").innerHTML = `<p>${space.name} is mortgaged – no rent.</p>`;
      return;
    }
    let rent = space.rent;
    const houses = owner.houses[space.id] || 0;
    if (space.type === "railroad") {
      const n = owner.properties.filter(id => board[id].type === "railroad").length;
      rent = 25 * Math.pow(2, n - 1);
    } else if (space.type === "utility") {
      const n = owner.properties.filter(id => board[id].type === "utility").length;
      rent = n === 1 ? lastDiceTotal * 4 : lastDiceTotal * 10;
    } else if (houses > 0) {
      const mult = [1, 5, 15, 45, 80, 125];
      rent *= mult[houses] || 1;
    } else if (ownsFullSet(owner, space.color)) {
      rent *= 2;
    }
    p.money -= rent;
    owner.money += rent;
    if (checkBankruptcy(p)) return;
    showModal("Rent", `${p.name} paid $${rent} to ${owner.name}`);
  } else {
    document.getElementById("action-area").innerHTML = `<p>You own ${space.name}.</p>`;
  }
}

function buyPropertyById(id) { buyProperty(board[id]); }

function buyProperty(space) {
  const p = players[currentPlayerIndex];
  if (p.money < space.price) return;
  p.money -= space.price;
  p.properties.push(space.id);
  document.getElementById("action-area").innerHTML = `<p>Bought <strong>${space.name}</strong> for $${space.price}!</p>`;
  updateUI();
}

function declineBuy() {
  document.getElementById("action-area").innerHTML = `<p>Declined.</p>`;
}

// ========== HOUSES & MORTGAGE ==========
function ownsFullSet(player, color) {
  if (!color) return false;
  return board.filter(s => s.color === color).every(s => player.properties.includes(s.id));
}

function buildHouse(id) {
  const p = players[currentPlayerIndex];
  const s = board[id];
  if (!ownsFullSet(p, s.color)) return showModal("Cannot Build", "Need full color set.");
  if (s.mortgaged) return showModal("Cannot Build", "Mortgaged.");
  const cur = p.houses[id] || 0;
  if (cur >= 5) return showModal("Max", "Already hotel.");
  const cost = HOUSE_COST[s.color] || 100;
  if (p.money < cost) return showModal("No money", `Need $${cost}`);
  p.money -= cost;
  p.houses[id] = cur + 1;
  showModal("Built", `${s.name}: ${p.houses[id] === 5 ? "Hotel" : p.houses[id] + " house(s)"}`);
  updateUI();
}

function sellHouse(id) {
  const p = players[currentPlayerIndex];
  const cur = p.houses[id] || 0;
  if (cur <= 0) return;
  const refund = Math.floor((HOUSE_COST[board[id].color] || 100) / 2);
  p.houses[id] = cur - 1;
  p.money += refund;
  showModal("Sold", `Sold house for $${refund}`);
  updateUI();
}

function mortgageProp(id) {
  const p = players[currentPlayerIndex];
  const s = board[id];
  if ((p.houses[id] || 0) > 0) return showModal("Cannot", "Sell houses first.");
  if (s.mortgaged) return;
  const val = s.mortgage || Math.floor(s.price / 2);
  s.mortgaged = true;
  p.money += val;
  showModal("Mortgaged", `${s.name} for $${val}`);
  updateUI();
}

function unmortgageProp(id) {
  const p = players[currentPlayerIndex];
  const s = board[id];
  const val = s.mortgage || Math.floor(s.price / 2);
  const cost = Math.floor(val * 1.1);
  if (p.money < cost) return showModal("No money", `Need $${cost}`);
  p.money -= cost;
  s.mortgaged = false;
  showModal("Unmortgaged", `Paid $${cost}`);
  updateUI();
}

// ========== CARDS ==========
function drawCard(type) {
  const deck = type === "chance" ? chanceCards : chestCards;
  if (!deck.length) return;
  const card = deck[Math.floor(Math.random() * deck.length)];
  const p = players[currentPlayerIndex];
  let msg = card.text || "";

  if (card.money) {
    p.money += card.money;
    msg += `\n\nMoney: ${card.money > 0 ? "+" : ""}$${card.money}`;
  }
  if (card.getOutOfJail) {
    p.hasGetOutOfJail = true;
    msg += "\n\n→ Get Out of Jail Free card received!";
  }
  if (card.goToJail) {
    p.position = 10;
    p.inJail = true;
    msg += "\n\n→ Sent to Jail";
  }
  if (card.moveTo !== undefined && card.moveTo !== null && card.moveTo !== "") {
    const target = parseInt(card.moveTo);
    if (target < p.position) {
      p.money += 200;
      msg += "\n(Passed GO +$200)";
    }
    p.position = target;
    msg += `\n\n→ Moved to ${board[target]?.name || target}`;
  }
  if (card.moveRel) {
    let np = p.position + card.moveRel;
    if (np < 0) np += 40;
    if (np >= 40) np -= 40;
    p.position = np;
    msg += `\n\n→ Moved ${card.moveRel > 0 ? "forward" : "back"} ${Math.abs(card.moveRel)}`;
  }

  showModal(type === "chance" ? "Chance" : "Community Chest", msg);
  updateUI();
  if (card.moveTo !== undefined || card.moveRel) {
    setTimeout(() => resolveSpace(), 600);
  }
}

function checkBankruptcy(player) {
  if (player.money >= 0) return false;

  for (const id of [...player.properties]) {
    while ((player.houses[id] || 0) > 0) {
      player.houses[id]--;
      player.money += Math.floor((HOUSE_COST[board[id].color] || 100) / 2);
    }
  }
  for (const id of player.properties) {
    if (!board[id].mortgaged) {
      board[id].mortgaged = true;
      player.money += board[id].mortgage || Math.floor(board[id].price / 2);
    }
  }

  if (player.money >= 0) {
    showModal("Narrow Escape", `${player.name} sold & mortgaged to survive.`);
    updateUI();
    return false;
  }

  showModal("BANKRUPT!", `${player.name} is out!`);
  player.properties.forEach(id => {
    board[id].mortgaged = false;
    delete player.houses[id];
  });
  player.properties = [];
  player.money = 0;
  player.isBankrupt = true;
  updateUI();
  return true;
}

function endTurn() {
  doublesCount = 0;
  do {
    currentPlayerIndex = (currentPlayerIndex + 1) % players.length;
  } while (players[currentPlayerIndex].isBankrupt);
  canRoll = true;
  updateUI();
  setTimeout(() => maybeAITurn(), 500);
}

function maybeAITurn() {
  const p = players[currentPlayerIndex];
  if (!gameStarted || p.type !== "ai" || !canRoll || p.isBankrupt) return;
  setTimeout(() => {
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    lastDiceTotal = d1 + d2;
    document.getElementById("dice-display").textContent = `🎲 ${d1}  🎲 ${d2}`;
    handleDiceResult(d1, d2);
  }, 800);
}

// ========== MODAL & STORAGE ==========
function showModal(title, body) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").textContent = body;
  document.getElementById("modal").classList.remove("hidden");
}
function hideModal() {
  document.getElementById("modal").classList.add("hidden");
}

function saveToLocalStorage() {
  try {
    localStorage.setItem("customMonopoly", JSON.stringify({
      board, chanceCards, chestCards,
      players: players.map(p => ({ name: p.name, type: p.type, color: p.color }))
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
        name: p.name, type: p.type || "human", color: p.color || PLAYER_COLORS[i],
        money: 1500, position: 0, inJail: false, jailTurns: 0,
        properties: [], houses: {}, hasGetOutOfJail: false, isBankrupt: false
      }));
    }
  } catch (e) {}
}

function resetDefaults() {
  if (!confirm("Reset to classic defaults?")) return;
  board = JSON.parse(JSON.stringify(DEFAULT_BOARD));
  chanceCards = JSON.parse(JSON.stringify(DEFAULT_CHANCE));
  chestCards = JSON.parse(JSON.stringify(DEFAULT_CHEST));
  renderBoard(boardPreview, true);
  renderCardsEditor();
  saveToLocalStorage();
}

// ========== TRADE ==========
function openTradeModal() {
  const current = players[currentPlayerIndex];
  if (current.type !== "human") return;

  let modal = document.getElementById("trade-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "trade-modal";
    modal.className = "trade-modal hidden";
    modal.innerHTML = `
      <div class="trade-content">
        <h3>Propose a Trade</h3>
        <label>Trade with: <select id="trade-partner"></select></label>
        <div class="trade-columns">
          <div class="trade-col">
            <h4>You Offer</h4>
            <div id="offer-props"></div>
            <label>Money: $<input type="number" id="offer-money" value="0" min="0" style="width:80px"></label>
          </div>
          <div class="trade-col">
            <h4>You Request</h4>
            <div id="request-props"></div>
            <label>Money: $<input type="number" id="request-money" value="0" min="0" style="width:80px"></label>
          </div>
        </div>
        <div class="trade-actions">
          <button class="btn secondary" onclick="closeTradeModal()">Cancel</button>
          <button class="btn primary" onclick="submitTrade()">Send Offer</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  const select = document.getElementById("trade-partner");
  select.innerHTML = "";
  players.forEach((pl, i) => {
    if (i === currentPlayerIndex || pl.isBankrupt) return;
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = pl.name + (pl.type === "ai" ? " (AI)" : "");
    select.appendChild(opt);
  });
  select.onchange = renderTradeProps;
  renderTradeProps();
  modal.classList.remove("hidden");
}

function renderTradeProps() {
  const current = players[currentPlayerIndex];
  const partner = players[+document.getElementById("trade-partner").value];
  const offerDiv = document.getElementById("offer-props");
  const requestDiv = document.getElementById("request-props");
  offerDiv.innerHTML = "";
  requestDiv.innerHTML = "";
  current.properties.forEach(id => {
    offerDiv.innerHTML += `<label class="trade-prop"><input type="checkbox" value="${id}" class="offer-check"> ${board[id].name}</label>`;
  });
  partner.properties.forEach(id => {
    requestDiv.innerHTML += `<label class="trade-prop"><input type="checkbox" value="${id}" class="request-check"> ${board[id].name}</label>`;
  });
}

function closeTradeModal() {
  document.getElementById("trade-modal").classList.add("hidden");
}

function submitTrade() {
  const from = players[currentPlayerIndex];
  const to = players[+document.getElementById("trade-partner").value];
  const offerProps = [...document.querySelectorAll(".offer-check:checked")].map(c => +c.value);
  const requestProps = [...document.querySelectorAll(".request-check:checked")].map(c => +c.value);
  const offerMoney = parseInt(document.getElementById("offer-money").value) || 0;
  const requestMoney = parseInt(document.getElementById("request-money").value) || 0;

  if (!offerProps.length && !requestProps.length && !offerMoney && !requestMoney) {
    alert("Empty trade");
    return;
  }
  if (from.money < offerMoney) {
    alert("Not enough money");
    return;
  }

  closeTradeModal();

  if (to.type === "ai") {
    if (aiEvaluateTrade(from, to, offerProps, requestProps, offerMoney, requestMoney)) {
      executeTrade(from, to, offerProps, requestProps, offerMoney, requestMoney);
      showModal("Accepted", `${to.name} (AI) accepted.`);
    } else {
      showModal("Declined", `${to.name} (AI) declined.`);
    }
  } else {
    const msg = `${from.name} offers: ${offerProps.map(id => board[id].name).join(", ") || "nothing"} + $${offerMoney}\nWants: ${requestProps.map(id => board[id].name).join(", ") || "nothing"} + $${requestMoney}\n\nAccept?`;
    if (confirm(msg)) {
      executeTrade(from, to, offerProps, requestProps, offerMoney, requestMoney);
      showModal("Trade Done", "Success!");
    } else {
      showModal("Declined", "Trade declined.");
    }
  }
  updateUI();
}

function executeTrade(from, to, offerProps, requestProps, offerMoney, requestMoney) {
  from.money -= offerMoney; to.money += offerMoney;
  to.money -= requestMoney; from.money += requestMoney;
  offerProps.forEach(id => {
    from.properties = from.properties.filter(x => x !== id);
    to.properties.push(id);
    if (from.houses[id]) { to.houses[id] = from.houses[id]; delete from.houses[id]; }
  });
  requestProps.forEach(id => {
    to.properties = to.properties.filter(x => x !== id);
    from.properties.push(id);
    if (to.houses[id]) { from.houses[id] = to.houses[id]; delete to.houses[id]; }
  });
}

function aiEvaluateTrade(from, to, offerProps, requestProps, offerMoney, requestMoney) {
  let gain = offerMoney, loss = requestMoney;
  offerProps.forEach(id => gain += board[id].price * 0.8);
  requestProps.forEach(id => loss += board[id].price * 0.9);
  return (gain - loss) >= -50 || Math.random() > 0.55;
}

// Global functions for onclick
window.buyPropertyById = buyPropertyById;
window.declineBuy = declineBuy;
window.buildHouse = buildHouse;
window.sellHouse = sellHouse;
window.mortgageProp = mortgageProp;
window.unmortgageProp = unmortgageProp;
window.openTradeModal = openTradeModal;
window.closeTradeModal = closeTradeModal;
window.submitTrade = submitTrade;

// ========== START ==========
init();
