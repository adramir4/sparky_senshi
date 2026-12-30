/* ==========================================================================
   Sparky Senshi — Persistent IndexedDB Voice Audio Cache
   Saves generated Gemini TTS WAV blobs locally so voicelines replay
   instantly & 100% offline at zero repeat token cost.
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_NAME = 'sparky_senshi_voice_vault_v1';
  const STORE_NAME = 'audio_blobs';
  const DB_VERSION = 1;

  let dbPromise = null;
  const memUrlCache = new Map(); // id -> objectURL

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function saveBlob(id, blob, meta = {}) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id,
        blob,
        size: blob.size || 0,
        voice: meta.voice || '',
        updatedAt: Date.now()
      });
      tx.oncomplete = () => {
        if (memUrlCache.has(id)) {
          try { URL.revokeObjectURL(memUrlCache.get(id)); } catch (_) {}
        }
        const url = URL.createObjectURL(blob);
        memUrlCache.set(id, url);
        resolve(url);
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAudioUrl(id) {
    if (memUrlCache.has(id)) return memUrlCache.get(id);
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          const rec = req.result;
          if (!rec || !rec.blob) { resolve(null); return; }
          const url = URL.createObjectURL(rec.blob);
          memUrlCache.set(id, url);
          resolve(url);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function listCachedMeta() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const out = {};
          (req.result || []).forEach((r) => {
            out[r.id] = { size: r.size || (r.blob && r.blob.size) || 0, voice: r.voice || '', updatedAt: r.updatedAt || 0 };
          });
          resolve(out);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return {};
    }
  }

  async function deleteBlob(id) {
    if (memUrlCache.has(id)) {
      try { URL.revokeObjectURL(memUrlCache.get(id)); } catch (_) {}
      memUrlCache.delete(id);
    }
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function clearAll() {
    memUrlCache.forEach((url) => { try { URL.revokeObjectURL(url); } catch (_) {} });
    memUrlCache.clear();
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  global.SparkyVoiceVault = {
    saveBlob,
    getAudioUrl,
    listCachedMeta,
    deleteBlob,
    clearAll
  };
})(window);
