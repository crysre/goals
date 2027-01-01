export type Goal = {
  id: string;
  title: string;
  note: string;
  created: number;
  completed: number | null;
};

export function goalsDB(change?: Goal): Promise<Goal[]> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("monthly-goals", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("goals", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("goals", change ? "readwrite" : "readonly");
      const store = tx.objectStore("goals");
      if (change) store.put(change);
      const read = store.getAll();
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        resolve(read.result);
        if (change) window.dispatchEvent(new Event("goals-changed"));
      };
      db.close();
    };
  });
}
