/**
 * Board registry. To add a future board:
 * 1. Create js/boards/your-board.js that exports a board object
 * 2. Import it here and add it to BOARDS
 * Each board's pool should be the fixed card set both players will see.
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
