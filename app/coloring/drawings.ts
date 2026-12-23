const DATABASE_NAME = 'paper-arcade-coloring';
const STORE_NAME = 'drawings';

const memory = new Map<string, Blob>();
const pending = new Map<string, { version: number; promise: Promise<Blob> }>();
const versions = new Map<string, number>();
const activeTransactions = new Set<IDBTransaction>();
let nextVersion = 1;

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB is unavailable'));
  if (!databasePromise) {
    databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => reject(request.error ?? new Error('Could not open coloring storage'));
      request.onblocked = () => reject(new Error('Coloring storage upgrade is blocked'));
    }).catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise!;
}

function readStored(database: IDBDatabase, id: string): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined);
    request.onerror = () => reject(request.error ?? new Error('Could not read coloring page'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Could not read coloring page'));
  });
}

function writeStored(database: IDBDatabase, id: string, blob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    activeTransactions.add(transaction);
    transaction.objectStore(STORE_NAME).put(blob, id);
    transaction.oncomplete = () => { activeTransactions.delete(transaction); resolve(); };
    transaction.onerror = () => { activeTransactions.delete(transaction); reject(transaction.error ?? new Error('Could not save coloring page')); };
    transaction.onabort = () => { activeTransactions.delete(transaction); reject(transaction.error ?? new Error('Could not save coloring page')); };
  });
}

/** Drop this module's cached/pending state before the privacy flow deletes the database. */
export function clearDrawingMemory(): void {
  for (const transaction of activeTransactions) {
    try { transaction.abort(); } catch { /* The transaction may have just completed. */ }
  }
  activeTransactions.clear();
  memory.clear();
  pending.clear();
  versions.clear();
  const database = databasePromise;
  databasePromise = undefined;
  void database?.then((opened) => opened.close(), () => undefined);
}

export async function loadDrawing(id: string): Promise<Blob | undefined> {
  const task = pending.get(id);
  if (task) {
    try {
      const blob = await task.promise;
      if (pending.get(id)?.version === task.version || versions.get(id) === task.version) return blob;
    } catch {
      return memory.get(id);
    }
  }
  const cached = memory.get(id);
  if (cached) return cached;
  try {
    return await readStored(await openDatabase(), id);
  } catch {
    return undefined;
  }
}

export function saveDrawing(id: string, snapshot: Promise<Blob>): Promise<void> {
  const version = nextVersion++;
  versions.set(id, version);
  const promise = snapshot;
  pending.set(id, { version, promise });

  return promise.then(async (blob) => {
    if (versions.get(id) !== version) return;
    memory.set(id, blob);
    try {
      const database = await openDatabase();
      if (versions.get(id) !== version) return;
      await writeStored(database, id, blob);
      if (versions.get(id) !== version) {
        // A newer save started while the write transaction was in flight.
        const latest = pending.get(id);
        if (latest) {
          const latestBlob = await latest.promise;
          if (versions.get(id) === latest.version) {
            memory.set(id, latestBlob);
            await writeStored(database, id, latestBlob);
          }
        }
      }
    } catch (error) {
      if (versions.get(id) === version) throw error;
    } finally {
      if (pending.get(id)?.version === version) pending.delete(id);
    }
  }, (error: unknown) => {
    if (pending.get(id)?.version === version) pending.delete(id);
    throw error;
  });
}
