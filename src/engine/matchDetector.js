import { CANDY_COLORS, GRID_SIZE, SPECIAL_TYPES } from './constants.js';

/**
 * Creates a fresh candy entity.
 */
export function createCandy(color, special = SPECIAL_TYPES.NONE, idCounter = null) {
  const id = idCounter ? idCounter.next++ : Math.random().toString(36).slice(2, 10);
  return {
    id,
    color: special === SPECIAL_TYPES.COLOR_BOMB ? null : color,
    special,
  };
}

/**
 * Returns true if the cell can hold a candy (not blocked and not frosting).
 */
export function isCellPlayable(cell) {
  return Boolean(cell && !cell.blocked && cell.frosting <= 0);
}

/**
 * Returns true if the candy inside this cell can be swapped by the player.
 */
export function isCellSwappable(cell) {
  return isCellPlayable(cell) && !cell.locked && Boolean(cell.candy);
}

/**
 * Finds all horizontal and vertical runs of >= 3 matching regular-colored candies.
 * Merges overlapping runs of the same color into match groups and determines any special spawn.
 *
 * @param {Array<Array<object>>} board
 * @param {Array<{r:number, c:number}>} preferredPositions - Swap endpoints to anchor special spawns
 * @returns {Array<{cells: Array<{r:number,c:number}>, color: string, spawnSpecial: string, spawnAt: {r:number,c:number}|null}>}
 */
export function findMatchGroups(board, preferredPositions = []) {
  const hRuns = [];
  const vRuns = [];

  // Horizontal runs
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const cell = board[r][c];
      const color = isCellPlayable(cell) && cell.candy ? cell.candy.color : null;
      if (!color) {
        c++;
        continue;
      }
      let end = c + 1;
      while (
        end < GRID_SIZE &&
        isCellPlayable(board[r][end]) &&
        board[r][end].candy &&
        board[r][end].candy.color === color
      ) {
        end++;
      }
      if (end - c >= 3) {
        const coords = [];
        for (let x = c; x < end; x++) coords.push({ r, c: x });
        hRuns.push({ color, coords, len: end - c, dir: 'h' });
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const cell = board[r][c];
      const color = isCellPlayable(cell) && cell.candy ? cell.candy.color : null;
      if (!color) {
        r++;
        continue;
      }
      let end = r + 1;
      while (
        end < GRID_SIZE &&
        isCellPlayable(board[end][c]) &&
        board[end][c].candy &&
        board[end][c].candy.color === color
      ) {
        end++;
      }
      if (end - r >= 3) {
        const coords = [];
        for (let y = r; y < end; y++) coords.push({ r: y, c });
        vRuns.push({ color, coords, len: end - r, dir: 'v' });
      }
      r = end;
    }
  }

  const allRuns = [...hRuns, ...vRuns];
  if (allRuns.length === 0) return [];

  // Union-find / connected components for runs that share at least one cell
  const runCount = allRuns.length;
  const visited = new Array(runCount).fill(false);
  const coordKey = (p) => `${p.r},${p.c}`;

  const cellToRuns = new Map();
  allRuns.forEach((run, idx) => {
    for (const p of run.coords) {
      const k = coordKey(p);
      if (!cellToRuns.has(k)) cellToRuns.set(k, []);
      cellToRuns.get(k).push(idx);
    }
  });

  const groups = [];
  for (let i = 0; i < runCount; i++) {
    if (visited[i]) continue;
    const queue = [i];
    visited[i] = true;
    const groupRuns = [];
    const cellMap = new Map();

    while (queue.length > 0) {
      const cur = queue.shift();
      const run = allRuns[cur];
      groupRuns.push(run);
      for (const p of run.coords) {
        const k = coordKey(p);
        cellMap.set(k, p);
        for (const neighborIdx of cellToRuns.get(k)) {
          if (!visited[neighborIdx] && allRuns[neighborIdx].color === run.color) {
            visited[neighborIdx] = true;
            queue.push(neighborIdx);
          }
        }
      }
    }

    const cells = Array.from(cellMap.values());
    const maxH = groupRuns.filter((r) => r.dir === 'h').reduce((m, r) => Math.max(m, r.len), 0);
    const maxV = groupRuns.filter((r) => r.dir === 'v').reduce((m, r) => Math.max(m, r.len), 0);

    let spawnSpecial = SPECIAL_TYPES.NONE;
    if (maxH >= 5 || maxV >= 5) {
      spawnSpecial = SPECIAL_TYPES.COLOR_BOMB;
    } else if (maxH >= 3 && maxV >= 3) {
      spawnSpecial = SPECIAL_TYPES.WRAPPED;
    } else if (maxH === 4) {
      spawnSpecial = SPECIAL_TYPES.STRIPED_V;
    } else if (maxV === 4) {
      spawnSpecial = SPECIAL_TYPES.STRIPED_H;
    }

    let spawnAt = null;
    if (spawnSpecial !== SPECIAL_TYPES.NONE) {
      // Prefer one of the player's swap endpoints if it belongs to this match group
      for (const pref of preferredPositions) {
        if (cellMap.has(coordKey(pref))) {
          spawnAt = { r: pref.r, c: pref.c };
          break;
        }
      }
      // For L/T wrapped matches without preferred match, pick intersection cell
      if (!spawnAt && spawnSpecial === SPECIAL_TYPES.WRAPPED) {
        for (const p of cells) {
          if ((cellToRuns.get(coordKey(p)) || []).length >= 2) {
            spawnAt = { r: p.r, c: p.c };
            break;
          }
        }
      }
      // Fallback: middle cell of the longest run
      if (!spawnAt) {
        const longest = groupRuns.slice().sort((a, b) => b.len - a.len)[0];
        const mid = longest.coords[Math.floor(longest.coords.length / 2)];
        spawnAt = { r: mid.r, c: mid.c };
      }
    }

    groups.push({
      color: groupRuns[0].color,
      cells,
      spawnSpecial,
      spawnAt,
    });
  }

  return groups;
}

/**
 * Checks whether swapping two adjacent cells (r1,c1) and (r2,c2) is a valid move.
 */
export function isValidSwap(board, r1, c1, r2, c2) {
  if (
    r1 < 0 || r1 >= GRID_SIZE || c1 < 0 || c1 >= GRID_SIZE ||
    r2 < 0 || r2 >= GRID_SIZE || c2 < 0 || c2 >= GRID_SIZE
  ) {
    return false;
  }
  const dist = Math.abs(r1 - r2) + Math.abs(c1 - c2);
  if (dist !== 1) return false;

  const cellA = board[r1][c1];
  const cellB = board[r2][c2];
  if (!isCellSwappable(cellA) || !isCellSwappable(cellB)) return false;

  const a = cellA.candy;
  const b = cellB.candy;

  // Color bomb swapped with any candy is always valid
  if (a.special === SPECIAL_TYPES.COLOR_BOMB || b.special === SPECIAL_TYPES.COLOR_BOMB) {
    return true;
  }

  // Any two special candies swapped together form a special combo
  if (a.special !== SPECIAL_TYPES.NONE && b.special !== SPECIAL_TYPES.NONE) {
    return true;
  }

  // Temporarily swap to test match creation
  cellA.candy = b;
  cellB.candy = a;
  const groups = findMatchGroups(board);
  cellA.candy = a;
  cellB.candy = b;

  return groups.length > 0;
}

/**
 * Returns all valid swap pairs on the board.
 * @returns {Array<{r1:number, c1:number, r2:number, c2:number}>}
 */
export function findPossibleMoves(board) {
  const moves = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c + 1 < GRID_SIZE && isValidSwap(board, r, c, r, c + 1)) {
        moves.push({ r1: r, c1: c, r2: r, c2: c + 1 });
      }
      if (r + 1 < GRID_SIZE && isValidSwap(board, r, c, r + 1, c)) {
        moves.push({ r1: r, c1: c, r2: r + 1, c2: c });
      }
    }
  }
  return moves;
}

/**
 * Builds an 8x8 board from a level config with no initial matches and at least 1 valid move.
 */
export function createBoardForLevel(level, rng = Math.random, idCounter = { next: 1 }) {
  const colors = CANDY_COLORS.slice(0, level.colorCount || 6);
  const blockedSet = new Set((level.blocked || []).map(([r, c]) => `${r},${c}`));
  const jellyMap = new Map((level.jelly || []).map(([r, c, layers]) => [`${r},${c}`, layers ?? 1]));
  const frostingMap = new Map((level.frosting || []).map(([r, c, hp]) => [`${r},${c}`, hp ?? 1]));
  const lockSet = new Set((level.locks || []).map(([r, c]) => `${r},${c}`));

  const buildGrid = () => {
    const grid = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const key = `${r},${c}`;
        const blocked = blockedSet.has(key);
        const frosting = blocked ? 0 : (frostingMap.get(key) || 0);
        const jelly = blocked ? 0 : (jellyMap.get(key) || 0);
        const locked = !blocked && frosting === 0 && lockSet.has(key);

        const cell = {
          r,
          c,
          blocked,
          frosting,
          jelly,
          locked,
          candy: null,
        };

        if (!blocked && frosting === 0) {
          // Pick a color that avoids immediate 3-in-a-row horizontally or vertically
          const forbidden = new Set();
          if (
            c >= 2 &&
            row[c - 1].candy &&
            row[c - 2].candy &&
            row[c - 1].candy.color === row[c - 2].candy.color
          ) {
            forbidden.add(row[c - 1].candy.color);
          }
          if (
            r >= 2 &&
            grid[r - 1][c].candy &&
            grid[r - 2][c].candy &&
            grid[r - 1][c].candy.color === grid[r - 2][c].candy.color
          ) {
            forbidden.add(grid[r - 1][c].candy.color);
          }
          const choices = colors.filter((col) => !forbidden.has(col));
          const pool = choices.length > 0 ? choices : colors;
          const color = pool[Math.floor(rng() * pool.length)];
          cell.candy = createCandy(color, SPECIAL_TYPES.NONE, idCounter);
        }

        row.push(cell);
      }
      grid.push(row);
    }
    return grid;
  };

  for (let attempt = 0; attempt < 40; attempt++) {
    const board = buildGrid();
    if (findMatchGroups(board).length === 0 && findPossibleMoves(board).length > 0) {
      return board;
    }
  }

  const fallback = buildGrid();
  shuffleBoardInPlace(fallback, colors, rng, idCounter);
  return fallback;
}

/**
 * Shuffles swappable candies on the board until there are no pre-existing matches
 * and at least one valid move exists.
 */
export function shuffleBoardInPlace(board, activeColors = CANDY_COLORS, rng = Math.random, idCounter = { next: 1 }) {
  const swappableCells = [];
  const candies = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = board[r][c];
      if (isCellSwappable(cell)) {
        swappableCells.push(cell);
        candies.push(cell.candy);
      }
    }
  }

  if (swappableCells.length < 3) return false;

  for (let attempt = 0; attempt < 50; attempt++) {
    // Fisher-Yates shuffle
    for (let i = candies.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candies[i], candies[j]] = [candies[j], candies[i]];
    }
    swappableCells.forEach((cell, idx) => {
      cell.candy = candies[idx];
    });

    if (findMatchGroups(board).length === 0 && findPossibleMoves(board).length > 0) {
      return true;
    }
  }

  // Last-resort constructive guarantee: re-roll colors while avoiding matches, then plant a guaranteed move
  for (const cell of swappableCells) {
    if (cell.candy.special === SPECIAL_TYPES.NONE) {
      cell.candy = createCandy(activeColors[Math.floor(rng() * activeColors.length)], SPECIAL_TYPES.NONE, idCounter);
    }
  }
  // Remove any accidental matches by changing middle tile colors
  for (let pass = 0; pass < 10; pass++) {
    const groups = findMatchGroups(board);
    if (groups.length === 0) break;
    for (const g of groups) {
      const mid = g.cells[Math.floor(g.cells.length / 2)];
      const cell = board[mid.r][mid.c];
      if (isCellSwappable(cell) && cell.candy.special === SPECIAL_TYPES.NONE) {
        const other = activeColors.find((col) => col !== g.color) || activeColors[0];
        cell.candy = createCandy(other, SPECIAL_TYPES.NONE, idCounter);
      }
    }
  }
  return findPossibleMoves(board).length > 0;
}
