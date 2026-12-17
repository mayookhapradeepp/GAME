import { CHAPTERS, LEVELS } from '../engine/levels.js';
import { OBJECTIVE_TYPES } from '../engine/constants.js';
import { drawCandyShape } from './renderer.js';

export function renderLevelMap(container, saveData, onSelectLevel) {
  container.innerHTML = '';

  const chaptersWrap = document.createElement('div');
  chaptersWrap.className = 'chapters-list';

  for (const chapter of CHAPTERS) {
    const [startId, endId] = chapter.range;
    const chapterLevels = LEVELS.filter((l) => l.id >= startId && l.id <= endId);

    const section = document.createElement('section');
    section.className = `chapter-card chapter-${chapter.theme}`;

    const header = document.createElement('div');
    header.className = 'chapter-header';
    const chapterStars = chapterLevels.reduce(
      (sum, l) => sum + (Number(saveData.stars[l.id]) || 0),
      0
    );
    header.innerHTML = `
      <div>
        <span class="chapter-badge">Chapter ${chapter.id}</span>
        <h2 class="chapter-title">${chapter.name}</h2>
      </div>
      <div class="chapter-stars">★ ${chapterStars} / ${chapterLevels.length * 3}</div>
    `;
    section.appendChild(header);

    // Winding path grid of level nodes
    const pathGrid = document.createElement('div');
    pathGrid.className = 'level-path-grid';

    chapterLevels.forEach((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const isCurrent = lvl.id === saveData.unlockedLevel;
      const earnedStars = Number(saveData.stars[lvl.id]) || 0;

      const node = document.createElement('button');
      node.type = 'button';
      node.className = [
        'level-node',
        unlocked ? 'unlocked' : 'locked',
        isCurrent ? 'current' : '',
        earnedStars > 0 ? 'completed' : '',
      ]
        .filter(Boolean)
        .join(' ');
      node.disabled = !unlocked;
      node.dataset.levelId = String(lvl.id);
      node.title = unlocked ? `Level ${lvl.id}: ${lvl.title}` : `Complete Level ${lvl.id - 1} to unlock`;

      // Winding horizontal offset pattern
      const row = Math.floor(idx / 4);
      const colInRow = idx % 4;
      const visualCol = row % 2 === 0 ? colInRow : 3 - colInRow;
      node.style.gridColumn = String(visualCol + 1);
      node.style.gridRow = String(row + 1);

      const starsHtml = [1, 2, 3]
        .map((n) => `<span class="node-star ${n <= earnedStars ? 'lit' : ''}">★</span>`)
        .join('');

      node.innerHTML = `
        <span class="node-num">${unlocked ? lvl.id : '🔒'}</span>
        <span class="node-title">${lvl.title}</span>
        <span class="node-stars">${starsHtml}</span>
      `;

      if (unlocked) {
        node.addEventListener('click', () => onSelectLevel(lvl));
      }
      pathGrid.appendChild(node);
    });

    section.appendChild(pathGrid);
    chaptersWrap.appendChild(section);
  }

  container.appendChild(chaptersWrap);
}

/**
 * Renders a mini glossy candy canvas badge for UI objective chips and guides.
 */
export function createCandyIconCanvas(color, special = 'none', size = 28) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = size * dpr;
  c.height = size * dpr;
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  drawCandyShape(ctx, color, special, size / 2, size / 2, size * 0.9, 0);
  return c;
}

export function formatObjectiveBadge(obj) {
  switch (obj.type) {
    case OBJECTIVE_TYPES.SCORE:
      return { iconType: 'star', text: `${obj.target.toLocaleString()} pts` };
    case OBJECTIVE_TYPES.CLEAR_TOTAL:
      return { iconType: 'candy', text: `${obj.target} candies` };
    case OBJECTIVE_TYPES.COLLECT_COLORS:
      return { iconType: 'color', color: obj.color, text: `${obj.target}` };
    case OBJECTIVE_TYPES.CLEAR_JELLY:
      return { iconType: 'jelly', text: 'All Jelly' };
    case OBJECTIVE_TYPES.CLEAR_FROSTING:
      return { iconType: 'frosting', text: 'All Frosting' };
    case OBJECTIVE_TYPES.CLEAR_LOCKS:
      return { iconType: 'lock', text: 'All Locks' };
    default:
      return { iconType: 'star', text: obj.label || 'Goal' };
  }
}
