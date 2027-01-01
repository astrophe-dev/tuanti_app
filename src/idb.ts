// Minimal promise wrapper around IndexedDB. No audio or personal data leaves the device.
// Store "events" holds review and progress events (append-only, keyed by uuid).
// Store "kv" holds small key-value records.

const DB_NAME = "hsk-grove-v1";
const DB_VERSION = 1;

export const EVENTS_STORE = "events";
export const KV_STORE = "kv";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(EVENTS_STORE)) {
        db.createObjectStore(EVENTS_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(KV_STORE)) {
        db.createObjectStore(KV_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open IndexedDB."));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

/** Append one record to a store. Rejects on failure; callers decide whether it matters. */
export async function putRecord(
  storeName: string,
  value: unknown,
  key?: IDBValidKey,
): Promise<void> {
  const db = await openDb();
  try {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request =
      key === undefined ? store.put(value) : store.put(value, key);
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    db.close();
  }
}

/** Read every record of a store. */
export async function getAllRecords<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  try {
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    return await requestToPromise(store.getAll() as IDBRequest<T[]>);
  } finally {
    db.close();
  }
}

/** Read every key/value pair of a store (keys and values come back in the same order). */
export async function getAllEntries<T>(
  storeName: string,
  prefix: string,
): Promise<Array<{ key: IDBValidKey; value: T }>> {
  const db = await openDb();
  try {
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const range = IDBKeyRange.bound(prefix, prefix + "\uffff");
    const [keys, values] = await Promise.all([
      requestToPromise(store.getAllKeys(range)),
      requestToPromise(store.getAll(range) as IDBRequest<T[]>),
    ]);
    return keys.map((key, index) => ({ key, value: values[index]! }));
  } finally {
    db.close();
  }
}

/** Delete one record by key. Rejects on failure; callers decide whether it matters. */
export async function deleteRecord(
  storeName: string,
  key: IDBValidKey,
): Promise<void> {
  const db = await openDb();
  try {
    const transaction = db.transaction(storeName, "readwrite");
    await requestToPromise(transaction.objectStore(storeName).delete(key));
  } finally {
    db.close();
  }
}
