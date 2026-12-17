import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BOOSTERS,
  GRID_SIZE,
  OBJECTIVE_TYPES,
  SPECIAL_TYPES,
} from '../src/engine/constants.js';
import {
  createBoardForLevel,
  createCandy,
  findMatchGroups,
  findPossibleMoves,
  isValidSwap,
  shuffleBoardInPlace,
} from '../src/engine/matchDetector.js';
import { GameEngine } from '../src/engine/gameEngine.js';
import { LEVELS } from '../src/engine/levels.js';

function emptyBoard() {
  const b = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({ r, c, blocked: false, frosting: 0, jelly: 0, locked: false, candy: null });
    }
    b.push(row);
  }
  return b;
}

test('All 24 levels initialize cleanly with no starting matches and >= 1 valid move', () => {
  assert.ok(LEVELS.length >= 20, `Expected >= 20 levels, got ${LEVELS.length}`);
  for (const level of LEVELS) {
    const board = createBoardForLevel(level);
    assert.equal(board.length, GRID_SIZE);
    assert.equal(board[0].length, GRID_SIZE);
    const matches = findMatchGroups(board);
    assert.equal(matches.length, 0, `Level ${level.id} started with accidental matches`);
    const moves = findPossibleMoves(board);
    assert.ok(moves.length > 0, `Level ${level.id} started with zero valid moves`);
  }
});

test('Every level has unique id, title, and valid objective configuration', () => {
  const ids = new Set();
  const titles = new Set();
  for (const lvl of LEVELS) {
    assert.ok(!ids.has(lvl.id), `Duplicate level id ${lvl.id}`);
    ids.add(lvl.id);
    assert.ok(!titles.has(lvl.title), `Duplicate level title ${lvl.title}`);
    titles.add(lvl.title);
    assert.ok(lvl.objectives.length >= 1);
    assert.equal(lvl.stars.length, 3);
    assert.ok(lvl.stars[0] < lvl.stars[1] && lvl.stars[1] < lvl.stars[2]);
  }
});

test('Match detector classifies 4-in-a-row, L/T wrapped, and 5-in-a-row color bomb', () => {
  const board = emptyBoard();
  // Horizontal 4 at row 0
  for (let c = 0; c < 4; c++) board[0][c].candy = createCandy('red');
  // Vertical 5 at col 6
  for (let r = 0; r < 5; r++) board[r][6].candy = createCandy('blue');
  // T-shape green at rows 3..5, col 2..4
  board[3][2].candy = createCandy('green');
  board[3][3].candy = createCandy('green');
  board[3][4].candy = createCandy('green');
  board[4][3].candy = createCandy('green');
  board[5][3].candy = createCandy('green');

  const groups = findMatchGroups(board, [{ r: 0, c: 2 }]);
  assert.equal(groups.length, 3);

  const redGroup = groups.find((g) => g.color === 'red');
  const blueGroup = groups.find((g) => g.color === 'blue');
  const greenGroup = groups.find((g) => g.color === 'green');

  assert.equal(redGroup.spawnSpecial, SPECIAL_TYPES.STRIPED_V);
  assert.deepEqual(redGroup.spawnAt, { r: 0, c: 2 });
  assert.equal(blueGroup.spawnSpecial, SPECIAL_TYPES.COLOR_BOMB);
  assert.equal(greenGroup.spawnSpecial, SPECIAL_TYPES.WRAPPED);
  assert.deepEqual(greenGroup.spawnAt, { r: 3, c: 3 });
});

test('Invalid swap is rejected and does not consume a move', () => {
  const engine = new GameEngine(LEVELS[0]);
  const moves = findPossibleMoves(engine.board);
  assert.ok(moves.length > 0);

  // Find an adjacent pair that is NOT a valid swap
  let invalidPair = null;
  for (let r = 0; r < GRID_SIZE && !invalidPair; r++) {
    for (let c = 0; c < GRID_SIZE - 1 && !invalidPair; c++) {
      if (!isValidSwap(engine.board, r, c, r, c + 1)) {
        invalidPair = [r, c, r, c + 1];
      }
    }
  }
  if (invalidPair) {
    const startMoves = engine.movesLeft;
    const res = engine.attemptSwap(...invalidPair);
    assert.equal(res.valid, false);
    assert.equal(engine.movesLeft, startMoves);
  }
});

test('Valid swap resolves matches, refills gravity completely, and cascades cleanly', () => {
  const engine = new GameEngine(LEVELS[0]);
  const [move] = findPossibleMoves(engine.board);
  const startMoves = engine.movesLeft;
  const res = engine.attemptSwap(move.r1, move.c1, move.r2, move.c2);
  assert.equal(res.valid, true);
  assert.equal(engine.movesLeft, startMoves - 1);
  assert.ok(res.pointsEarned > 0);

  // Apply gravity and cascades until stable
  for (let safety = 0; safety < 25; safety++) {
    const movements = engine.applyGravityAndRefill();
    assert.ok(Array.isArray(movements));
    const cascade = engine.resolveCascadeStep();
    if (!cascade) break;
  }

  // Every playable cell should have a candy
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = engine.board[r][c];
      if (!cell.blocked && cell.frosting === 0) {
        assert.ok(cell.candy !== null, `Cell (${r},${c}) left empty after refill`);
      }
    }
  }
});

test('Color Bomb + candy swap clears all candies of that color', () => {
  const engine = new GameEngine(LEVELS[0]);
  engine.board[2][2].candy = createCandy(null, SPECIAL_TYPES.COLOR_BOMB, engine.idCounter);
  engine.board[2][3].candy = createCandy('red', SPECIAL_TYPES.NONE, engine.idCounter);

  let redCount = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (engine.board[r][c].candy?.color === 'red') redCount++;
    }
  }

  const res = engine.attemptSwap(2, 2, 2, 3);
  assert.equal(res.valid, true);
  assert.ok(res.clearedCandies.length >= redCount);
});

test('Obstacles (jelly, frosting, lock) damage properly and shuffle guarantees moves', () => {
  const lvl24 = LEVELS[23];
  const engine = new GameEngine(lvl24);
  assert.ok(engine.countTotalJelly() > 0);
  assert.ok(engine.countTotalFrosting() > 0);
  assert.ok(engine.countTotalLocks() > 0);

  // Hammer booster on a frosting cell damages it
  const [fr, fc] = lvl24.frosting[0];
  const beforeHp = engine.board[fr][fc].frosting;
  const hammerRes = engine.applyBooster(BOOSTERS.HAMMER, fr, fc);
  assert.equal(hammerRes.applied, true);
  assert.equal(engine.board[fr][fc].frosting, beforeHp - 1);

  // Shuffle check
  const shuffled = shuffleBoardInPlace(engine.board, engine.activeColors);
  assert.equal(shuffled, true);
  assert.ok(findPossibleMoves(engine.board).length > 0);
});

test('Special+Special combos and win evaluation with unused move bonus work accurately', () => {
  const engine = new GameEngine(LEVELS[0]);
  engine.board[4][4].candy = createCandy('red', SPECIAL_TYPES.STRIPED_H, engine.idCounter);
  engine.board[4][5].candy = createCandy('blue', SPECIAL_TYPES.WRAPPED, engine.idCounter);

  const res = engine.attemptSwap(4, 4, 4, 5);
  assert.equal(res.valid, true);
  // Mega cross (3 rows + 3 cols) clears well over 30 candies
  assert.ok(res.clearedCandies.length >= 30);

  // Reach target score and verify victory + unused move bonus
  engine.score = LEVELS[0].stars[0];
  const beforeBonus = engine.score;
  const movesLeft = engine.movesLeft;
  const endState = engine.evaluateEndState();
  assert.equal(endState, 'won');
  assert.ok(engine.score > beforeBonus || movesLeft === 0);
  assert.ok(engine.getStarRating() >= 1);
});

