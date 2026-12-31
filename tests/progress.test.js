import { describe, it, expect } from 'vitest';
import { createProgress, normalizeProgress, recordWin, mergeProgress, nextLevel, completedCount } from '../src/logic/progress';
import { LEVEL_COUNT } from '../src/logic/levels';

describe('progress', () => {
  it('starts with level 1 unlocked on every difficulty', () => {
    const progress = createProgress();
    expect(progress.easy.unlocked).toBe(1);
    expect(nextLevel(progress, 'hard')).toBe(1);
  });

  it('unlocks the next level and keeps the best stars', () => {
    let progress = recordWin(createProgress(), 'hard', 1, 2);
    expect(progress.hard).toEqual({ unlocked: 2, stars: { 1: 2 } });
    expect(progress.easy.unlocked).toBe(1);

    progress = recordWin(progress, 'hard', 1, 1);
    expect(progress.hard.stars[1]).toBe(2);
    progress = recordWin(progress, 'hard', 1, 3);
    expect(progress.hard.stars[1]).toBe(3);
  });

  it('returns the same object when nothing changes', () => {
    const progress = recordWin(createProgress(), 'easy', 1, 3);
    expect(recordWin(progress, 'easy', 1, 3)).toBe(progress);
  });

  it('never unlocks past the last level', () => {
    const progress = recordWin(createProgress(), 'easy', LEVEL_COUNT, 3);
    expect(progress.easy.unlocked).toBe(LEVEL_COUNT);
  });

  it('points "play" at the first unlocked level not yet won', () => {
    let progress = recordWin(createProgress(), 'normal', 1, 3);
    progress = recordWin(progress, 'normal', 2, 3);
    expect(nextLevel(progress, 'normal')).toBe(3);
    expect(completedCount(progress, 'normal')).toBe(2);
  });

  it('merges two copies, keeping the higher unlock and the best stars of each', () => {
    let tabA = recordWin(createProgress(), 'normal', 1, 3);
    tabA = recordWin(tabA, 'easy', 1, 1);
    let tabB = recordWin(createProgress(), 'normal', 1, 1);
    tabB = recordWin(tabB, 'normal', 2, 2);
    tabB = { ...recordWin(tabB, 'easy', 1, 3), difficulty: 'easy' };

    const merged = mergeProgress(tabA, tabB);
    expect(merged.normal).toEqual({ unlocked: 3, stars: { 1: 3, 2: 2 } });
    expect(merged.easy).toEqual({ unlocked: 2, stars: { 1: 3 } });
    expect(merged.hard).toEqual({ unlocked: 1, stars: {} });
    expect(merged.difficulty).toBe('easy');
  });

  it('returns the base itself when merging in nothing new', () => {
    const progress = recordWin(recordWin(createProgress(), 'hard', 1, 3), 'hard', 2, 2);
    expect(mergeProgress(progress, createProgress())).toBe(progress);
    expect(mergeProgress(progress, recordWin(createProgress(), 'hard', 1, 1))).toBe(progress);
  });

  it('unlocks level 101 for saves that beat level 100 when it was the last', () => {
    const saved = stars => normalizeProgress({ normal: { unlocked: 100, stars } });
    expect(saved({ 99: 3, 100: 2 }).normal.unlocked).toBe(101);
    expect(nextLevel(saved({ 99: 3 }), 'normal')).toBe(1);
    expect(saved({ 99: 3 }).normal.unlocked).toBe(100);
    expect(saved({ [LEVEL_COUNT]: 3 }).normal.unlocked).toBe(LEVEL_COUNT);
  });

  it('discards malformed saved data', () => {
    const progress = normalizeProgress({
      difficulty: 'impossible',
      easy: { unlocked: 999, stars: { 1: 3, 2: 7, 3: 'x' } },
      hard: 'nope',
    });
    expect(progress.difficulty).toBe('normal');
    expect(progress.easy).toEqual({ unlocked: LEVEL_COUNT, stars: { 1: 3 } });
    expect(progress.hard).toEqual({ unlocked: 1, stars: {} });
    expect(normalizeProgress(null)).toEqual(createProgress());
  });
});
