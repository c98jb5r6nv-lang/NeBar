// Фото «я приготовил» хранятся в IndexedDB этого браузера: на сервер ничего не уходит.

const DB = "nebar";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const photoKey = (recipeId: string, ts: number) => `${recipeId}:${ts}`;
export const savePhoto = (key: string, blob: Blob) => tx("readwrite", (s) => s.put(blob, key));
export const loadPhoto = (key: string) => tx<Blob | undefined>("readonly", (s) => s.get(key));
export const deletePhoto = (key: string) => tx("readwrite", (s) => s.delete(key));

/** Уменьшает снимок до 1024 px по длинной стороне (JPEG), чтобы не забивать память телефона. */
export async function shrinkImage(file: File, max = 1024): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.82));
}
