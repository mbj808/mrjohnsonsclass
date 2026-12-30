import { BOARDS, DEFAULT_BOARD_ID, getBoard } from "./boards/index.js";
import { shuffle } from "./rng.js";

const STORE_KEY = "whos-that-game-v2";

const screens = {
  home: document.getElementById("screen-home"),
  boards: document.getElementById("screen-boards"),
  pick: document.getElementById("screen-pick"),
  play: document.getElementById("screen-play"),
};

const state = {
  boardId: DEFAULT_BOARD_ID,
  cards: [],
  mysteryId: null,
  flipped: {},
  mysteryHidden: false,
  guessMode: false,
  pendingGuessId: null,
};

function $(id) {
  return document.getElementById(id);
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !data.boardId || !data.mysteryId || !Array.isArray(data.cards)) return false;
    Object.assign(state, data);
    return true;
  } catch (e) {
    return false;
  }
}

function fixedCards(board) {
  return board.pool.slice(0, board.boardSize);
}

function startBoard(board) {
  state.boardId = board.id;
  state.cards = shuffle(fixedCards(board));
  state.mysteryId = null;
  state.flipped = {};
  state.mysteryHidden = false;
  state.guessMode = false;
  state.pendingGuessId = null;
  save();
}

function currentBoard() {
  return getBoard(state.boardId);
}

function cardById(id) {
  return state.cards.find((c) => c.id === id);
}

function renderBoardList() {
  const list = $("board-list");
  list.innerHTML = "";
  BOARDS.forEach((board) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "board-option" + (board.id === state.boardId ? " is-on" : "");
    btn.innerHTML = `<strong>${board.title}</strong><span>${board.blurb}</span><em>${board.boardSize} cards</em>`;
    btn.addEventListener("click", () => {
      state.boardId = board.id;
      renderBoardList();
    });
    list.appendChild(btn);
  });
}

function renderPick() {
  const board = currentBoard();
  const grid = $("pick-grid");
  grid.classList.toggle("few-cards", state.cards.length <= 20);
  grid.innerHTML = "";
  state.cards.forEach((card) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick-card";
    btn.innerHTML = `${board.drawCard(card)}<span class="name">${card.name}</span>`;
    btn.addEventListener("click", () => chooseMystery(card.id));
    grid.appendChild(btn);
  });
}

function chooseMystery(id) {
  state.mysteryId = id;
  state.mysteryHidden = false;
  state.flipped = {};
  state.guessMode = false;
  save();
  renderPlay();
  showScreen("play");
}

function renderPlay() {
  const board = currentBoard();
  $("play-board").textContent = board.title;
  const up = state.cards.filter((c) => !state.flipped[c.id]).length;
  $("play-left").textContent = up + " still up";

  const mystery = cardById(state.mysteryId);
  $("mystery-art").innerHTML = mystery ? board.drawCard(mystery) : "";
  $("mystery-name").textContent = state.mysteryHidden ? "Hidden" : mystery ? mystery.name : "???";
  $("mystery-toggle").textContent = state.mysteryHidden ? "Show" : "Hide";
  $("mystery-panel").classList.toggle("is-hidden", state.mysteryHidden);
  $("guess-banner").hidden = !state.guessMode;
  $("btn-guess").textContent = state.guessMode ? "Cancel guess" : "Make a guess";

  const grid = $("play-grid");
  grid.classList.toggle("few-cards", state.cards.length <= 20);
  grid.innerHTML = "";
  state.cards.forEach((card) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const down = !!state.flipped[card.id];
    btn.className = "play-card" + (down ? " is-down" : "") + (state.guessMode ? " guess-mode" : "");
    btn.setAttribute("aria-label", down ? card.name + ", flipped down" : card.name);
    btn.innerHTML = `${board.drawCard(card)}<span class="card-back" aria-hidden="true"></span><span class="name">${card.name}</span>`;
    btn.addEventListener("click", () => onCardTap(card.id));
    grid.appendChild(btn);
  });
}

function onCardTap(id) {
  if (state.guessMode) {
    openGuess(id);
    return;
  }
  state.flipped[id] = !state.flipped[id];
  save();
  renderPlay();
}

function openGuess(id) {
  const card = cardById(id);
  const board = currentBoard();
  state.pendingGuessId = id;
  $("guess-name").textContent = card.name;
  $("guess-face").innerHTML = board.drawCard(card);
  $("guess-ask").hidden = false;
}

function burstConfetti() {
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bits = Array.from({ length: 140 }, () => ({
    x: Math.random() * innerWidth,
    y: -20 - Math.random() * innerHeight * 0.3,
    r: 4 + Math.random() * 5,
    c: ["#ff6b6b", "#ffe566", "#3ddc97", "#4dabf7", "#845ef7", "#ff8cc8"][Math.floor(Math.random() * 6)],
    v: 2 + Math.random() * 4,
    a: Math.random() * 6,
  }));
  let frames = 0;
  function tick() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits.forEach((b) => {
      b.y += b.v;
      b.x += Math.sin(b.a);
      b.a += 0.1;
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, b.r, b.r * 0.6);
    });
    frames++;
    if (frames < 120) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  tick();
}

function beginBoard(board) {
  startBoard(board);
  renderPick();
  showScreen("pick");
}

function playAgain() {
  $("win").hidden = true;
  $("guess-ask").hidden = true;
  beginBoard(currentBoard());
}

function changeBoard() {
  $("win").hidden = true;
  $("guess-ask").hidden = true;
  renderBoardList();
  showScreen("boards");
}

function goHome() {
  $("win").hidden = true;
  showScreen("home");
}

function renderIdeas() {
  const list = $("ideas-list");
  list.innerHTML = "";
  currentBoard().questionIdeas.forEach((q) => {
    const li = document.createElement("li");
    li.textContent = q;
    list.appendChild(li);
  });
}

$("btn-new").addEventListener("click", () => {
  state.boardId = DEFAULT_BOARD_ID;
  renderBoardList();
  showScreen("boards");
});
$("btn-how").addEventListener("click", () => {
  $("howto").hidden = false;
});
$("howto-open").addEventListener("click", () => {
  $("howto").hidden = false;
});
$("howto-close").addEventListener("click", () => {
  $("howto").hidden = true;
});
$("boards-back").addEventListener("click", () => showScreen("home"));
$("boards-go").addEventListener("click", () => beginBoard(currentBoard()));
$("btn-surprise").addEventListener("click", () => {
  const card = state.cards[Math.floor(Math.random() * state.cards.length)];
  chooseMystery(card.id);
});
$("mystery-toggle").addEventListener("click", () => {
  state.mysteryHidden = !state.mysteryHidden;
  save();
  renderPlay();
});
$("btn-guess").addEventListener("click", () => {
  state.guessMode = !state.guessMode;
  renderPlay();
});
$("btn-ideas").addEventListener("click", () => {
  renderIdeas();
  $("ideas").hidden = false;
});
$("ideas-close").addEventListener("click", () => {
  $("ideas").hidden = true;
});
$("btn-reset-flips").addEventListener("click", () => {
  state.flipped = {};
  save();
  renderPlay();
});
$("guess-yes").addEventListener("click", () => {
  $("guess-ask").hidden = true;
  state.guessMode = false;
  burstConfetti();
  $("win").hidden = false;
});
$("guess-no").addEventListener("click", () => {
  $("guess-ask").hidden = true;
  state.guessMode = false;
  if (state.pendingGuessId) state.flipped[state.pendingGuessId] = true;
  save();
  renderPlay();
});
$("btn-again").addEventListener("click", playAgain);
$("btn-change").addEventListener("click", changeBoard);
$("win-again").addEventListener("click", playAgain);
$("win-change").addEventListener("click", changeBoard);
$("win-home").addEventListener("click", goHome);

if (load() && state.mysteryId && cardById(state.mysteryId)) {
  renderPlay();
  showScreen("play");
} else {
  showScreen("home");
}

window.WhosThatDebug = {
  fixedCards,
  getState: () => state,
};
