import { useReducer, useEffect, useMemo, useState } from 'react';
import { sessionReducer } from '../logic/session';
import { normalizeProgress, mergeProgress } from '../logic/progress';
import { buildLevel, LEVEL_COUNT } from '../logic/levels';
import { DIFFICULTIES } from '../logic/difficulty';
import { randomSeed } from '../utils/rng';
import { load, save, storageAvailable } from '../utils/storage';

const GAME_KEY = 'mahjong:game:v2';
const PROGRESS_KEY = 'mahjong:progress:v1';

function isValidGame(g) {
  if (!g || !DIFFICULTIES[g.difficulty]) return false;
  if (!Number.isInteger(g.level) || g.level < 1 || g.level > LEVEL_COUNT) return false;
  const n = g.positions?.length;
  return n > 0 && g.faces?.length === n && g.removed?.length === n
    && Array.isArray(g.history) && typeof g.used === 'object' && g.used !== null;
}

function loadSession() {
  const game = load(GAME_KEY);
  return {
    game: isValidGame(game) ? game : null,
    progress: normalizeProgress(load(PROGRESS_KEY)),
  };
}

/**
 * The level in progress, progress across levels, the actions on both, and
 * whether the browser lets them be saved at all (`canSave`).
 */
export function useSession() {
  const [{ game, progress }, dispatch] = useReducer(sessionReducer, null, loadSession);
  const [canSave] = useState(storageAvailable);

  // Persist after every change so a reload resumes mid-level
  useEffect(() => {
    if (game) save(GAME_KEY, game);
  }, [game]);

  // Progress is merged into what's stored rather than replacing it: another
  // tab may have saved newer progress, and an old tab must not wind it back
  useEffect(() => {
    save(PROGRESS_KEY, mergeProgress(normalizeProgress(load(PROGRESS_KEY)), progress));
  }, [progress]);

  // iOS keeps old tabs alive for days. Catch up on what other tabs saved when
  // one of them saves, or when this tab comes back into view.
  useEffect(() => {
    const sync = () => {
      const saved = load(PROGRESS_KEY);
      if (saved) dispatch({ type: 'sync-progress', progress: normalizeProgress(saved) });
    };
    const onStorage = event => { if (event.key === PROGRESS_KEY) sync(); };
    const onVisible = () => { if (document.visibilityState === 'visible') sync(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const actions = useMemo(() => ({
    start: (difficulty, level) => dispatch({ type: 'start', difficulty, level, ...buildLevel(difficulty, level) }),
    setDifficulty: difficulty => dispatch({ type: 'set-difficulty', difficulty }),
    select: index => dispatch({ type: 'select', index }),
    undo: () => dispatch({ type: 'undo' }),
    hint: () => dispatch({ type: 'hint' }),
    shuffle: () => dispatch({ type: 'shuffle', seed: randomSeed() }),
  }), []);

  return { game, progress, canSave, actions };
}
