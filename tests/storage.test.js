import { describe, it, expect, vi, afterEach } from 'vitest';
import { load, save, storageAvailable } from '../src/utils/storage';

function memoryStorage() {
  const data = new Map();
  return {
    data,
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); },
  };
}

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

// Safari with "Block All Cookies": even reading `localStorage` throws
function blockStorage() {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('The operation is insecure.', 'SecurityError'); },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
});

describe('storage', () => {
  it('round-trips saved values', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    save('key', { unlocked: 3 });
    expect(load('key')).toEqual({ unlocked: 3 });
  });

  it('reports working storage and leaves nothing behind', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    expect(storageAvailable()).toBe(true);
    expect(storage.data.size).toBe(0);
  });

  it('reports storage whose writes fail', () => {
    vi.stubGlobal('localStorage', {
      ...memoryStorage(),
      setItem() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); },
    });
    expect(storageAvailable()).toBe(false);
  });

  it('reports blocked storage, while load and save still don’t throw', () => {
    blockStorage();
    expect(storageAvailable()).toBe(false);
    expect(() => save('key', 1)).not.toThrow();
    expect(load('key')).toBeNull();
  });
});
