export const months = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

export type Achievement = {
  id: string;
  year: number;
  month: number;
  created: number;
  title: string;
  description: string;
  image: Blob;
};

export function readYear(year: number, change?: Achievement | {remove: string}): Promise<Achievement[]> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("monthly-achievements", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("achievements", {keyPath: "id"});
      store.createIndex("year", "year");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("achievements", change ? "readwrite" : "readonly");
      const store = tx.objectStore("achievements");
      if (change) {
        if ("remove" in change) store.delete(change.remove);
        else store.put(change);
      }
      const read = tx.objectStore("achievements").index("year").getAll(year);
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(read.result.sort((a,b) => b.created - a.created));
      db.close();
    };
  });
}

