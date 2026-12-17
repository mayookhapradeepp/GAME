import { BOOSTERS, CANDY_COLORS, OBJECTIVE_TYPES, SPECIAL_TYPES } from './engine/constants.js';
import { GameEngine } from './engine/gameEngine.js';
import { LEVELS } from './engine/levels.js';
import { findPossibleMoves, isCellPlayable } from './engine/matchDetector.js';
import { SoundEngine } from './audio/soundEngine.js';
import { getTotalStars, loadSaveData, saveSaveData } from './storage/saveSystem.js';
import { ParticleSystem } from './ui/particles.js';
import { BoardRenderer } from './ui/renderer.js';
import { createCandyIconCanvas, renderLevelMap } from './ui/levelMap.js';

const COMBO_WORDS = ['', '', 'Sweet!', 'Tasty!', 'Delicious!', 'Divine!', 'Sugar Crush!'];

class SweetMatchApp {
  constructor() {
    this.saveData = loadSaveData();
    this.sound = new SoundEngine(this.saveData.settings);
    this.particles = new ParticleSystem();

    this.engine = null;
    this.currentLevel = null;
    this.isBusy = false;
    this.isPaused = false;
    this.activeBooster = null;
    this.dragStart = null;
    this.lastInteractionMs = performance.now();
    this.lastFrameMs = performance.now();

    this._cacheElements();
    this.renderer = new BoardRenderer(this.el.boardCanvas, this.particles);

    this._bindEvents();
    this._renderHowToPlayShowcase();
    this._syncAudioUI();
    this._showMapView();
    this._resizeBoard();

    requestAnimationFrame((t) => this._loop(t));
  }

  _cacheElements() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      mapView: $('mapView'),
      gameView: $('gameView'),
      mapContainer: $('levelMapContainer'),
      totalStarsBadge: $('totalStarsBadge'),
      highestLevelBadge: $('highestLevelBadge'),
      btnContinuePlay: $('btnContinuePlay'),
      btnHowToPlay: $('btnHowToPlay'),
      btnMapSettings: $('btnMapSettings'),

      // Gameplay HUD
      hudLevelNum: $('hudLevelNum'),
      hudLevelTitle: $('hudLevelTitle'),
      hudMoves: $('hudMoves'),
      hudScore: $('hudScore'),
      hudTargetScore: $('hudTargetScore'),
      hudProgressFill: $('hudProgressFill'),
      starMarker1: $('starMarker1'),
      starMarker2: $('starMarker2'),
      starMarker3: $('starMarker3'),
      hudObjectives: $('hudObjectives'),
      boardCanvas: $('boardCanvas'),
      boardStage: $('boardStage'),
      boardToast: $('boardToast'),

      // Buttons & Boosters
      btnPause: $('btnPause'),
      btnRestartHud: $('btnRestartHud'),
      boosterHammer: $('boosterHammer'),
      boosterCross: $('boosterCross'),
      boosterSplash: $('boosterSplash'),
      boosterShuffle: $('boosterShuffle'),
      countHammer: $('countHammer'),
      countCross: $('countCross'),
      countSplash: $('countSplash'),
      countShuffle: $('countShuffle'),
      boosterHintBanner: $('boosterHintBanner'),
      btnCancelBooster: $('btnCancelBooster'),

      // Modals
      levelPreviewModal: $('levelPreviewModal'),
      previewLevelTag: $('previewLevelTag'),
      previewTitle: $('previewTitle'),
      previewDesc: $('previewDesc'),
      previewMoves: $('previewMoves'),
      previewTarget: $('previewTarget'),
      previewObjectives: $('previewObjectives'),
      previewBestScore: $('previewBestScore'),
      btnStartLevel: $('btnStartLevel'),
      btnClosePreview: $('btnClosePreview'),

      pauseModal: $('pauseModal'),
      btnResume: $('btnResume'),
      btnPauseRestart: $('btnPauseRestart'),
      btnPauseMap: $('btnPauseMap'),
      btnCloseSettings: $('btnCloseSettings'),
      toggleMusic: $('toggleMusic'),
      toggleSfx: $('toggleSfx'),
      sliderMusic: $('sliderMusic'),
      sliderSfx: $('sliderSfx'),

      howToPlayModal: $('howToPlayModal'),
      btnCloseHowTo: $('btnCloseHowTo'),
      candyShowcase: $('candyShowcase'),

      resultModal: $('resultModal'),
      resultBadge: $('resultBadge'),
      resultTitle: $('resultTitle'),
      resultSubtitle: $('resultSubtitle'),
      resultStars: $('resultStars'),
      resultScore: $('resultScore'),
      resultRewardNote: $('resultRewardNote'),
      btnResultPrimary: $('btnResultPrimary'),
      btnResultRetry: $('btnResultRetry'),
      btnResultMap: $('btnResultMap'),
    };
  }

  _bindEvents() {
    const unlockAudio = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    window.addEventListener('resize', () => this._resizeBoard());

    // Map View controls
    this.el.btnContinuePlay.addEventListener('click', () => {
      this.sound.playClick();
      const targetId = Math.min(this.saveData.unlockedLevel, LEVELS.length);
      const lvl = LEVELS.find((l) => l.id === targetId) || LEVELS[0];
      this._openLevelPreview(lvl);
    });

    this.el.btnHowToPlay.addEventListener('click', () => {
      this.sound.playClick();
      this.el.howToPlayModal.classList.remove('hidden');
    });
    this.el.btnCloseHowTo.addEventListener('click', () => {
      this.sound.playClick();
      this.el.howToPlayModal.classList.add('hidden');
    });

    this.el.btnMapSettings.addEventListener('click', () => {
      this.sound.playClick();
      this._openSettingsModal(false);
    });

    // Level Preview Modal
    this.el.btnClosePreview.addEventListener('click', () => {
      this.sound.playClick();
      this.el.levelPreviewModal.classList.add('hidden');
    });
    this.el.btnStartLevel.addEventListener('click', () => {
      this.sound.playClick();
      this.el.levelPreviewModal.classList.add('hidden');
      if (this.pendingPreviewLevel) {
        this._startLevel(this.pendingPreviewLevel);
      }
    });

    // Pause / Settings Modal
    this.el.btnPause.addEventListener('click', () => {
      this.sound.playClick();
      this._openSettingsModal(true);
    });
    this.el.btnRestartHud.addEventListener('click', () => {
      this.sound.playClick();
      if (this.currentLevel && !this.isBusy) {
        this._startLevel(this.currentLevel);
      }
    });
    this.el.btnResume.addEventListener('click', () => {
      this.sound.playClick();
      this._closeSettingsModal();
    });
    this.el.btnCloseSettings.addEventListener('click', () => {
      this.sound.playClick();
      this._closeSettingsModal();
    });
    this.el.btnPauseRestart.addEventListener('click', () => {
      this.sound.playClick();
      this._closeSettingsModal();
      if (this.currentLevel) this._startLevel(this.currentLevel);
    });
    this.el.btnPauseMap.addEventListener('click', () => {
      this.sound.playClick();
      this._closeSettingsModal();
      this._showMapView();
    });

    // Audio toggles & sliders
    this.el.toggleMusic.addEventListener('change', (e) => {
      this.saveData.settings.musicEnabled = e.target.checked;
      this.sound.updateSettings(this.saveData.settings);
      saveSaveData(this.saveData);
    });
    this.el.toggleSfx.addEventListener('change', (e) => {
      this.saveData.settings.sfxEnabled = e.target.checked;
      this.sound.updateSettings(this.saveData.settings);
      saveSaveData(this.saveData);
    });
    this.el.sliderMusic.addEventListener('input', (e) => {
      this.saveData.settings.musicVolume = Number(e.target.value);
      this.sound.updateSettings(this.saveData.settings);
      saveSaveData(this.saveData);
    });
    this.el.sliderSfx.addEventListener('input', (e) => {
      this.saveData.settings.sfxVolume = Number(e.target.value);
      this.sound.updateSettings(this.saveData.settings);
      saveSaveData(this.saveData);
    });

    // Boosters
    this.el.boosterHammer.addEventListener('click', () => this._toggleBooster(BOOSTERS.HAMMER));
    this.el.boosterCross.addEventListener('click', () => this._toggleBooster(BOOSTERS.CROSS));
    this.el.boosterSplash.addEventListener('click', () => this._toggleBooster(BOOSTERS.COLOR_SPLASH));
    this.el.boosterShuffle.addEventListener('click', () => this._useShuffleBooster());
    this.el.btnCancelBooster.addEventListener('click', () => {
      this.sound.playClick();
      this._setActiveBooster(null);
    });

    // Result Modal
    this.el.btnResultRetry.addEventListener('click', () => {
      this.sound.playClick();
      this.el.resultModal.classList.add('hidden');
      if (this.currentLevel) this._startLevel(this.currentLevel);
    });
    this.el.btnResultMap.addEventListener('click', () => {
      this.sound.playClick();
      this.el.resultModal.classList.add('hidden');
      this._showMapView();
    });
    this.el.btnResultPrimary.addEventListener('click', () => {
      this.sound.playClick();
      this.el.resultModal.classList.add('hidden');
      if (this.engine?.status === 'won') {
        const next = LEVELS.find((l) => l.id === this.currentLevel.id + 1);
        if (next) {
          this._startLevel(next);
          return;
        }
      }
      if (this.currentLevel) this._startLevel(this.currentLevel);
    });

    // Board Pointer / Touch Interaction
    const canvas = this.el.boardCanvas;
    canvas.addEventListener('pointerdown', (e) => this._onBoardPointerDown(e));
    canvas.addEventListener('pointermove', (e) => this._onBoardPointerMove(e));
    window.addEventListener('pointerup', () => {
      this.dragStart = null;
    });
    canvas.addEventListener('pointerleave', () => {
      this.renderer.hoverCell = null;
    });
  }

  _syncAudioUI() {
    const s = this.saveData.settings;
    this.el.toggleMusic.checked = s.musicEnabled;
    this.el.toggleSfx.checked = s.sfxEnabled;
    this.el.sliderMusic.value = String(s.musicVolume);
    this.el.sliderSfx.value = String(s.sfxVolume);
  }

  _openSettingsModal(inGame) {
    this.isPaused = inGame;
    this.el.btnResume.classList.toggle('hidden', !inGame);
    this.el.btnPauseRestart.classList.toggle('hidden', !inGame);
    this.el.btnPauseMap.classList.toggle('hidden', !inGame);
    this.el.pauseModal.classList.remove('hidden');
  }

  _closeSettingsModal() {
    this.isPaused = false;
    this.el.pauseModal.classList.add('hidden');
  }

  _showMapView() {
    this.engine = null;
    this.particles.clear();
    this._setActiveBooster(null);
    this.el.gameView.classList.add('hidden');
    this.el.mapView.classList.remove('hidden');

    const totalStars = getTotalStars(this.saveData);
    const maxStars = LEVELS.length * 3;
    this.el.totalStarsBadge.textContent = `★ ${totalStars} / ${maxStars}`;
    this.el.highestLevelBadge.textContent = `Level ${Math.min(this.saveData.unlockedLevel, LEVELS.length)} / ${LEVELS.length}`;
    this.el.btnContinuePlay.textContent =
      this.saveData.unlockedLevel > LEVELS.length
        ? 'Replay Any Level'
        : `Play Level ${this.saveData.unlockedLevel}`;

    renderLevelMap(this.el.mapContainer, this.saveData, (lvl) => {
      this.sound.playClick();
      this._openLevelPreview(lvl);
    });
  }

  _openLevelPreview(level) {
    this.pendingPreviewLevel = level;
    this.el.previewLevelTag.textContent = `Level ${level.id}`;
    this.el.previewTitle.textContent = level.title;
    this.el.previewDesc.textContent = level.description;
    this.el.previewMoves.textContent = `${level.moves} Moves`;
    this.el.previewTarget.textContent = `${level.stars[0].toLocaleString()} Target`;

    const best = this.saveData.highScores[level.id] || 0;
    const stars = this.saveData.stars[level.id] || 0;
    this.el.previewBestScore.textContent =
      best > 0 ? `Best: ${best.toLocaleString()} pts (${'★'.repeat(stars)})` : 'Not played yet';

    this.el.previewObjectives.innerHTML = '';
    for (const obj of level.objectives) {
      const pill = document.createElement('div');
      pill.className = 'preview-obj-pill';
      if (obj.type === OBJECTIVE_TYPES.COLLECT_COLORS) {
        pill.appendChild(createCandyIconCanvas(obj.color, 'none', 24));
      } else {
        const ic = document.createElement('span');
        ic.className = 'obj-emoji';
        ic.textContent = this._objectiveEmoji(obj.type);
        pill.appendChild(ic);
      }
      const lbl = document.createElement('span');
      lbl.textContent = obj.target ? `${obj.label}: ${obj.target}` : obj.label;
      pill.appendChild(lbl);
      this.el.previewObjectives.appendChild(pill);
    }

    this.el.levelPreviewModal.classList.remove('hidden');
  }

  _startLevel(level) {
    this.currentLevel = level;
    this.engine = new GameEngine(level);
    this.isBusy = false;
    this.isPaused = false;
    this.particles.clear();
    this._setActiveBooster(null);
    this.renderer.selectedCell = null;
    this.renderer.hintPair = null;
    this.renderer.syncBoardImmediate(this.engine.board);
    this.lastInteractionMs = performance.now();

    this.el.mapView.classList.add('hidden');
    this.el.gameView.classList.remove('hidden');
    this.el.resultModal.classList.add('hidden');

    this._resizeBoard();
    this._updateHUD();
    this._updateBoosterUI();
    this._showToast(`Level ${level.id}: ${level.title}`);
  }

  _resizeBoard() {
    if (this.el.gameView.classList.contains('hidden')) return;
    const stage = this.el.boardStage;
    const availW = stage.clientWidth - 16;
    const availH = stage.clientHeight - 16;
    const size = Math.max(260, Math.min(540, availW, availH));
    this.el.boardCanvas.style.width = `${size}px`;
    this.el.boardCanvas.style.height = `${size}px`;
    this.renderer.resize(size);
  }

  _showToast(msg, durationMs = 2000) {
    this.el.boardToast.textContent = msg;
    this.el.boardToast.classList.add('visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.el.boardToast.classList.remove('visible');
    }, durationMs);
  }

  _updateHUD() {
    if (!this.engine) return;
    const lvl = this.currentLevel;
    this.el.hudLevelNum.textContent = `Lv. ${lvl.id}`;
    this.el.hudLevelTitle.textContent = lvl.title;
    this.el.hudMoves.textContent = String(this.engine.movesLeft);
    this.el.hudMoves.parentElement.classList.toggle('low-moves', this.engine.movesLeft <= 5);

    this.el.hudScore.textContent = this.engine.score.toLocaleString();
    const targetScore = lvl.stars[0];
    const maxScore = lvl.stars[2];
    this.el.hudTargetScore.textContent = targetScore.toLocaleString();

    const pct = Math.min(100, (this.engine.score / maxScore) * 100);
    this.el.hudProgressFill.style.width = `${pct}%`;

    // Position star markers proportionally along 0..maxScore
    const setMarker = (el, threshold) => {
      const pos = Math.min(98, Math.max(5, (threshold / maxScore) * 100));
      el.style.left = `${pos}%`;
      el.classList.toggle('earned', this.engine.score >= threshold);
    };
    setMarker(this.el.starMarker1, lvl.stars[0]);
    setMarker(this.el.starMarker2, lvl.stars[1]);
    setMarker(this.el.starMarker3, lvl.stars[2]);

    // Objectives chips
    const statuses = this.engine.getObjectivesStatus();
    this.el.hudObjectives.innerHTML = '';
    for (const obj of statuses) {
      const chip = document.createElement('div');
      chip.className = `obj-chip ${obj.done ? 'done' : ''}`;

      if (obj.type === OBJECTIVE_TYPES.COLLECT_COLORS) {
        chip.appendChild(createCandyIconCanvas(obj.color, 'none', 22));
      } else {
        const icon = document.createElement('span');
        icon.className = 'obj-chip-icon';
        icon.textContent = this._objectiveEmoji(obj.type);
        chip.appendChild(icon);
      }

      const txt = document.createElement('span');
      txt.className = 'obj-chip-text';
      if (obj.type === OBJECTIVE_TYPES.SCORE) {
        txt.textContent = obj.done ? 'Score ✓' : `${obj.current.toLocaleString()}/${obj.target.toLocaleString()}`;
      } else {
        txt.textContent = obj.done ? '✓' : `${obj.current}/${obj.target}`;
      }
      chip.appendChild(txt);
      this.el.hudObjectives.appendChild(chip);
    }
  }

  _objectiveEmoji(type) {
    switch (type) {
      case OBJECTIVE_TYPES.SCORE: return '⭐';
      case OBJECTIVE_TYPES.CLEAR_TOTAL: return '🍬';
      case OBJECTIVE_TYPES.CLEAR_JELLY: return '🍓';
      case OBJECTIVE_TYPES.CLEAR_FROSTING: return '🧁';
      case OBJECTIVE_TYPES.CLEAR_LOCKS: return '🔒';
      default: return '✨';
    }
  }

  _updateBoosterUI() {
    const b = this.saveData.boosters;
    this.el.countHammer.textContent = String(b[BOOSTERS.HAMMER] || 0);
    this.el.countCross.textContent = String(b[BOOSTERS.CROSS] || 0);
    this.el.countSplash.textContent = String(b[BOOSTERS.COLOR_SPLASH] || 0);
    this.el.countShuffle.textContent = String(b[BOOSTERS.SHUFFLE] || 0);

    const setState = (btn, type) => {
      const count = b[type] || 0;
      btn.disabled = count <= 0;
      btn.classList.toggle('active', this.activeBooster === type);
    };
    setState(this.el.boosterHammer, BOOSTERS.HAMMER);
    setState(this.el.boosterCross, BOOSTERS.CROSS);
    setState(this.el.boosterSplash, BOOSTERS.COLOR_SPLASH);
    setState(this.el.boosterShuffle, BOOSTERS.SHUFFLE);

    this.el.boosterHintBanner.classList.toggle('hidden', !this.activeBooster);
    if (this.activeBooster === BOOSTERS.HAMMER) {
      this.el.boosterHintBanner.querySelector('span').textContent = 'Tap any candy or frosting to smash it!';
    } else if (this.activeBooster === BOOSTERS.CROSS) {
      this.el.boosterHintBanner.querySelector('span').textContent = 'Tap any tile to blast its entire row & column!';
    } else if (this.activeBooster === BOOSTERS.COLOR_SPLASH) {
      this.el.boosterHintBanner.querySelector('span').textContent = 'Tap a candy to clear all candies of that color!';
    }
  }

  _setActiveBooster(type) {
    this.activeBooster = type;
    this.renderer.boosterTargetMode = type;
    this.renderer.selectedCell = null;
    this._updateBoosterUI();
  }

  _toggleBooster(type) {
    if (this.isBusy || this.isPaused || !this.engine || this.engine.status !== 'playing') return;
    if ((this.saveData.boosters[type] || 0) <= 0) return;
    this.sound.playClick();
    this._setActiveBooster(this.activeBooster === type ? null : type);
  }

  async _useShuffleBooster() {
    if (this.isBusy || this.isPaused || !this.engine || this.engine.status !== 'playing') return;
    if ((this.saveData.boosters[BOOSTERS.SHUFFLE] || 0) <= 0) return;

    this.isBusy = true;
    this._setActiveBooster(null);
    this.saveData.boosters[BOOSTERS.SHUFFLE] -= 1;
    saveSaveData(this.saveData);
    this._updateBoosterUI();

    this.sound.playBooster();
    this.engine.applyBooster(BOOSTERS.SHUFFLE);
    this.renderer.syncBoardImmediate(this.engine.board);
    this._showToast('Sugar Shuffle!');
    this.lastInteractionMs = performance.now();
    this.isBusy = false;
  }

  _localCoords(e) {
    const rect = this.el.boardCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  _onBoardPointerMove(e) {
    const { x, y } = this._localCoords(e);
    const cell = this.renderer.screenToCell(x, y);
    this.renderer.hoverCell = cell;

    if (!this.dragStart || this.isBusy || this.isPaused || !this.engine || this.activeBooster) return;

    const dx = x - this.dragStart.x;
    const dy = y - this.dragStart.y;
    const threshold = this.renderer.cellSize * 0.28;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    let tr = this.dragStart.r;
    let tc = this.dragStart.c;
    if (Math.abs(dx) > Math.abs(dy)) {
      tc += dx > 0 ? 1 : -1;
    } else {
      tr += dy > 0 ? 1 : -1;
    }

    const startCell = { r: this.dragStart.r, c: this.dragStart.c };
    this.dragStart = null;
    this.renderer.selectedCell = null;
    this._attemptPlayerSwap(startCell.r, startCell.c, tr, tc);
  }

  _onBoardPointerDown(e) {
    if (this.isBusy || this.isPaused || !this.engine || this.engine.status !== 'playing') return;
    this.lastInteractionMs = performance.now();
    this.renderer.hintPair = null;

    const { x, y } = this._localCoords(e);
    const cellCoord = this.renderer.screenToCell(x, y);
    if (!cellCoord) return;

    const { r, c } = cellCoord;
    const cell = this.engine.board[r][c];
    if (cell.blocked) return;

    // If a targetable booster is armed
    if (this.activeBooster) {
      this._executeBoosterAt(this.activeBooster, r, c);
      return;
    }

    if (!isCellPlayable(cell) || cell.locked || !cell.candy) return;

    // Click-to-swap if another adjacent cell is already selected
    if (this.renderer.selectedCell) {
      const sel = this.renderer.selectedCell;
      const dist = Math.abs(sel.r - r) + Math.abs(sel.c - c);
      if (dist === 1) {
        this.renderer.selectedCell = null;
        this.dragStart = null;
        this._attemptPlayerSwap(sel.r, sel.c, r, c);
        return;
      }
      if (sel.r === r && sel.c === c) {
        this.renderer.selectedCell = null;
        return;
      }
    }

    this.sound.playClick();
    this.renderer.selectedCell = { r, c };
    this.dragStart = { r, c, x, y };
  }

  async _executeBoosterAt(boosterType, r, c) {
    this.isBusy = true;
    const res = this.engine.applyBooster(boosterType, r, c);
    if (!res.applied) {
      this.sound.playInvalidSwap();
      this.isBusy = false;
      return;
    }

    this.saveData.boosters[boosterType] -= 1;
    saveSaveData(this.saveData);
    this._setActiveBooster(null);
    this.sound.playBooster();

    await this._animateWaveAndCascades(res);
    this.isBusy = false;
  }

  async _attemptPlayerSwap(r1, c1, r2, c2) {
    if (r2 < 0 || r2 >= 8 || c2 < 0 || c2 >= 8) return;
    const cellA = this.engine.board[r1][c1];
    const cellB = this.engine.board[r2][c2];
    if (!isCellPlayable(cellA) || !isCellPlayable(cellB) || cellA.locked || cellB.locked) return;
    if (!cellA.candy || !cellB.candy) return;

    this.isBusy = true;
    this.lastInteractionMs = performance.now();
    this.renderer.hintPair = null;

    const candyA = cellA.candy;
    const candyB = cellB.candy;

    this.sound.playSwap();
    await this.renderer.animateSwap(candyA, r1, c1, candyB, r2, c2, 165);

    const resolution = this.engine.attemptSwap(r1, c1, r2, c2);
    if (!resolution.valid) {
      this.sound.playInvalidSwap();
      await this.renderer.animateSwap(candyA, r2, c2, candyB, r1, c1, 165);
      this.renderer.syncBoardImmediate(this.engine.board);
      this.isBusy = false;
      return;
    }

    this._updateHUD();
    await this._animateWaveAndCascades(resolution);
    this.isBusy = false;
  }

  async _animateWaveAndCascades(initialWave) {
    let wave = initialWave;

    while (wave) {
      this._spawnWaveEffects(wave);

      // Sound feedback for this wave
      if (wave.effects.some((e) => e.type === 'color_bomb' || e.type === 'mega_rainbow')) {
        this.sound.playRainbow();
      } else if (wave.effects.length > 0) {
        this.sound.playExplosion();
      } else {
        this.sound.playMatch(wave.combo);
      }

      if (wave.spawnedSpecials.length > 0) {
        this.sound.playSpecialCreate();
      }

      await this.renderer.animateClear(wave.clearedCandies, 175);
      if (wave.spawnedSpecials.length > 0) {
        await this.renderer.animateSpawnSpecials(wave.spawnedSpecials, 195);
      }

      const movements = this.engine.applyGravityAndRefill();
      await this.renderer.animateFall(movements, 240);

      this._updateHUD();

      wave = this.engine.resolveCascadeStep();
    }

    // Check if board has valid moves; auto-shuffle if stuck
    const playCheck = this.engine.ensurePlayableMoves();
    if (playCheck.shuffled) {
      this._showToast('No moves left — Shuffling candies!');
      this.sound.playBooster();
      this.renderer.syncBoardImmediate(this.engine.board);
    }

    // Evaluate win/loss
    const state = this.engine.evaluateEndState();
    this._updateHUD();

    if (state === 'won') {
      await this._handleVictory();
    } else if (state === 'lost') {
      this._handleDefeat();
    }
  }

  _spawnWaveEffects(wave) {
    const cs = this.renderer.cellSize;
    const pad = this.renderer.padding;

    for (const item of wave.clearedCandies) {
      const pos = this.renderer.cellCenter(item.r, item.c);
      this.particles.spawnCandyExplosion(pos.x, pos.y, item.color || 'yellow', 11);
    }

    for (const fr of wave.frostingDamagedCells) {
      const pos = this.renderer.cellCenter(fr.r, fr.c);
      this.particles.spawnCandyExplosion(pos.x, pos.y, 'blue', 10);
    }

    for (const eff of wave.effects) {
      if (eff.type === 'beam_h') {
        const y = this.renderer.cellCenter(eff.r, 0).y;
        this.particles.spawnBeam(pad, y, this.renderer.boardSizePx - pad, y, eff.color);
        this.renderer.triggerShake(4, 0.16);
      } else if (eff.type === 'beam_v') {
        const x = this.renderer.cellCenter(0, eff.c).x;
        this.particles.spawnBeam(x, pad, x, this.renderer.boardSizePx - pad, eff.color);
        this.renderer.triggerShake(4, 0.16);
      } else if (eff.type === 'cross' || eff.type === 'mega_cross') {
        const cPos = this.renderer.cellCenter(eff.r, eff.c);
        this.particles.spawnBeam(pad, cPos.y, this.renderer.boardSizePx - pad, cPos.y, 'yellow');
        this.particles.spawnBeam(cPos.x, pad, cPos.x, this.renderer.boardSizePx - pad, 'yellow');
        this.particles.spawnBigBlast(cPos.x, cPos.y, 'orange');
        this.renderer.triggerShake(7, 0.24);
      } else if (eff.type === 'wrapped_blast' || eff.type === 'mega_wrapped') {
        const cPos = this.renderer.cellCenter(eff.r, eff.c);
        this.particles.spawnBigBlast(cPos.x, cPos.y, eff.color || 'purple');
        this.renderer.triggerShake(8, 0.26);
      } else if (eff.type === 'color_bomb') {
        const from = this.renderer.cellCenter(eff.fromR, eff.fromC);
        for (const t of eff.targets) {
          const to = this.renderer.cellCenter(t.r, t.c);
          this.particles.spawnRainbowBolt(from.x, from.y, to.x, to.y, eff.color);
        }
        this.renderer.triggerShake(7, 0.24);
      } else if (eff.type === 'mega_rainbow') {
        const cPos = this.renderer.cellCenter(eff.r, eff.c);
        this.particles.spawnBigBlast(cPos.x, cPos.y, 'red');
        this.renderer.triggerShake(10, 0.35);
      } else if (eff.type === 'hammer') {
        const cPos = this.renderer.cellCenter(eff.r, eff.c);
        this.particles.spawnBigBlast(cPos.x, cPos.y, 'yellow');
        this.renderer.triggerShake(5, 0.18);
      }
    }

    // Score & Combo floating popup
    if (wave.clearedCandies.length > 0 || wave.pointsEarned > 0) {
      const anchor = wave.clearedCandies[0] || wave.frostingDamagedCells[0] || { r: 3, c: 3 };
      const pos = this.renderer.cellCenter(anchor.r, anchor.c);
      const label =
        wave.combo >= 2
          ? `${COMBO_WORDS[Math.min(wave.combo, COMBO_WORDS.length - 1)]} +${wave.pointsEarned}`
          : `+${wave.pointsEarned}`;
      const col = wave.combo >= 3 ? '#fff36b' : '#ffffff';
      const scale = Math.min(1.45, 1 + (wave.combo - 1) * 0.12);
      this.particles.spawnPopup(
        Math.max(cs, Math.min(this.renderer.boardSizePx - cs, pos.x)),
        Math.max(cs, pos.y),
        label,
        col,
        scale
      );
    }
  }

  async _handleVictory() {
    this.sound.playWin();
    this.particles.spawnConfettiBurst(this.renderer.boardSizePx, this.renderer.boardSizePx, 100);

    const stars = Math.max(1, this.engine.getStarRating());
    const lvlId = this.currentLevel.id;
    const prevStars = this.saveData.stars[lvlId] || 0;
    const prevBest = this.saveData.highScores[lvlId] || 0;

    this.saveData.stars[lvlId] = Math.max(prevStars, stars);
    this.saveData.highScores[lvlId] = Math.max(prevBest, this.engine.score);

    let rewardNote = '';
    if (lvlId >= this.saveData.unlockedLevel && lvlId < LEVELS.length) {
      this.saveData.unlockedLevel = lvlId + 1;
    }
    // Award a helpful booster on first clear or 3-star mastery
    if (prevStars === 0) {
      const rewardPool = [BOOSTERS.HAMMER, BOOSTERS.CROSS, BOOSTERS.COLOR_SPLASH, BOOSTERS.SHUFFLE];
      const rewardKey = rewardPool[lvlId % rewardPool.length];
      this.saveData.boosters[rewardKey] = (this.saveData.boosters[rewardKey] || 0) + 1;
      const names = {
        [BOOSTERS.HAMMER]: 'Lollipop Hammer',
        [BOOSTERS.CROSS]: 'Cross Blast',
        [BOOSTERS.COLOR_SPLASH]: 'Color Splash',
        [BOOSTERS.SHUFFLE]: 'Sugar Shuffle',
      };
      rewardNote = `🎁 Bonus Reward: +1 ${names[rewardKey]}!`;
    }

    saveSaveData(this.saveData);
    this._updateBoosterUI();

    await new Promise((r) => setTimeout(r, 750));

    this.el.resultBadge.textContent = 'Level Complete!';
    this.el.resultBadge.className = 'result-badge win';
    this.el.resultTitle.textContent =
      stars === 3 ? 'Sweet Perfection!' : stars === 2 ? 'Sugar Master!' : 'Well Played!';
    this.el.resultSubtitle.textContent = `You cleared Level ${lvlId}: ${this.currentLevel.title}`;
    this.el.resultScore.textContent = this.engine.score.toLocaleString();
    this.el.resultRewardNote.textContent = rewardNote;
    this.el.resultRewardNote.classList.toggle('hidden', !rewardNote);

    const starSpans = this.el.resultStars.querySelectorAll('.res-star');
    starSpans.forEach((el, idx) => {
      el.classList.toggle('earned', idx < stars);
    });

    const hasNext = lvlId < LEVELS.length;
    this.el.btnResultPrimary.textContent = hasNext ? 'Next Level ➜' : 'Play Again';
    this.el.resultModal.classList.remove('hidden');
  }

  _handleDefeat() {
    this.sound.playLose();
    this.el.resultBadge.textContent = 'Out of Moves';
    this.el.resultBadge.className = 'result-badge lose';
    this.el.resultTitle.textContent = 'So Close!';
    this.el.resultSubtitle.textContent = `Give Level ${this.currentLevel.id} another tasty try!`;
    this.el.resultScore.textContent = this.engine.score.toLocaleString();
    this.el.resultRewardNote.classList.add('hidden');

    const starSpans = this.el.resultStars.querySelectorAll('.res-star');
    starSpans.forEach((el) => el.classList.remove('earned'));

    this.el.btnResultPrimary.textContent = 'Try Again';
    this.el.resultModal.classList.remove('hidden');
  }

  _renderHowToPlayShowcase() {
    const showcase = this.el.candyShowcase;
    showcase.innerHTML = '';
    const items = [
      { color: 'red', special: SPECIAL_TYPES.NONE, label: 'Red Jelly Bean' },
      { color: 'blue', special: SPECIAL_TYPES.NONE, label: 'Blue Diamond' },
      { color: 'green', special: SPECIAL_TYPES.NONE, label: 'Green Square' },
      { color: 'yellow', special: SPECIAL_TYPES.NONE, label: 'Yellow Drop' },
      { color: 'purple', special: SPECIAL_TYPES.NONE, label: 'Purple Ball' },
      { color: 'orange', special: SPECIAL_TYPES.NONE, label: 'Orange Candy' },
      { color: 'red', special: SPECIAL_TYPES.STRIPED_H, label: 'Match 4 → Striped' },
      { color: 'purple', special: SPECIAL_TYPES.WRAPPED, label: 'L/T Match → Wrapped' },
      { color: null, special: SPECIAL_TYPES.COLOR_BOMB, label: 'Match 5 → Color Bomb' },
    ];
    for (const item of items) {
      const card = document.createElement('div');
      card.className = 'showcase-item';
      card.appendChild(createCandyIconCanvas(item.color, item.special, 40));
      const span = document.createElement('span');
      span.textContent = item.label;
      card.appendChild(span);
      showcase.appendChild(card);
    }
  }

  _loop(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (this.engine) {
      // Idle hint check after 4.5s
      if (
        !this.isBusy &&
        !this.isPaused &&
        this.engine.status === 'playing' &&
        !this.activeBooster &&
        !this.renderer.hintPair &&
        nowMs - this.lastInteractionMs > 4500
      ) {
        const moves = findPossibleMoves(this.engine.board);
        if (moves.length > 0) {
          this.renderer.hintPair = moves[0];
        }
      }

      this.renderer.update(dt, nowMs);
      this.renderer.render(this.engine.board, nowMs / 1000);
    }

    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SweetMatchApp();
});
