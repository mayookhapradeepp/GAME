export const GRID_SIZE = 8;

export const CANDY_COLORS = [
  'red',    // Red Jelly Bean
  'blue',   // Blue Diamond
  'green',  // Green Square
  'yellow', // Yellow Drop
  'purple', // Purple Ball
  'orange', // Orange Candy
];

export const CANDY_META = {
  red: { name: 'Red Jelly Bean', hex: '#ff3b5c', dark: '#a80e2c', light: '#ff9bb0' },
  blue: { name: 'Blue Diamond', hex: '#26a6ff', dark: '#0c52a8', light: '#9be0ff' },
  green: { name: 'Green Square', hex: '#2cd464', dark: '#0d7e34', light: '#a2f7bd' },
  yellow: { name: 'Yellow Drop', hex: '#ffd426', dark: '#c77f00', light: '#fff39c' },
  purple: { name: 'Purple Ball', hex: '#b347ff', dark: '#5e149c', light: '#e4b3ff' },
  orange: { name: 'Orange Candy', hex: '#ff8224', dark: '#b33f00', light: '#ffc58f' },
};

export const SPECIAL_TYPES = {
  NONE: 'none',
  STRIPED_H: 'striped_h',
  STRIPED_V: 'striped_v',
  WRAPPED: 'wrapped',
  COLOR_BOMB: 'color_bomb',
};

export const BOOSTERS = {
  HAMMER: 'hammer',       // Smash single cell or obstacle layer
  CROSS: 'cross',         // Clear entire row + column of chosen cell
  COLOR_SPLASH: 'splash', // Clear all candies of chosen color
  SHUFFLE: 'shuffle',     // Shuffle board immediately
};

export const OBJECTIVE_TYPES = {
  SCORE: 'score',
  CLEAR_TOTAL: 'clear_total',
  COLLECT_COLORS: 'collect_colors',
  CLEAR_JELLY: 'clear_jelly',
  CLEAR_FROSTING: 'clear_frosting',
  CLEAR_LOCKS: 'clear_locks',
};

export const SCORE_VALUES = {
  CANDY_BASE: 30,
  SPECIAL_CREATE_STRIPED: 120,
  SPECIAL_CREATE_WRAPPED: 180,
  SPECIAL_CREATE_COLOR_BOMB: 300,
  SPECIAL_TRIGGER_BONUS: 150,
  JELLY_CLEAR: 100,
  FROSTING_HIT: 80,
  LOCK_CLEAR: 90,
  UNUSED_MOVE_BONUS: 250,
};
