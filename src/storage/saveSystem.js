import { BOOSTERS } from '../engine/constants.js';

const STORAGE_KEY = 'sweet_match_adventure_save_v1';

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  stars: {},      // { [levelId]: 1|2|3 }
  highScores: {}, // { [levelId]: number }
  boosters: {
    [BOOSTERS.HAMMER]: 3,
    [BOOSTERS.CROSS]: 2,
    [BOOSTERS.COLOR_SPLASH]: 2,
    [BOOSTERS.SHUFFLE]: 3,
  },
  settings: {
    sfxEnabled: true,
    musicEnabled: true,
    sfxVolume: 0.75,
    musicVolume: 0.45,
  },
};

export function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
      stars: { ...(parsed.stars || {}) },
      highScores: { ...(parsed.highScores || {}) },
      boosters: { ...DEFAULT_SAVE.boosters, ...(parsed.boosters || {}) },
      settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveSaveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function getTotalStars(saveData) {
  return Object.values(saveData.stars).reduce((sum, s) => sum + (Number(s) || 0), 0);
}
