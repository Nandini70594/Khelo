import type { Competition, Match, MatchEvent, Player, Team } from '../data/types';

export interface PersistedDatabase {
  version: number;
  teams: Team[];
  players: Player[];
  competitions: Competition[];
  matches: Match[];
  events: MatchEvent[];
  activeMatchId: string | null;
}

const DB_NAME = 'khelo_basketball_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary';
const LS_FALLBACK_KEY = 'khelo_basketball_db_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadPersistedDatabase(): Promise<PersistedDatabase | null> {
  try {
    const db = await openDatabase();
    return await new Promise<PersistedDatabase | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as PersistedDatabase | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as PersistedDatabase) : null;
    } catch {
      return null;
    }
  }
}

export async function savePersistedDatabase(data: PersistedDatabase): Promise<void> {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors on fallback
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback already written to localStorage
  }
}
