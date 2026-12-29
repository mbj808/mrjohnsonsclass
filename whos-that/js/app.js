import { BOARDS, DEFAULT_BOARD_ID, getBoard, parseGameCode } from "./boards/index.js";
import { formatCode, hashString, makeGameCode, mulberry32, normalizeCode, shuffle } from "./rng.js";

const STORE_KEY = "whos-that-game-v1";

const screens = {
  home: document.getElementById("screen-home"),
  boards: document.getElementById("screen-boards"),
  code: document.getElementById("screen-code"),
  join: document.getElementById("screen-join"),
  pick: document.getElementById("screen-pick"),
  play: document.getElementById("screen-play"),
};

const state = {
  boardId: DEFAULT_BOARD_ID,
  code: "",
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
    if (!data || !data.code || !data.mysteryId) return false;
    Object.assign(state, data);
    return true;
  } catch (e) {
    return false;
  }
}

function traitCount(cards, key, value) {
  return cards.filter((c) => c.traits[key] === value).length;
}

function balancedPick(pool, size, rand, board) {
  if (pool.length <= size) return shuffle(pool, rand);
  const shuffled = shuffle(pool, rand);
  const picked = [];
  const leftover = [];
  for (const card of shuffled) {
    if (picked.length >= size) {
      leftover.push(card);
      continue;
    }
    const trial = picked.concat(card);
    if (board.id === "monsters" && picked.length >= 8) {
      const colors = {};
      trial.forEach((c) => {
        colors[c.traits.color] = (colors[c.traits.color] || 0) + 1;
      });
      const maxColor = Math.max(...Object.values(colors));
      if (maxColor > 6 && leftover.length + (shuffled.length - picked.length - leftover.length) > size - picked.length) {
        leftover.push(card);
        continue;
      }
    }
    picked.push(card);
  }
  while (picked.length < size && leftover.length) picked.push(leftover.shift());
  return shuffle(picked, rand);
}

function buildCards(code, board) {
  const rand = mulberry32(hashString(code + "|" + board.id));
  const chosen = balancedPick(board.pool, board.boardSize, rand, board);
  return shuffle(chosen, rand);
}

function startWithCode(code, board) {
  state.code = code;
  state.boardId = board.id;
  state.cards = buildCards(code, board);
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
    const countLabel = board.pool.length > board.boardSize
      ? `${board.boardSize} cards from ${board.pool.length}`
      : `${board.boardSize} cards`;
    btn.innerHTML = `<strong>${board.title}</strong><span>${board.blurb}</span><em>${countLabel}</em>`;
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
  $("play-code").textContent = formatCode(state.code);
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

function newGameFromBoard(board) {
  const rand = mulberry32((Math.random() * 1e9) >>> 0);
  const code = makeGameCode(board.codePrefix, rand);
  startWithCode(code, board);
  $("code-display").textContent = formatCode(code);
  $("code-board-label").textContent = "Board: " + board.title;
  showScreen("code");
}

function playAgain() {
  $("win").hidden = true;
  $("guess-ask").hidden = true;
  newGameFromBoard(currentBoard());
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
$("btn-join").addEventListener("click", () => {
  $("join-error").hidden = true;
  $("join-input").value = "";
  showScreen("join");
  $("join-input").focus();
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
$("boards-go").addEventListener("click", () => newGameFromBoard(currentBoard()));
$("code-continue").addEventListener("click", () => {
  renderPick();
  showScreen("pick");
});
$("join-back").addEventListener("click", () => showScreen("home"));
$("join-go").addEventListener("click", joinGame);
$("join-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") joinGame();
});

function joinGame() {
  const parsed = parseGameCode($("join-input").value);
  if (!parsed) {
    $("join-error").hidden = false;
    $("join-error").textContent = "Try a code like M-ZAP4, W-OWL7, H-FOX3, or E-SUN5. The first letter picks the board.";
    return;
  }
  startWithCode(parsed.code, parsed.board);
  renderPick();
  showScreen("pick");
}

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
$("win-again").addEventListener("click", playAgain);
$("win-home").addEventListener("click", goHome);

const params = new URLSearchParams(location.search);
const urlCode = params.get("code");
if (urlCode) {
  const parsed = parseGameCode(urlCode);
  if (parsed) {
    startWithCode(parsed.code, parsed.board);
    renderPick();
    showScreen("pick");
  } else {
    showScreen("home");
  }
} else if (load() && state.cards && state.cards.length && state.mysteryId) {
  const board = currentBoard();
  state.cards = buildCards(state.code, board);
  renderPlay();
  showScreen("play");
} else {
  showScreen("home");
}

window.WhosThatDebug = {
  buildCards,
  parseGameCode,
  formatCode,
  normalizeCode,
  getState: () => state,
};
