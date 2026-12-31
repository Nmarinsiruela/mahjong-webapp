import { DIFFICULTIES, DIFFICULTY_IDS } from './difficulty';
import { LEVEL_COUNT } from './levels';

// Per-difficulty progress: the highest level unlocked and the best star
// rating for each completed level ({ [level]: 1..3 }).

export function createProgress() {
  return {
    difficulty: 'normal',
    ...Object.fromEntries(DIFFICULTY_IDS.map(id => [id, { unlocked: 1, stars: {} }])),
  };
}

/** Merges a saved value over the defaults, discarding anything malformed. */
export function normalizeProgress(saved) {
  const progress = createProgress();
  if (!saved || typeof saved !== 'object') return progress;
  if (DIFFICULTIES[saved.difficulty]) progress.difficulty = saved.difficulty;

  for (const id of DIFFICULTY_IDS) {
    const entry = saved[id];
    if (!entry) continue;
    if (Number.isInteger(entry.unlocked)) {
      progress[id].unlocked = Math.min(LEVEL_COUNT, Math.max(1, entry.unlocked));
    }
    for (const [level, stars] of Object.entries(entry.stars ?? {})) {
      if (Number.isInteger(stars) && stars >= 1 && stars <= 3) progress[id].stars[level] = stars;
    }
    // Beating a level always unlocks the next, even if that level didn't exist
    // yet when the save was made (saves from when the game had 100 levels)
    const beaten = Object.keys(progress[id].stars).map(Number).filter(Number.isInteger);
    progress[id].unlocked = Math.min(LEVEL_COUNT, Math.max(progress[id].unlocked, ...beaten.map(l => l + 1)));
  }
  return progress;
}

/** Records a win: keeps the best star rating and unlocks the next level. */
export function recordWin(progress, difficulty, level, stars) {
  const entry = progress[difficulty];
  const best = Math.max(entry.stars[level] ?? 0, stars);
  const unlocked = Math.max(entry.unlocked, Math.min(level + 1, LEVEL_COUNT));
  if (best === entry.stars[level] && unlocked === entry.unlocked) return progress;
  return { ...progress, [difficulty]: { unlocked, stars: { ...entry.stars, [level]: best } } };
}

/**
 * Combines two copies of progress, e.g. from two open tabs. Progress only
 * moves forward, so the higher unlock and the best stars win; `difficulty` is
 * a preference, so the one from `latest` wins. Returns `base` itself when
 * `latest` adds nothing.
 */
export function mergeProgress(base, latest) {
  let merged = base.difficulty === latest.difficulty ? base : { ...base, difficulty: latest.difficulty };
  for (const id of DIFFICULTY_IDS) {
    const entry = base[id];
    const unlocked = Math.max(entry.unlocked, latest[id].unlocked);
    let { stars } = entry;
    for (const [level, best] of Object.entries(latest[id].stars)) {
      if (best > (stars[level] ?? 0)) stars = { ...stars, [level]: best };
    }
    if (unlocked !== entry.unlocked || stars !== entry.stars) {
      merged = { ...merged, [id]: { unlocked, stars } };
    }
  }
  return merged;
}

/** The level the "play" button should start: the first unlocked one not yet won. */
export function nextLevel(progress, difficulty) {
  const { unlocked, stars } = progress[difficulty];
  for (let level = 1; level <= unlocked; level++) {
    if (!stars[level]) return level;
  }
  return unlocked;
}

export function completedCount(progress, difficulty) {
  return Object.keys(progress[difficulty].stars).length;
}
