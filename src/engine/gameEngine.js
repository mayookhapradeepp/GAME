import {
  BOOSTERS,
  CANDY_COLORS,
  GRID_SIZE,
  OBJECTIVE_TYPES,
  SCORE_VALUES,
  SPECIAL_TYPES,
} from './constants.js';
import {
  createBoardForLevel,
  createCandy,
  findMatchGroups,
  findPossibleMoves,
  isCellPlayable,
  shuffleBoardInPlace,
} from './matchDetector.js';

export class GameEngine {
  constructor(levelConfig, rng = Math.random) {
    this.level = levelConfig;
    this.rng = rng;
    this.idCounter = { next: 1 };
    this.activeColors = CANDY_COLORS.slice(0, levelConfig.colorCount || 6);
    this.board = createBoardForLevel(levelConfig, rng, this.idCounter);

    this.movesLeft = levelConfig.moves;
    this.score = 0;
    this.combo = 0;
    this.status = 'playing'; // 'playing' | 'won' | 'lost'

    this.stats = {
      clearedTotal: 0,
      clearedByColor: {
        red: 0,
        blue: 0,
        green: 0,
        yellow: 0,
        purple: 0,
        orange: 0,
      },
      initialJelly: this.countTotalJelly(),
      initialFrosting: this.countTotalFrosting(),
      initialLocks: this.countTotalLocks(),
    };
  }

  countTotalJelly() {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        total += this.board[r][c].jelly;
      }
    }
    return total;
  }

  countTotalFrosting() {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c].frosting > 0) total += 1;
      }
    }
    return total;
  }

  countTotalLocks() {
    let total = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r][c].locked) total += 1;
      }
    }
    return total;
  }

  /**
   * Returns current progress for each objective defined in the level.
   */
  getObjectivesStatus() {
    const jellyLeft = this.countTotalJelly();
    const frostingLeft = this.countTotalFrosting();
    const locksLeft = this.countTotalLocks();

    return this.level.objectives.map((obj) => {
      switch (obj.type) {
        case OBJECTIVE_TYPES.SCORE: {
          return {
            ...obj,
            current: this.score,
            target: obj.target,
            done: this.score >= obj.target,
          };
        }
        case OBJECTIVE_TYPES.CLEAR_TOTAL: {
          return {
            ...obj,
            current: Math.min(this.stats.clearedTotal, obj.target),
            target: obj.target,
            done: this.stats.clearedTotal >= obj.target,
          };
        }
        case OBJECTIVE_TYPES.COLLECT_COLORS: {
          const current = Math.min(this.stats.clearedByColor[obj.color] || 0, obj.target);
          return {
            ...obj,
            current,
            target: obj.target,
            done: current >= obj.target,
          };
        }
        case OBJECTIVE_TYPES.CLEAR_JELLY: {
          const total = this.stats.initialJelly;
          const cleared = total - jellyLeft;
          return {
            ...obj,
            current: cleared,
            target: total,
            remaining: jellyLeft,
            done: jellyLeft === 0,
          };
        }
        case OBJECTIVE_TYPES.CLEAR_FROSTING: {
          const total = this.stats.initialFrosting;
          const cleared = total - frostingLeft;
          return {
            ...obj,
            current: cleared,
            target: total,
            remaining: frostingLeft,
            done: frostingLeft === 0,
          };
        }
        case OBJECTIVE_TYPES.CLEAR_LOCKS: {
          const total = this.stats.initialLocks;
          const cleared = total - locksLeft;
          return {
            ...obj,
            current: cleared,
            target: total,
            remaining: locksLeft,
            done: locksLeft === 0,
          };
        }
        default:
          return { ...obj, current: 0, target: 1, done: true };
      }
    });
  }

  areAllObjectivesComplete() {
    return this.getObjectivesStatus().every((o) => o.done);
  }

  getStarRating() {
    const [s1, s2, s3] = this.level.stars;
    if (this.score >= s3) return 3;
    if (this.score >= s2) return 2;
    if (this.score >= s1) return 1;
    return 0;
  }

  /**
   * Attempts a player swap between (r1,c1) and (r2,c2).
   * Returns resolution summary or { valid: false }.
   */
  attemptSwap(r1, c1, r2, c2) {
    if (this.status !== 'playing' || this.movesLeft <= 0) {
      return { valid: false };
    }
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) {
      return { valid: false };
    }
    const cellA = this.board[r1]?.[c1];
    const cellB = this.board[r2]?.[c2];
    if (
      !isCellPlayable(cellA) ||
      !isCellPlayable(cellB) ||
      cellA.locked ||
      cellB.locked ||
      !cellA.candy ||
      !cellB.candy
    ) {
      return { valid: false };
    }

    const candyA = cellA.candy;
    const candyB = cellB.candy;

    const isSpecialCombo =
      (candyA.special === SPECIAL_TYPES.COLOR_BOMB || candyB.special === SPECIAL_TYPES.COLOR_BOMB) ||
      (candyA.special !== SPECIAL_TYPES.NONE && candyB.special !== SPECIAL_TYPES.NONE);

    // Perform swap
    cellA.candy = candyB;
    cellB.candy = candyA;

    if (!isSpecialCombo) {
      const groups = findMatchGroups(this.board, [{ r: r2, c: c2 }, { r: r1, c: c1 }]);
      if (groups.length === 0) {
        // Revert invalid swap
        cellA.candy = candyA;
        cellB.candy = candyB;
        return { valid: false };
      }

      this.movesLeft -= 1;
      this.combo = 1;
      const resolution = this._resolveMatchGroups(groups);
      return { valid: true, ...resolution };
    }

    // Special combination swap!
    this.movesLeft -= 1;
    this.combo = 1;
    const resolution = this._resolveSpecialPairSwap(r1, c1, r2, c2);
    return { valid: true, ...resolution };
  }

  /**
   * Resolves next cascade step if matches formed after gravity.
   * Returns null if board is stable.
   */
  resolveCascadeStep() {
    const groups = findMatchGroups(this.board);
    if (groups.length === 0) {
      return null;
    }
    this.combo += 1;
    return this._resolveMatchGroups(groups);
  }

  /**
   * Handles swapping two special candies or a Color Bomb with any candy.
   */
  _resolveSpecialPairSwap(r1, c1, r2, c2) {
    const cellA = this.board[r1][c1];
    const cellB = this.board[r2][c2];
    const a = cellA.candy;
    const b = cellB.candy;

    const blastMap = new Map(); // "r,c" -> { r, c, source }
    const effects = [];
    const addTarget = (r, c, source = 'special') => {
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return;
      if (this.board[r][c].blocked) return;
      blastMap.set(`${r},${c}`, { r, c, source });
    };

    const isColorA = a.special === SPECIAL_TYPES.COLOR_BOMB;
    const isColorB = b.special === SPECIAL_TYPES.COLOR_BOMB;

    if (isColorA && isColorB) {
      // Double Color Bomb: wipe entire board!
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          addTarget(r, c, 'mega_rainbow');
        }
      }
      effects.push({ type: 'mega_rainbow', r: r2, c: c2 });
    } else if (isColorA || isColorB) {
      const bombPos = isColorA ? { r: r1, c: c1 } : { r: r2, c: c2 };
      const otherCandy = isColorA ? b : a;
      const targetColor = otherCandy.color || this._mostCommonColor();
      addTarget(bombPos.r, bombPos.c, 'color_bomb');

      const targets = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = this.board[r][c];
          if (isCellPlayable(cell) && cell.candy && cell.candy.color === targetColor) {
            if (otherCandy.special === SPECIAL_TYPES.STRIPED_H || otherCandy.special === SPECIAL_TYPES.STRIPED_V) {
              cell.candy.special = this.rng() < 0.5 ? SPECIAL_TYPES.STRIPED_H : SPECIAL_TYPES.STRIPED_V;
            } else if (otherCandy.special === SPECIAL_TYPES.WRAPPED) {
              cell.candy.special = SPECIAL_TYPES.WRAPPED;
            }
            addTarget(r, c, 'color_bomb');
            targets.push({ r, c });
          }
        }
      }
      effects.push({
        type: 'color_bomb',
        fromR: bombPos.r,
        fromC: bombPos.c,
        color: targetColor,
        targets,
      });
    } else {
      // Two non-color-bomb specials: Striped+Striped, Striped+Wrapped, Wrapped+Wrapped
      const types = [a.special, b.special];
      const hasWrapped = types.includes(SPECIAL_TYPES.WRAPPED);
      const hasStriped =
        types.includes(SPECIAL_TYPES.STRIPED_H) || types.includes(SPECIAL_TYPES.STRIPED_V);

      // Clear both swapped specials directly (prevent re-trigger loop by removing special tag after queuing)
      addTarget(r1, c1, 'combo');
      addTarget(r2, c2, 'combo');
      a.special = SPECIAL_TYPES.NONE;
      b.special = SPECIAL_TYPES.NONE;

      if (hasWrapped && hasStriped) {
        // Giant 3-row + 3-col cross!
        for (let dr = -1; dr <= 1; dr++) {
          for (let c = 0; c < GRID_SIZE; c++) addTarget(r2 + dr, c, 'striped_h');
        }
        for (let dc = -1; dc <= 1; dc++) {
          for (let r = 0; r < GRID_SIZE; r++) addTarget(r, c2 + dc, 'striped_v');
        }
        effects.push({ type: 'mega_cross', r: r2, c: c2 });
      } else if (hasWrapped && !hasStriped) {
        // 5x5 super explosion!
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            addTarget(r2 + dr, c2 + dc, 'wrapped');
          }
        }
        effects.push({ type: 'mega_wrapped', r: r2, c: c2 });
      } else {
        // Striped + Striped: full cross at (r2, c2)
        for (let c = 0; c < GRID_SIZE; c++) addTarget(r2, c, 'striped_h');
        for (let r = 0; r < GRID_SIZE; r++) addTarget(r, c2, 'striped_v');
        effects.push({ type: 'cross', r: r2, c: c2 });
      }
    }

    return this._executeClearWave(Array.from(blastMap.values()), [], [], effects, SCORE_VALUES.SPECIAL_TRIGGER_BONUS);
  }

  /**
   * Resolves matched groups: spawns specials, triggers existing specials, damages obstacles.
   */
  _resolveMatchGroups(groups) {
    const clearSet = new Map(); // "r,c" -> { r, c, fromMatch: true }
    const specialSpawns = [];
    const adjacentFrostingTargets = new Set();

    for (const group of groups) {
      for (const pos of group.cells) {
        clearSet.set(`${pos.r},${pos.c}`, { r: pos.r, c: pos.c, fromMatch: true });
        // Mark orthogonal frosting neighbors for damage
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = pos.r + dr;
          const nc = pos.c + dc;
          if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
            if (this.board[nr][nc].frosting > 0) {
              adjacentFrostingTargets.add(`${nr},${nc}`);
            }
          }
        }
      }

      if (group.spawnSpecial !== SPECIAL_TYPES.NONE && group.spawnAt) {
        specialSpawns.push({
          r: group.spawnAt.r,
          c: group.spawnAt.c,
          color: group.color,
          special: group.spawnSpecial,
        });
      }
    }

    return this._executeClearWave(
      Array.from(clearSet.values()),
      specialSpawns,
      Array.from(adjacentFrostingTargets).map((k) => {
        const [r, c] = k.split(',').map(Number);
        return { r, c };
      }),
      [],
      0
    );
  }

  /**
   * Executes clearing of target cells, propagates any chained special candies,
   * applies obstacle damage, spawns newly created specials, and computes score.
   */
  _executeClearWave(initialTargets, specialSpawns, adjacentFrosting, initialEffects, bonusScore = 0) {
    const spawnCoordKeys = new Set(specialSpawns.map((s) => `${s.r},${s.c}`));
    const processedSpecials = new Set();
    const toClearMap = new Map(); // "r,c" -> { r, c }
    const frostingHitSet = new Set(adjacentFrosting.map((p) => `${p.r},${p.c}`));
    const effects = [...initialEffects];

    const queue = [];
    for (const t of initialTargets) {
      const k = `${t.r},${t.c}`;
      toClearMap.set(k, { r: t.r, c: t.c });
      queue.push({ r: t.r, c: t.c });
    }

    while (queue.length > 0) {
      const { r, c } = queue.shift();
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
      const cell = this.board[r][c];
      if (cell.blocked) continue;

      if (cell.frosting > 0) {
        frostingHitSet.add(`${r},${c}`);
        continue;
      }

      const candy = cell.candy;
      if (!candy) continue;

      const key = `${r},${c}`;
      // If a special candy was hit (and it's not simply being overwritten by a newly spawned special unless it existed before)
      if (candy.special !== SPECIAL_TYPES.NONE && !processedSpecials.has(key)) {
        processedSpecials.add(key);

        const pushCell = (tr, tc) => {
          if (tr < 0 || tr >= GRID_SIZE || tc < 0 || tc >= GRID_SIZE) return;
          if (this.board[tr][tc].blocked) return;
          const tk = `${tr},${tc}`;
          if (this.board[tr][tc].frosting > 0) {
            frostingHitSet.add(tk);
            return;
          }
          if (!toClearMap.has(tk)) {
            toClearMap.set(tk, { r: tr, c: tc });
            queue.push({ r: tr, c: tc });
          }
        };

        if (candy.special === SPECIAL_TYPES.STRIPED_H) {
          for (let cc = 0; cc < GRID_SIZE; cc++) pushCell(r, cc);
          effects.push({ type: 'beam_h', r, c, color: candy.color });
        } else if (candy.special === SPECIAL_TYPES.STRIPED_V) {
          for (let rr = 0; rr < GRID_SIZE; rr++) pushCell(rr, c);
          effects.push({ type: 'beam_v', r, c, color: candy.color });
        } else if (candy.special === SPECIAL_TYPES.WRAPPED) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              pushCell(r + dr, c + dc);
            }
          }
          effects.push({ type: 'wrapped_blast', r, c, color: candy.color });
        } else if (candy.special === SPECIAL_TYPES.COLOR_BOMB) {
          const targetColor = this._mostCommonColor();
          const targets = [];
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              const targetCell = this.board[rr][cc];
              if (isCellPlayable(targetCell) && targetCell.candy && targetCell.candy.color === targetColor) {
                pushCell(rr, cc);
                targets.push({ r: rr, c: cc });
              }
            }
          }
          effects.push({ type: 'color_bomb', fromR: r, fromC: c, color: targetColor, targets });
        }
      }
    }

    const clearedCandies = [];
    const unlockedCells = [];
    const jellyClearedCells = [];
    const frostingDamagedCells = [];

    let wavePoints = bonusScore;
    const multiplier = 1 + 0.5 * (this.combo - 1);

    // Clear candies, locks, and jelly
    for (const { r, c } of toClearMap.values()) {
      const cell = this.board[r][c];
      if (cell.blocked || cell.frosting > 0) continue;

      const key = `${r},${c}`;
      const isSpawnCell = spawnCoordKeys.has(key);

      if (cell.locked) {
        cell.locked = false;
        unlockedCells.push({ r, c });
        wavePoints += SCORE_VALUES.LOCK_CLEAR;
      }

      if (cell.jelly > 0) {
        cell.jelly -= 1;
        jellyClearedCells.push({ r, c, remaining: cell.jelly });
        wavePoints += SCORE_VALUES.JELLY_CLEAR;
      }

      if (cell.candy) {
        const cData = cell.candy;
        if (!isSpawnCell) {
          this.stats.clearedTotal += 1;
          if (cData.color && this.stats.clearedByColor[cData.color] !== undefined) {
            this.stats.clearedByColor[cData.color] += 1;
          }
          clearedCandies.push({
            r,
            c,
            color: cData.color,
            special: cData.special,
            candyId: cData.id,
          });
          wavePoints += SCORE_VALUES.CANDY_BASE;
          if (cData.special !== SPECIAL_TYPES.NONE) {
            wavePoints += SCORE_VALUES.SPECIAL_TRIGGER_BONUS;
          }
          cell.candy = null;
        }
      }
    }

    // Spawn new special candies at their anchor cells
    const spawnedSpecials = [];
    for (const sp of specialSpawns) {
      const cell = this.board[sp.r][sp.c];
      // Count the replaced candy toward stats too
      if (cell.candy) {
        this.stats.clearedTotal += 1;
        if (cell.candy.color && this.stats.clearedByColor[cell.candy.color] !== undefined) {
          this.stats.clearedByColor[cell.candy.color] += 1;
        }
      }
      cell.candy = createCandy(sp.color, sp.special, this.idCounter);
      spawnedSpecials.push({ r: sp.r, c: sp.c, candy: cell.candy });

      if (sp.special === SPECIAL_TYPES.COLOR_BOMB) {
        wavePoints += SCORE_VALUES.SPECIAL_CREATE_COLOR_BOMB;
      } else if (sp.special === SPECIAL_TYPES.WRAPPED) {
        wavePoints += SCORE_VALUES.SPECIAL_CREATE_WRAPPED;
      } else {
        wavePoints += SCORE_VALUES.SPECIAL_CREATE_STRIPED;
      }
    }

    // Apply frosting damage
    for (const fk of frostingHitSet) {
      const [fr, fc] = fk.split(',').map(Number);
      const cell = this.board[fr][fc];
      if (cell.frosting > 0) {
        cell.frosting -= 1;
        frostingDamagedCells.push({ r: fr, c: fc, remaining: cell.frosting });
        wavePoints += SCORE_VALUES.FROSTING_HIT;
      }
    }

    const finalPoints = Math.round(wavePoints * multiplier);
    this.score += finalPoints;

    return {
      combo: this.combo,
      pointsEarned: finalPoints,
      clearedCandies,
      spawnedSpecials,
      unlockedCells,
      jellyClearedCells,
      frostingDamagedCells,
      effects,
    };
  }

  /**
   * Applies gravity column-by-column and spawns new candies from the top.
   * Also fills any playable empty cells trapped beneath frosting/voids so no tile ever gets stranded.
   */
  applyGravityAndRefill() {
    const movements = [];

    for (let c = 0; c < GRID_SIZE; c++) {
      // Process segments separated by blocked or frosting cells
      let segmentBottom = GRID_SIZE - 1;
      while (segmentBottom >= 0) {
        // Find bottom-most playable cell in current segment
        while (segmentBottom >= 0 && !isCellPlayable(this.board[segmentBottom][c])) {
          segmentBottom--;
        }
        if (segmentBottom < 0) break;

        // Find top of this contiguous playable segment
        let segmentTop = segmentBottom;
        while (segmentTop > 0 && isCellPlayable(this.board[segmentTop - 1][c])) {
          segmentTop--;
        }

        // Compact candies downward inside [segmentTop, segmentBottom], respecting locked candies (locks stay fixed!)
        // We iterate bottom-to-top, pulling down the nearest unlocked candy above inside the segment
        for (let targetR = segmentBottom; targetR >= segmentTop; targetR--) {
          const targetCell = this.board[targetR][c];
          if (targetCell.candy !== null) continue;

          // Look upward in this segment for a movable candy
          let sourceR = targetR - 1;
          while (sourceR >= segmentTop) {
            const srcCell = this.board[sourceR][c];
            if (srcCell.locked) {
              // Locked candy acts as a barrier inside the segment; stop searching above it for direct vertical drop
              sourceR = -1;
              break;
            }
            if (srcCell.candy !== null) {
              break;
            }
            sourceR--;
          }

          if (sourceR >= segmentTop && this.board[sourceR][c].candy !== null) {
            const movingCandy = this.board[sourceR][c].candy;
            this.board[sourceR][c].candy = null;
            targetCell.candy = movingCandy;
            movements.push({
              candyId: movingCandy.id,
              fromR: sourceR,
              fromC: c,
              toR: targetR,
              toC: c,
              isNew: false,
            });
          }
        }

        // Fill remaining empty spaces in this segment with fresh candies falling from above the segment
        const emptyRows = [];
        for (let r = segmentBottom; r >= segmentTop; r--) {
          if (this.board[r][c].candy === null) {
            emptyRows.push(r);
          }
        }
        emptyRows.forEach((r, idx) => {
          const color = this.activeColors[Math.floor(this.rng() * this.activeColors.length)];
          const newCandy = createCandy(color, SPECIAL_TYPES.NONE, this.idCounter);
          this.board[r][c].candy = newCandy;
          movements.push({
            candyId: newCandy.id,
            fromR: segmentTop - 1 - idx,
            fromC: c,
            toR: r,
            toC: c,
            isNew: true,
          });
        });

        segmentBottom = segmentTop - 1;
      }
    }

    return movements;
  }

  /**
   * Ensures at least one valid move exists; shuffles if stuck.
   * Returns { shuffled: boolean, possibleMoves: number }.
   */
  ensurePlayableMoves() {
    let moves = findPossibleMoves(this.board);
    if (moves.length > 0) {
      return { shuffled: false, possibleMoves: moves.length };
    }
    shuffleBoardInPlace(this.board, this.activeColors, this.rng, this.idCounter);
    moves = findPossibleMoves(this.board);
    return { shuffled: true, possibleMoves: moves.length };
  }

  /**
   * Uses a booster at (r, c) without consuming a move.
   */
  applyBooster(boosterType, r = 0, c = 0) {
    if (this.status !== 'playing') return { applied: false };

    if (boosterType === BOOSTERS.SHUFFLE) {
      shuffleBoardInPlace(this.board, this.activeColors, this.rng, this.idCounter);
      return { applied: true, type: BOOSTERS.SHUFFLE, shuffled: true };
    }

    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
      return { applied: false };
    }
    const cell = this.board[r][c];
    if (cell.blocked) return { applied: false };

    this.combo = 1;

    if (boosterType === BOOSTERS.HAMMER) {
      if (cell.frosting <= 0 && !cell.candy && !cell.locked) return { applied: false };
      const targets = [{ r, c }];
      const effects = [{ type: 'hammer', r, c }];
      const res = this._executeClearWave(targets, [], [], effects, 100);
      return { applied: true, type: BOOSTERS.HAMMER, ...res };
    }

    if (boosterType === BOOSTERS.CROSS) {
      const targets = [];
      for (let cc = 0; cc < GRID_SIZE; cc++) targets.push({ r, c: cc });
      for (let rr = 0; rr < GRID_SIZE; rr++) targets.push({ r: rr, c });
      const effects = [{ type: 'cross', r, c }];
      const res = this._executeClearWave(targets, [], [], effects, 150);
      return { applied: true, type: BOOSTERS.CROSS, ...res };
    }

    if (boosterType === BOOSTERS.COLOR_SPLASH) {
      if (!isCellPlayable(cell) || !cell.candy) return { applied: false };
      const targetColor = cell.candy.color || this._mostCommonColor();
      const targets = [];
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          const tc = this.board[rr][cc];
          if (isCellPlayable(tc) && tc.candy && tc.candy.color === targetColor) {
            targets.push({ r: rr, c: cc });
          }
        }
      }
      const effects = [{ type: 'color_bomb', fromR: r, fromC: c, color: targetColor, targets }];
      const res = this._executeClearWave(targets, [], [], effects, 200);
      return { applied: true, type: BOOSTERS.COLOR_SPLASH, ...res };
    }

    return { applied: false };
  }

  /**
   * Evaluates win/loss after cascades settle.
   * Awards unused-move bonus on victory.
   */
  evaluateEndState() {
    if (this.status !== 'playing') return this.status;

    if (this.areAllObjectivesComplete()) {
      this.status = 'won';
      const moveBonus = this.movesLeft * SCORE_VALUES.UNUSED_MOVE_BONUS;
      this.score += moveBonus;
      // Ensure winning always grants at least 1 star
      if (this.score < this.level.stars[0]) {
        this.score = this.level.stars[0];
      }
      return 'won';
    }

    if (this.movesLeft <= 0) {
      this.status = 'lost';
      return 'lost';
    }

    return 'playing';
  }

  _mostCommonColor() {
    const counts = {};
    for (const col of this.activeColors) counts[col] = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const candy = this.board[r][c].candy;
        if (candy && candy.color && counts[candy.color] !== undefined) {
          counts[candy.color]++;
        }
      }
    }
    let best = this.activeColors[0];
    let bestCount = -1;
    for (const [col, cnt] of Object.entries(counts)) {
      if (cnt > bestCount) {
        bestCount = cnt;
        best = col;
      }
    }
    return best;
  }
}
