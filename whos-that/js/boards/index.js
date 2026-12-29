/**
 * Board registry. To add a future board:
 * 1. Create js/boards/your-board.js that exports a board object
 * 2. Import it here and add it to BOARDS
 */
import { monstersBoard } from "./monsters.js";
import { wizardsBoard } from "./wizards.js";
import { hatchetBoard } from "./hatchet.js";
import { esperanzaBoard } from "./esperanza.js";

export const BOARDS = [monstersBoard, wizardsBoard, hatchetBoard, esperanzaBoard];

export const DEFAULT_BOARD_ID = "monsters";

export function getBoard(id) {
  return BOARDS.find((b) => b.id === id) || BOARDS[0];
}

export function getBoardByPrefix(prefix) {
  const p = String(prefix || "").toUpperCase();
  return BOARDS.find((b) => b.codePrefix === p) || null;
}

export function parseGameCode(raw) {
  const code = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) return null;
  const board = getBoardByPrefix(code[0]);
  if (!board) return null;
  return { code, board, seedKey: code };
}
