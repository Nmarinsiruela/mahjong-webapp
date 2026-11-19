import { it, expect } from 'vitest';
import { sessionReducer } from '../src/logic/session';
import { createProgress, recordWin, mergeProgress } from '../src/logic/progress';
import { row, face } from './helpers';

const A = face('bamboo', 1);

it('records a win, with its stars, in the same update as the winning move', () => {
  let state = { game: null, progress: createProgress() };
  state = sessionReducer(state, { type: 'start', difficulty: 'hard', level: 4, positions: row(2), faces: [A, A] });
  expect(state.progress.difficulty).toBe('hard');

  state = sessionReducer(state, { type: 'select', index: 0 });
  state = sessionReducer(state, { type: 'select', index: 1 });
  expect(state.game.status).toBe('won');
  expect(state.progress.hard.stars[4]).toBe(3);
  expect(state.progress.hard.unlocked).toBe(5);

  // Actions after the win don't record it again
  expect(sessionReducer(state, { type: 'select', index: 0 })).toBe(state);
});

// Two tabs share one save. The old tab loaded before the new one made progress.
it('keeps progress made in another tab when an old tab saves', () => {
  let newer = createProgress();
  for (let level = 1; level <= 5; level++) newer = recordWin(newer, 'normal', level, 3);
  const stored = newer;

  // The old tab starts level 1, which gives it a new progress object to save
  let oldTab = { game: null, progress: createProgress() };
  oldTab = sessionReducer(oldTab, { type: 'start', difficulty: 'normal', level: 1, positions: row(2), faces: [A, A] });
  const saved = mergeProgress(stored, oldTab.progress);
  expect(saved.normal.unlocked).toBe(6);
  expect(saved.normal.stars).toEqual(stored.normal.stars);
});

it('catches up on progress another tab saved, and ignores saves with nothing new', () => {
  const state = { game: null, progress: createProgress() };
  const other = recordWin(createProgress(), 'hard', 1, 2);

  const synced = sessionReducer(state, { type: 'sync-progress', progress: other });
  expect(synced.progress.hard).toEqual({ unlocked: 2, stars: { 1: 2 } });
  expect(sessionReducer(synced, { type: 'sync-progress', progress: other })).toBe(synced);
});
