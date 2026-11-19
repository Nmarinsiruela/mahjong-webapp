// localStorage access that never throws: private browsing, a full quota or a
// corrupt value all just behave as "nothing saved". storageAvailable() lets
// the UI tell the player when that is happening.

const PROBE_KEY = 'mahjong:probe';

export function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* ignore */ }
}

/**
 * Whether a value written now can be read back. False when the browser blocks
 * site data (e.g. Safari's "Block All Cookies", where merely reading
 * `localStorage` throws) or storage is otherwise unusable.
 */
export function storageAvailable() {
  try {
    localStorage.setItem(PROBE_KEY, '1');
    const ok = localStorage.getItem(PROBE_KEY) === '1';
    localStorage.removeItem(PROBE_KEY);
    return ok;
  } catch {
    return false;
  }
}
