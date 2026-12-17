import { OBJECTIVE_TYPES } from './constants.js';

// Helper generators for clean geometric obstacle patterns
const rect = (r1, c1, r2, c2, val = 1) => {
  const out = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      out.push([r, c, val]);
    }
  }
  return out;
};

const corners = () => [
  [0, 0], [0, 7], [7, 0], [7, 7],
];

export const CHAPTERS = [
  { id: 1, name: 'Sugar Meadow', range: [1, 8], theme: 'meadow' },
  { id: 2, name: 'Caramel Canyon', range: [9, 16], theme: 'canyon' },
  { id: 3, name: 'Crystal Castle', range: [17, 24], theme: 'castle' },
];

export const LEVELS = [
  // ================= CHAPTER 1: SUGAR MEADOW (1-8) =================
  {
    id: 1,
    chapter: 1,
    title: 'Sweet Beginnings',
    description: 'Reach 1,200 points by matching 3 or more glossy candies!',
    moves: 18,
    colorCount: 5,
    stars: [1200, 2200, 3400],
    objectives: [
      { type: OBJECTIVE_TYPES.SCORE, target: 1200, label: 'Score 1,200' },
    ],
  },
  {
    id: 2,
    chapter: 1,
    title: 'Ruby Bean Harvest',
    description: 'Collect 18 Red Jelly Beans and 18 Blue Diamonds.',
    moves: 20,
    colorCount: 5,
    stars: [1500, 2600, 3800],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'red', target: 18, label: 'Red Beans' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'blue', target: 18, label: 'Blue Diamonds' },
    ],
  },
  {
    id: 3,
    chapter: 1,
    title: 'Berry Jelly Patch',
    description: 'Clear all 8 Berry Jelly tiles by matching candies on top of them.',
    moves: 20,
    colorCount: 5,
    stars: [1600, 2800, 4200],
    jelly: [
      [3, 2, 1], [3, 3, 1], [3, 4, 1], [3, 5, 1],
      [4, 2, 1], [4, 3, 1], [4, 4, 1], [4, 5, 1],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
    ],
  },
  {
    id: 4,
    chapter: 1,
    title: 'Citrus Splash',
    description: 'Clear 45 candies total before running out of moves!',
    moves: 18,
    colorCount: 5,
    stars: [1800, 3000, 4500],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_TOTAL, target: 45, label: 'Clear Candies' },
    ],
  },
  {
    id: 5,
    chapter: 1,
    title: 'Frosted Wafer Gate',
    description: 'Match next to the Frosted Icing blocks to break all 6 of them.',
    moves: 22,
    colorCount: 5,
    stars: [2000, 3400, 5000],
    frosting: [
      [3, 1, 1], [3, 2, 1], [3, 3, 1],
      [4, 4, 1], [4, 5, 1], [4, 6, 1],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
    ],
  },
  {
    id: 6,
    chapter: 1,
    title: 'Emerald & Lemon Fizz',
    description: 'Collect 22 Green Squares and 22 Yellow Drops.',
    moves: 22,
    colorCount: 6,
    stars: [2200, 3600, 5200],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'green', target: 22, label: 'Green Squares' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'yellow', target: 22, label: 'Yellow Drops' },
    ],
  },
  {
    id: 7,
    chapter: 1,
    title: 'Sugar Lock Trail',
    description: 'Match the locked candies to break all 6 Sugar Locks!',
    moves: 22,
    colorCount: 5,
    stars: [2400, 3900, 5600],
    locks: [
      [2, 2], [2, 5], [3, 3], [3, 4], [5, 2], [5, 5],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_LOCKS, label: 'Break Locks' },
    ],
  },
  {
    id: 8,
    chapter: 1,
    title: 'Meadow Feast',
    description: 'Reach 3,200 points and clear all 12 Berry Jelly tiles.',
    moves: 24,
    colorCount: 6,
    stars: [3200, 4800, 6800],
    jelly: [
      [2, 2, 1], [2, 3, 1], [2, 4, 1], [2, 5, 1],
      [3, 2, 1], [3, 5, 1], [4, 2, 1], [4, 5, 1],
      [5, 2, 1], [5, 3, 1], [5, 4, 1], [5, 5, 1],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
      { type: OBJECTIVE_TYPES.SCORE, target: 3200, label: 'Score 3,200' },
    ],
  },

  // ================= CHAPTER 2: CARAMEL CANYON (9-16) =================
  {
    id: 9,
    chapter: 2,
    title: 'Grape & Tangerine Rush',
    description: 'Collect 26 Purple Balls and 26 Orange Candies.',
    moves: 23,
    colorCount: 6,
    stars: [2800, 4400, 6400],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'purple', target: 26, label: 'Purple Balls' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'orange', target: 26, label: 'Orange Candies' },
    ],
  },
  {
    id: 10,
    chapter: 2,
    title: 'Double Berry Ridge',
    description: 'Smash through 2-layer Berry Jelly across the canyon floor!',
    moves: 25,
    colorCount: 6,
    stars: [3400, 5200, 7400],
    jelly: [
      [4, 1, 2], [4, 2, 2], [4, 5, 2], [4, 6, 2],
      [5, 1, 1], [5, 2, 1], [5, 5, 1], [5, 6, 1],
      [6, 2, 2], [6, 3, 2], [6, 4, 2], [6, 5, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
    ],
  },
  {
    id: 11,
    chapter: 2,
    title: 'Caramel Fortress',
    description: 'Shatter 10 thick Frosted Icing blocks (some take 2 hits!).',
    moves: 24,
    colorCount: 6,
    stars: [3200, 5000, 7200],
    frosting: [
      [2, 2, 2], [2, 3, 1], [2, 4, 1], [2, 5, 2],
      [5, 2, 2], [5, 3, 1], [5, 4, 1], [5, 5, 2],
      [3, 3, 1], [4, 4, 1],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
    ],
  },
  {
    id: 12,
    chapter: 2,
    title: 'Combo Cascade',
    description: 'Clear 80 candies total — use 4-match and 5-match specials!',
    moves: 22,
    colorCount: 5,
    stars: [3800, 5800, 8200],
    blocked: corners(),
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_TOTAL, target: 80, label: 'Clear Candies' },
    ],
  },
  {
    id: 13,
    chapter: 2,
    title: 'Rainbow Recipe',
    description: 'Collect 20 Red, 20 Green, and 20 Yellow candies.',
    moves: 24,
    colorCount: 6,
    stars: [3600, 5400, 7800],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'red', target: 20, label: 'Red Beans' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'green', target: 20, label: 'Green Squares' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'yellow', target: 20, label: 'Yellow Drops' },
    ],
  },
  {
    id: 14,
    chapter: 2,
    title: 'Licorice Crossroad',
    description: 'Unlock 8 Sugar Locks and clear 4 Frosting blocks.',
    moves: 25,
    colorCount: 6,
    stars: [3800, 5800, 8400],
    locks: [
      [1, 3], [1, 4], [3, 1], [4, 1], [3, 6], [4, 6], [6, 3], [6, 4],
    ],
    frosting: [
      [3, 3, 2], [3, 4, 2], [4, 3, 2], [4, 4, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_LOCKS, label: 'Break Locks' },
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
    ],
  },
  {
    id: 15,
    chapter: 2,
    title: 'Sweet Score Sprint',
    description: 'Score 5,500 points in just 20 moves!',
    moves: 20,
    colorCount: 5,
    stars: [5500, 7800, 10500],
    blocked: [[0, 0], [0, 1], [1, 0], [0, 6], [0, 7], [1, 7]],
    objectives: [
      { type: OBJECTIVE_TYPES.SCORE, target: 5500, label: 'Score 5,500' },
    ],
  },
  {
    id: 16,
    chapter: 2,
    title: 'Canyon Finale',
    description: 'Clear all Jelly, break all Frosting, and collect 24 Blue Diamonds.',
    moves: 26,
    colorCount: 6,
    stars: [4500, 6800, 9600],
    jelly: [
      [1, 2, 2], [1, 5, 2], [6, 2, 2], [6, 5, 2],
      [3, 3, 1], [3, 4, 1], [4, 3, 1], [4, 4, 1],
    ],
    frosting: [
      [2, 3, 2], [2, 4, 2], [5, 3, 2], [5, 4, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'blue', target: 24, label: 'Blue Diamonds' },
    ],
  },

  // ================= CHAPTER 3: CRYSTAL CASTLE (17-24) =================
  {
    id: 17,
    chapter: 3,
    title: 'Crystal Courtyard',
    description: 'Clear 16 Jelly tiles inside the sculpted castle courtyard.',
    moves: 24,
    colorCount: 6,
    stars: [4800, 7200, 10000],
    blocked: [...corners(), [0, 1], [1, 0], [0, 6], [1, 7], [6, 0], [7, 1], [6, 7], [7, 6]],
    jelly: rect(2, 2, 5, 5, 1),
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
    ],
  },
  {
    id: 18,
    chapter: 3,
    title: 'Royal Berry Vault',
    description: 'Collect 30 Purple Balls, 30 Red Beans, and break 6 Sugar Locks.',
    moves: 25,
    colorCount: 6,
    stars: [5000, 7500, 10400],
    locks: [
      [2, 1], [2, 6], [4, 3], [4, 4], [6, 1], [6, 6],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'purple', target: 30, label: 'Purple Balls' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'red', target: 30, label: 'Red Beans' },
      { type: OBJECTIVE_TYPES.CLEAR_LOCKS, label: 'Break Locks' },
    ],
  },
  {
    id: 19,
    chapter: 3,
    title: 'Twin Towers of Icing',
    description: 'Smash two towering columns of double-layered Frosted Icing.',
    moves: 26,
    colorCount: 6,
    stars: [5200, 7800, 10800],
    frosting: [
      [1, 2, 2], [2, 2, 2], [3, 2, 2], [4, 2, 2], [5, 2, 2],
      [1, 5, 2], [2, 5, 2], [3, 5, 2], [4, 5, 2], [5, 5, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
    ],
  },
  {
    id: 20,
    chapter: 3,
    title: 'Diamond Avalanche',
    description: 'Clear 105 candies total across an open crystal grid!',
    moves: 24,
    colorCount: 6,
    stars: [5600, 8200, 11400],
    blocked: [[3, 3], [3, 4], [4, 3], [4, 4]],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_TOTAL, target: 105, label: 'Clear Candies' },
    ],
  },
  {
    id: 21,
    chapter: 3,
    title: 'Frozen Jelly Moat',
    description: 'Clear all double-layer Jelly and break the surrounding Frosting.',
    moves: 27,
    colorCount: 6,
    stars: [5800, 8600, 12000],
    frosting: [
      [2, 2, 2], [2, 3, 1], [2, 4, 1], [2, 5, 2],
      [5, 2, 2], [5, 3, 1], [5, 4, 1], [5, 5, 2],
    ],
    jelly: [
      [3, 2, 2], [3, 3, 2], [3, 4, 2], [3, 5, 2],
      [4, 2, 2], [4, 3, 2], [4, 4, 2], [4, 5, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
    ],
  },
  {
    id: 22,
    chapter: 3,
    title: 'Crown Jewel Craze',
    description: 'Collect 28 Blue Diamonds, 28 Orange Candies, and score 6,500!',
    moves: 25,
    colorCount: 6,
    stars: [6500, 9200, 12800],
    blocked: corners(),
    locks: [[2, 3], [2, 4], [5, 3], [5, 4]],
    objectives: [
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'blue', target: 28, label: 'Blue Diamonds' },
      { type: OBJECTIVE_TYPES.COLLECT_COLORS, color: 'orange', target: 28, label: 'Orange Candies' },
      { type: OBJECTIVE_TYPES.SCORE, target: 6500, label: 'Score 6,500' },
    ],
  },
  {
    id: 23,
    chapter: 3,
    title: 'Sugar Storm Gauntlet',
    description: 'Clear 10 Sugar Locks and 12 double-layer Jelly tiles.',
    moves: 26,
    colorCount: 6,
    stars: [6800, 9600, 13400],
    locks: [
      [1, 1], [1, 6], [2, 2], [2, 5], [3, 3],
      [4, 4], [5, 2], [5, 5], [6, 1], [6, 6],
    ],
    jelly: [
      [1, 3, 2], [1, 4, 2], [3, 1, 2], [4, 1, 2],
      [3, 6, 2], [4, 6, 2], [6, 3, 2], [6, 4, 2],
      [3, 4, 2], [4, 3, 2], [2, 3, 2], [5, 4, 2],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_LOCKS, label: 'Break Locks' },
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
    ],
  },
  {
    id: 24,
    chapter: 3,
    title: 'Grand Royal Finale',
    description: 'Master the Castle: clear all Jelly & Frosting, and score 9,000 points!',
    moves: 28,
    colorCount: 6,
    stars: [9000, 12500, 16500],
    blocked: corners(),
    frosting: [
      [1, 3, 2], [1, 4, 2], [6, 3, 2], [6, 4, 2],
      [3, 1, 2], [4, 1, 2], [3, 6, 2], [4, 6, 2],
    ],
    jelly: [
      [2, 2, 2], [2, 5, 2], [5, 2, 2], [5, 5, 2],
      [3, 3, 2], [3, 4, 2], [4, 3, 2], [4, 4, 2],
    ],
    locks: [
      [2, 3], [2, 4], [5, 3], [5, 4],
    ],
    objectives: [
      { type: OBJECTIVE_TYPES.CLEAR_JELLY, label: 'Clear Jelly' },
      { type: OBJECTIVE_TYPES.CLEAR_FROSTING, label: 'Break Frosting' },
      { type: OBJECTIVE_TYPES.SCORE, target: 9000, label: 'Score 9,000' },
    ],
  },
];
