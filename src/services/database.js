const DB_NAME = "ad-envelope-db";
const DB_VERSION = 1;
const STORE = "campaigns";
const LOG_STORE = "activity";
let dbPromise;
const memory = { campaigns: [], activity: [] };

function openDatabase() {
  if (!("indexedDB" in globalThis)) return Promise.resolve(null);
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(LOG_STORE)) db.createObjectStore(LOG_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(() => null);
  return dbPromise;
}

export async function getStorageMode() {
  return await openDatabase() ? "indexeddb" : "memory";
}

async function transact(storeName, mode, action) {
  const db = await openDatabase();
  if (!db) return action(null);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try { result = action(store); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(result?.result ?? result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getCampaigns() {
  const db = await openDatabase();
  if (!db) return [...memory.campaigns].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  return requestResult(db.transaction(STORE, "readonly").objectStore(STORE).getAll()).then(rows => rows.sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)));
}
export async function saveCampaign(campaign) {
  const db = await openDatabase();
  if (!db) {
    const i = memory.campaigns.findIndex(x => x.id === campaign.id);
    if (i < 0) memory.campaigns.push(campaign); else memory.campaigns[i] = campaign;
    return campaign;
  }
  await requestResult(db.transaction(STORE, "readwrite").objectStore(STORE).put(campaign));
  return campaign;
}
export async function deleteCampaign(id) {
  const db = await openDatabase();
  if (!db) { memory.campaigns = memory.campaigns.filter(x => x.id !== id); return; }
  await requestResult(db.transaction(STORE, "readwrite").objectStore(STORE).delete(id));
}
export async function addActivity(entry) {
  const item = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...entry };
  const db = await openDatabase();
  if (!db) { memory.activity.unshift(item); memory.activity = memory.activity.slice(0, 200); return item; }
  await requestResult(db.transaction(LOG_STORE, "readwrite").objectStore(LOG_STORE).put(item));
  return item;
}
export async function getActivity() {
  const db = await openDatabase();
  if (!db) return [...memory.activity].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  return requestResult(db.transaction(LOG_STORE, "readonly").objectStore(LOG_STORE).getAll()).then(rows => rows.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
}
export async function clearAllData() {
  const db = await openDatabase();
  if (!db) { memory.campaigns = []; memory.activity = []; return; }
  await Promise.all([STORE, LOG_STORE].map(name => new Promise((resolve,reject) => {
    const tx = db.transaction(name, "readwrite"); tx.objectStore(name).clear(); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
  })));
}
