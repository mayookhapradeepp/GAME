import { CANDY_META, GRID_SIZE, SPECIAL_TYPES } from '../engine/constants.js';

/**
 * Draws a standalone glossy candy icon onto any 2D canvas context (used both in-board and in HUD).
 */
export function drawCandyShape(ctx, color, special, cx, cy, size, time = 0) {
  const r = size * 0.4;
  ctx.save();
  ctx.translate(cx, cy);

  if (special === SPECIAL_TYPES.COLOR_BOMB) {
    _drawColorBomb(ctx, r, time);
    ctx.restore();
    return;
  }

  // Wrapped candy outer aura & wrapper tails
  if (special === SPECIAL_TYPES.WRAPPED) {
    const pulse = 1 + Math.sin(time * 6) * 0.08;
    ctx.save();
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.45);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
    glow.addColorStop(0.6, 'rgba(255, 224, 130, 0.45)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Foil wrapper twists at left & right
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.9)';
    ctx.lineWidth = 1.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.72, 0);
      ctx.lineTo(dir * r * 1.22, -r * 0.55);
      ctx.lineTo(dir * r * 1.15, 0);
      ctx.lineTo(dir * r * 1.22, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Soft drop shadow beneath candy
  ctx.save();
  ctx.translate(0, r * 0.14);
  ctx.fillStyle = 'rgba(42, 10, 48, 0.28)';
  _traceCandySilhouette(ctx, color, r);
  ctx.fill();
  ctx.restore();

  // Main 3D glossy fill
  ctx.save();
  _traceCandySilhouette(ctx, color, r);
  ctx.clip();

  const meta = CANDY_META[color] || CANDY_META.red;
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, r * 0.1, r * 1.25);
  grad.addColorStop(0, meta.light);
  grad.addColorStop(0.45, meta.hex);
  grad.addColorStop(1, meta.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

  // Shape-specific inner facets / textures
  if (color === 'blue') {
    _drawDiamondFacets(ctx, r);
  } else if (color === 'green') {
    _drawSquareBevel(ctx, r);
  } else if (color === 'orange') {
    _drawCitrusSegments(ctx, r);
  }

  // Striped special overlay inside clipped silhouette
  if (special === SPECIAL_TYPES.STRIPED_H || special === SPECIAL_TYPES.STRIPED_V) {
    ctx.save();
    if (special === SPECIAL_TYPES.STRIPED_V) ctx.rotate(Math.PI / 2);
    const shimmer = ((time * 28) % (r * 0.9));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let y = -r * 1.5 + shimmer; y <= r * 1.5; y += r * 0.62) {
      ctx.fillRect(-r * 1.3, y - r * 0.11, r * 2.6, r * 0.22);
    }
    ctx.restore();
  }

  // Rim bounce light at bottom-right
  const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
  rimGrad.addColorStop(0.65, 'rgba(255,255,255,0)');
  rimGrad.addColorStop(1, 'rgba(255,255,255,0.32)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

  // Top-left glossy specular highlight
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.36, r * 0.42, r * 0.2, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(-r * 0.46, -r * 0.46, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore(); // end clip

  // Crisp glossy outline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  _traceCandySilhouette(ctx, color, r);
  ctx.stroke();

  // Wrapped inner ribbon cross
  if (special === SPECIAL_TYPES.WRAPPED) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = Math.max(2, r * 0.15);
    ctx.beginPath();
    ctx.roundRect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.35);
    ctx.stroke();
  }

  ctx.restore();
}

function _traceCandySilhouette(ctx, color, r) {
  ctx.beginPath();
  switch (color) {
    case 'red': {
      // Curved Red Jelly Bean
      ctx.save();
      ctx.rotate(-0.32);
      ctx.moveTo(-r * 0.88, -r * 0.1);
      ctx.bezierCurveTo(-r * 0.95, -r * 0.78, r * 0.25, -r * 0.85, r * 0.88, -r * 0.22);
      ctx.bezierCurveTo(r * 1.1, r * 0.08, r * 0.92, r * 0.68, r * 0.42, r * 0.62);
      ctx.bezierCurveTo(r * 0.05, r * 0.56, -r * 0.15, r * 0.38, -r * 0.45, r * 0.54);
      ctx.bezierCurveTo(-r * 0.82, r * 0.72, -r * 0.98, r * 0.25, -r * 0.88, -r * 0.1);
      ctx.closePath();
      ctx.restore();
      break;
    }
    case 'blue': {
      // Blue Diamond (faceted gem)
      ctx.moveTo(0, -r * 1.02);
      ctx.lineTo(r * 0.96, -r * 0.15);
      ctx.lineTo(r * 0.62, r * 0.92);
      ctx.lineTo(-r * 0.62, r * 0.92);
      ctx.lineTo(-r * 0.96, -r * 0.15);
      ctx.closePath();
      break;
    }
    case 'green': {
      // Green Square (pillowy rounded cube)
      ctx.roundRect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72, r * 0.38);
      break;
    }
    case 'yellow': {
      // Yellow Drop (lemon teardrop)
      ctx.moveTo(0, -r * 1.04);
      ctx.bezierCurveTo(r * 0.62, -r * 0.45, r * 0.96, r * 0.12, r * 0.86, r * 0.52);
      ctx.bezierCurveTo(r * 0.74, r * 0.96, -r * 0.74, r * 0.96, -r * 0.86, r * 0.52);
      ctx.bezierCurveTo(-r * 0.96, r * 0.12, -r * 0.62, -r * 0.45, 0, -r * 1.04);
      ctx.closePath();
      break;
    }
    case 'purple': {
      // Purple Ball (plump orb)
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      break;
    }
    case 'orange':
    default: {
      // Orange Candy (scalloped citrus disc)
      const lobes = 10;
      for (let i = 0; i <= lobes * 2; i++) {
        const a = (i / (lobes * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 0.98 : r * 0.86;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
  }
}

function _drawDiamondFacets(ctx, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = Math.max(1, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.55);
  ctx.lineTo(r * 0.5, -r * 0.08);
  ctx.lineTo(r * 0.32, r * 0.55);
  ctx.lineTo(-r * 0.32, r * 0.55);
  ctx.lineTo(-r * 0.5, -r * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -r * 1.02);
  ctx.lineTo(0, -r * 0.55);
  ctx.moveTo(r * 0.96, -r * 0.15);
  ctx.lineTo(r * 0.5, -r * 0.08);
  ctx.moveTo(-r * 0.96, -r * 0.15);
  ctx.lineTo(-r * 0.5, -r * 0.08);
  ctx.moveTo(r * 0.62, r * 0.92);
  ctx.lineTo(r * 0.32, r * 0.55);
  ctx.moveTo(-r * 0.62, r * 0.92);
  ctx.lineTo(-r * 0.32, r * 0.55);
  ctx.stroke();
  ctx.restore();
}

function _drawSquareBevel(ctx, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.beginPath();
  ctx.roundRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1, r * 0.24);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function _drawCitrusSegments(ctx, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.34)';
  ctx.lineWidth = Math.max(1, r * 0.08);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 250, 220, 0.45)';
  ctx.fill();
  ctx.restore();
}

function _drawColorBomb(ctx, r, time) {
  // Prismatic halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.35);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
  halo.addColorStop(0.55, 'rgba(255, 130, 230, 0.38)');
  halo.addColorStop(1, 'rgba(255, 130, 230, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = 'rgba(30, 8, 40, 0.34)';
  ctx.beginPath();
  ctx.arc(0, r * 0.14, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Rich chocolate truffle sphere
  const choc = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  choc.addColorStop(0, '#8a4b38');
  choc.addColorStop(0.55, '#4b2319');
  choc.addColorStop(1, '#260e09');
  ctx.fillStyle = choc;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Rainbow sprinkles rotating gently
  const sprinkleColors = ['#ff3b5c', '#26a6ff', '#2cd464', '#ffd426', '#b347ff', '#ff8224'];
  ctx.save();
  ctx.rotate(time * 0.8);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const dist = i % 2 === 0 ? r * 0.56 : r * 0.3;
    const sx = Math.cos(angle) * dist;
    const sy = Math.sin(angle) * dist;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle + 0.7);
    ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
    ctx.beginPath();
    ctx.roundRect(-r * 0.16, -r * 0.065, r * 0.32, r * 0.13, r * 0.06);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.34, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Main interactive 8x8 board renderer with smooth motion interpolation and animations.
 */
export class BoardRenderer {
  constructor(canvas, particles) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = particles;

    this.boardSizePx = 480;
    this.padding = 10;
    this.cellSize = 57.5;

    // Animated candy visual states keyed by candy.id
    this.candyVisuals = new Map();
    this.activeTweens = []; // { checkDone, update(t) }
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.selectedCell = null;
    this.hintPair = null;
    this.hoverCell = null;
    this.boosterTargetMode = null;
  }

  resize(cssWidth) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.boardSizePx = cssWidth;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssWidth * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.padding = Math.max(8, cssWidth * 0.02);
    this.cellSize = (cssWidth - this.padding * 2) / GRID_SIZE;
  }

  cellCenter(r, c) {
    return {
      x: this.padding + (c + 0.5) * this.cellSize,
      y: this.padding + (r + 0.5) * this.cellSize,
    };
  }

  screenToCell(localX, localY) {
    const c = Math.floor((localX - this.padding) / this.cellSize);
    const r = Math.floor((localY - this.padding) / this.cellSize);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c };
  }

  triggerShake(intensity = 6, duration = 0.22) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  syncBoardImmediate(board) {
    this.candyVisuals.clear();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const candy = board[r][c].candy;
        if (candy) {
          this.candyVisuals.set(candy.id, {
            r,
            c,
            scale: 1,
            alpha: 1,
            color: candy.color,
            special: candy.special,
          });
        }
      }
    }
  }

  /**
   * Animates a swap between two grid coordinates over durationMs.
   */
  animateSwap(candyA, rA, cA, candyB, rB, cB, durationMs = 175) {
    return this._runTween(durationMs, (t) => {
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      if (candyA) {
        const vA = this._ensureVisual(candyA.id, rA, cA);
        vA.r = rA + (rB - rA) * ease;
        vA.c = cA + (cB - cA) * ease;
      }
      if (candyB) {
        const vB = this._ensureVisual(candyB.id, rB, cB);
        vB.r = rB + (rA - rB) * ease;
        vB.c = cB + (cA - cB) * ease;
      }
    });
  }

  /**
   * Animates clearing candies shrinking/popping out.
   */
  animateClear(clearedList, durationMs = 180) {
    if (!clearedList || clearedList.length === 0) return Promise.resolve();
    const ids = clearedList.map((item) => {
      const existing = this.candyVisuals.get(item.candyId);
      if (existing) {
        existing.color = item.color;
        existing.special = item.special;
        existing.clearing = true;
      } else {
        this.candyVisuals.set(item.candyId, {
          r: item.r,
          c: item.c,
          scale: 1,
          alpha: 1,
          color: item.color,
          special: item.special,
          clearing: true,
        });
      }
      return item.candyId;
    });
    return this._runTween(durationMs, (t) => {
      for (const id of ids) {
        const v = this.candyVisuals.get(id);
        if (v) {
          v.scale = t < 0.3 ? 1 + t * 0.6 : Math.max(0, 1.18 * (1 - (t - 0.3) / 0.7));
          v.alpha = 1 - t;
        }
      }
      if (t >= 1) {
        for (const id of ids) this.candyVisuals.delete(id);
      }
    });
  }

  /**
   * Animates newly spawned special candies popping into place.
   */
  animateSpawnSpecials(spawnedSpecials, durationMs = 210) {
    if (!spawnedSpecials || spawnedSpecials.length === 0) return Promise.resolve();
    for (const sp of spawnedSpecials) {
      this.candyVisuals.set(sp.candy.id, {
        r: sp.r,
        c: sp.c,
        scale: 0.2,
        alpha: 1,
        color: sp.candy.color,
        special: sp.candy.special,
      });
    }
    return this._runTween(durationMs, (t) => {
      // Back-out pop
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const s = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      for (const sp of spawnedSpecials) {
        const v = this.candyVisuals.get(sp.candy.id);
        if (v) v.scale = Math.max(0.1, s);
      }
    });
  }

  /**
   * Animates gravity falls & new candy drops with subtle bounce settle.
   */
  animateFall(movements, durationMs = 260) {
    if (!movements || movements.length === 0) return Promise.resolve();
    for (const m of movements) {
      const prev = this.candyVisuals.get(m.candyId);
      this.candyVisuals.set(m.candyId, {
        r: m.fromR,
        c: m.fromC,
        scale: 1,
        alpha: 1,
        color: prev?.color,
        special: prev?.special,
      });
    }

    return this._runTween(durationMs, (t) => {
      const ease = _easeOutBounceSoft(t);
      for (const m of movements) {
        const v = this.candyVisuals.get(m.candyId);
        if (v) {
          v.r = m.fromR + (m.toR - m.fromR) * ease;
          v.c = m.fromC + (m.toC - m.fromC) * ease;
        }
      }
    });
  }

  _ensureVisual(id, r, c) {
    if (!this.candyVisuals.has(id)) {
      this.candyVisuals.set(id, { r, c, scale: 1, alpha: 1 });
    }
    return this.candyVisuals.get(id);
  }

  _runTween(durationMs, updateFn) {
    return new Promise((resolve) => {
      this.activeTweens.push({
        start: performance.now(),
        duration: durationMs,
        update: updateFn,
        resolve,
      });
    });
  }

  update(dt, nowMs) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    for (let i = this.activeTweens.length - 1; i >= 0; i--) {
      const tw = this.activeTweens[i];
      const elapsed = nowMs - tw.start;
      const t = Math.min(1, elapsed / tw.duration);
      tw.update(t);
      if (t >= 1) {
        this.activeTweens.splice(i, 1);
        tw.resolve();
      }
    }

    this.particles.update(dt);
  }

  render(board, timeSec) {
    const ctx = this.ctx;
    const size = this.boardSizePx;
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    if (this.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    const cs = this.cellSize;
    const pad = this.padding;

    // 1. Draw board cells, jelly, and frosting background
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = board[r][c];
        if (cell.blocked) continue;

        const x = pad + c * cs + 2;
        const y = pad + r * cs + 2;
        const w = cs - 4;
        const rad = Math.max(6, cs * 0.16);

        // Checkerboard sugar tile
        const isEven = (r + c) % 2 === 0;
        ctx.fillStyle = isEven ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 232, 246, 0.34)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, w, rad);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Berry Jelly layer underneath candies
        if (cell.jelly > 0) {
          ctx.save();
          const jGrad = ctx.createLinearGradient(x, y, x + w, y + w);
          if (cell.jelly >= 2) {
            jGrad.addColorStop(0, 'rgba(255, 58, 130, 0.78)');
            jGrad.addColorStop(1, 'rgba(184, 16, 86, 0.85)');
          } else {
            jGrad.addColorStop(0, 'rgba(255, 135, 185, 0.62)');
            jGrad.addColorStop(1, 'rgba(240, 62, 132, 0.68)');
          }
          ctx.fillStyle = jGrad;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, w - 4, w - 4, rad * 0.85);
          ctx.fill();

          // Glossy jelly highlight corner
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.ellipse(x + w * 0.3, y + w * 0.25, w * 0.22, w * 0.1, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Selection or booster target highlight
        if (this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c) {
          ctx.save();
          ctx.strokeStyle = '#fff566';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#ffde3b';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, w - 2, w - 2, rad);
          ctx.stroke();
          ctx.restore();
        }

        if (this.boosterTargetMode && this.hoverCell && this.hoverCell.r === r && this.hoverCell.c === c) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 240, 100, 0.32)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, w - 2, w - 2, rad);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Hint highlight
        if (
          this.hintPair &&
          ((this.hintPair.r1 === r && this.hintPair.c1 === c) ||
            (this.hintPair.r2 === r && this.hintPair.c2 === c))
        ) {
          const pulse = 0.45 + 0.35 * Math.sin(timeSec * 6);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, w - 2, w - 2, rad);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 2. Draw Candies (iterating visuals + ensuring synced board candies appear)
    const renderedIds = new Set();
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = board[r][c];
        if (cell.blocked) continue;

        if (cell.frosting > 0) {
          this._drawFrosting(ctx, r, c, cell.frosting);
          continue;
        }

        const candy = cell.candy;
        if (!candy) continue;
        renderedIds.add(candy.id);

        let vis = this.candyVisuals.get(candy.id);
        if (!vis) {
          vis = { r, c, scale: 1, alpha: 1, color: candy.color, special: candy.special };
          this.candyVisuals.set(candy.id, vis);
        } else {
          vis.color = candy.color;
          vis.special = candy.special;
        }

        let drawR = vis.r;
        let drawC = vis.c;
        let drawScale = vis.scale;

        // Subtle selection bounce
        if (this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c) {
          drawScale *= 1.1 + Math.sin(timeSec * 8) * 0.04;
        }
        // Subtle idle hint wiggle
        if (
          this.hintPair &&
          ((this.hintPair.r1 === r && this.hintPair.c1 === c) ||
            (this.hintPair.r2 === r && this.hintPair.c2 === c))
        ) {
          drawScale *= 1 + Math.sin(timeSec * 7) * 0.07;
        }

        const center = this.cellCenter(drawR, drawC);
        ctx.save();
        ctx.globalAlpha = vis.alpha;
        ctx.translate(center.x, center.y);
        ctx.scale(drawScale, drawScale);
        drawCandyShape(ctx, candy.color, candy.special, 0, 0, cs * 0.92, timeSec);
        ctx.restore();

        // Licorice / Sugar Lock overlay on top of locked candy
        if (cell.locked) {
          this._drawSugarLock(ctx, r, c);
        }
      }
    }

    // Also render any candyVisuals currently mid-clear (already removed from cell.candy)
    for (const [id, vis] of this.candyVisuals.entries()) {
      if (renderedIds.has(id)) continue;
      if (vis.alpha <= 0.01) {
        this.candyVisuals.delete(id);
        continue;
      }
      if (vis.clearing && (vis.color || vis.special === SPECIAL_TYPES.COLOR_BOMB)) {
        const center = this.cellCenter(vis.r, vis.c);
        ctx.save();
        ctx.globalAlpha = vis.alpha;
        ctx.translate(center.x, center.y);
        ctx.scale(vis.scale, vis.scale);
        drawCandyShape(ctx, vis.color, vis.special, 0, 0, cs * 0.92, timeSec);
        ctx.restore();
      }
    }

    // 3. Render particles, beams, rings, popups, confetti
    this.particles.render(ctx);

    ctx.restore();
  }

  _drawFrosting(ctx, r, c, hp) {
    const cs = this.cellSize;
    const x = this.padding + c * cs + 4;
    const y = this.padding + r * cs + 4;
    const w = cs - 8;
    const rad = Math.max(7, cs * 0.18);

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(55, 18, 60, 0.25)';
    ctx.beginPath();
    ctx.roundRect(x, y + 3, w, w, rad);
    ctx.fill();

    // Whipped frosting body
    const grad = ctx.createLinearGradient(x, y, x, y + w);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#ffe7f4');
    grad.addColorStop(1, '#f4c2de');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, w, rad);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pastel sprinkles
    const dots = [
      [0.28, 0.28, '#ff5c8a'],
      [0.7, 0.3, '#4ec3ff'],
      [0.32, 0.72, '#ffd426'],
      [0.72, 0.68, '#4be382'],
    ];
    for (const [dx, dy, col] of dots) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + w * dx, y + w * dy, Math.max(2, w * 0.065), 0, Math.PI * 2);
      ctx.fill();
    }

    // Thick outer border if 2 HP, or crack lines if 1 HP
    if (hp >= 2) {
      ctx.strokeStyle = 'rgba(255, 145, 200, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, w - 6, rad * 0.7);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(180, 95, 145, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + w * 0.2);
      ctx.lineTo(x + w * 0.5, y + w * 0.48);
      ctx.lineTo(x + w * 0.78, y + w * 0.35);
      ctx.moveTo(x + w * 0.5, y + w * 0.48);
      ctx.lineTo(x + w * 0.42, y + w * 0.82);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSugarLock(ctx, r, c) {
    const cs = this.cellSize;
    const x = this.padding + c * cs + 5;
    const y = this.padding + r * cs + 5;
    const w = cs - 10;

    ctx.save();
    ctx.strokeStyle = 'rgba(72, 26, 86, 0.85)';
    ctx.lineWidth = Math.max(3, cs * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + w - 4, y + w - 4);
    ctx.moveTo(x + w - 4, y + 4);
    ctx.lineTo(x + 4, y + w - 4);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 220, 255, 0.75)';
    ctx.lineWidth = Math.max(1.5, cs * 0.03);
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, w - 4, Math.max(6, cs * 0.14));
    ctx.stroke();
    ctx.restore();
  }
}

function _easeOutBounceSoft(t) {
  if (t < 0.82) {
    const p = t / 0.82;
    return p * p * 1.03;
  }
  const p = (t - 0.82) / 0.18;
  return 1.03 - Math.sin(p * Math.PI) * 0.03;
}
