import type {Goal} from "../goals";
import type {Achievement} from "../recap/data";

type Entry = Goal | Achievement;
type Name = "goals" | "achievements";

// Each database commits independently. A retry skips anything already committed.
function records(name: Name, incoming?: Entry[]): Promise<Entry[]> {
  return new Promise((resolve,reject) => {
    const req = indexedDB.open("monthly-" + name,1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(name,{keyPath:"id"});
      if (name === "achievements") store.createIndex("year","year");
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(name,incoming ? "readwrite":"readonly");
      const store = tx.objectStore(name);
      const read = store.getAll();
      let rows: Entry[] = [];
      read.onsuccess = () => {
        const ids = new Set(read.result.map(row=>row.id));
        rows = incoming ? incoming.filter(row=>!ids.has(row.id)) : read.result;
        if (incoming) for (const row of rows) store.add(row);
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(rows);
      db.close();
    };
  });
}

async function digest(blob:Blob) {
  const bytes = await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}

// Fixed prefix, metadata length and checksum, JSON metadata, then original photo bytes.
export async function pack() {
  const goals = await records("goals");
  const entries = await records("achievements") as Achievement[];
  const photos = [];
  for (const {image,...entry} of entries) {
    photos.push({...entry,size:image.size,type:image.type,hash:await digest(image)});
  }
  const meta = new Blob([JSON.stringify({goals,photos})]);
  const prefix = "GOALS01:" + String(meta.size).padStart(12,"0") + await digest(meta);
  return new Blob([prefix,meta,...entries.map(row=>row.image)],{type:"application/octet-stream"});
}

export async function unpack(file:Blob) {
  const prefix = await file.slice(0,84).text();
  const length = Number(prefix.slice(8,20));
  if (!/^GOALS01:\d{12}[a-f0-9]{64}$/.test(prefix) || length > 32*1024*1024) throw Error();
  let offset = 84 + length;
  const meta = file.slice(84,offset);
  if (await digest(meta) !== prefix.slice(20)) throw Error();
  const {goals,photos} = JSON.parse(await meta.text());
  if (!Array.isArray(goals) || !Array.isArray(photos)) throw Error();
  const valid = (r:Entry) => typeof r.id==="string" && r.id.length>0 && typeof r.title==="string"
    && r.title.trim() && Number.isSafeInteger(r.created);
  for (const list of [goals,photos]) {
    if (!list.every(valid) || new Set(list.map(r=>r.id)).size!==list.length) throw Error();
  }
  for (const g of goals) {
    if (typeof g.note!=="string" || !(g.completed===null || Number.isSafeInteger(g.completed))) throw Error();
  }
  const achievements:Achievement[] = [];
  for (const p of photos) {
    if (!Number.isInteger(p.year) || !Number.isInteger(p.month) || p.month<1 || p.month>12 ||
        typeof p.description!=="string" || !Number.isSafeInteger(p.size) || p.size<=0 ||
        offset+p.size>file.size || !["image/webp","image/png","image/jpeg"].includes(p.type)) throw Error();
    const image = new Blob([await file.slice(offset,offset+p.size).arrayBuffer()],{type:p.type});
    if (await digest(image)!==p.hash) throw Error();
    (await createImageBitmap(image)).close();
    offset+=p.size;
    const {id,title,created,year,month,description} = p;
    achievements.push({id,title,created,year,month,description,image});
  }
  if (offset!==file.size) throw Error();
  return {goals: goals as Goal[],achievements};
}

export async function merge(data:Awaited<ReturnType<typeof unpack>>) {
  const photos = await records("achievements",data.achievements);
  const goals = await records("goals",data.goals);
  window.dispatchEvent(new Event("goals-changed"));
  return photos.length + goals.length;
}

type Writer = {choose():void;write(chunk:string):boolean;finish():boolean};
export async function download(file:Blob) {
  const writer = (window as Window & {GoalsWriter?:Writer}).GoalsWriter;
  if (!writer) {
    const link=document.createElement("a");
    link.href=URL.createObjectURL(file);
    link.download="Goals-"+new Date().toISOString().slice(0,10)+".goals";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    return "Backup download started.";
  }
  const ready = await new Promise<boolean>(resolve=>{
    window.addEventListener("backup-target",e=>resolve((e as CustomEvent).detail),{once:true});
    writer.choose();
  });
  if (!ready) return "Backup canceled.";
  let closed = false;
  try {
    for (let i=0;i<file.size;i+=196608) {
      const bytes = new Uint8Array(await file.slice(i,i+196608).arrayBuffer());
      let binary="";
      for (let j=0;j<bytes.length;j+=8192) binary+=String.fromCharCode(...bytes.subarray(j,j+8192));
      if (!writer.write(btoa(binary))) throw Error();
    }
  } finally { closed=writer.finish(); }
  if (!closed) throw Error();
  return "Backup saved.";
}
