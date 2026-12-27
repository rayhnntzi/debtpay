export interface IncomingSharePayload {
  kind: "file" | "text_only";
  name: string | null;
  type: string | null;
  size: number;
  buffer: ArrayBuffer | null;
  title: string;
  text: string;
  url: string;
  receivedAt: number;
}

const SHARE_DB_NAME = "debtpay-share-target";
const SHARE_STORE_NAME = "incoming";
const SHARE_KEY = "latest";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable."));
      return;
    }
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readIncomingShare(): Promise<IncomingSharePayload | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE_NAME, "readonly");
      const req = tx.objectStore(SHARE_STORE_NAME).get(SHARE_KEY);
      req.onsuccess = () => resolve((req.result as IncomingSharePayload) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearIncomingShare(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
      tx.objectStore(SHARE_STORE_NAME).delete(SHARE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup failures
  }
}
