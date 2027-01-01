"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { months, readYear, type Achievement } from "./data";
import { shrink } from "./image";
import "./album.css";

function Photo({blob}: {blob: Blob}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const src = URL.createObjectURL(blob);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  return <img src={url} alt="" className="size-full object-cover"/>;
}

function Plus({close=false}: {close?: boolean}) {
  return <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" className={close ? "rotate-45" : ""}>
    <path d="M4 12h16M12 4v16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}

export default function Album({year, month}: {year:number; month:number}) {
  const [records,setRecords] = useState<Achievement[]>();
  const [failed,setFailed] = useState(false);
  const [editing,setEditing] = useState<Achievement>();
  const [photo,setPhoto] = useState<Blob>();
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const items = records?.filter(item => item.month === month);

  useEffect(() => {
    let active = true;
    readYear(year).then(rows => { if (active) setRecords(rows); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [year]);

  function open(item?:Achievement) {
    setEditing(item);
    setPhoto(item?.image);
    setError("");
    dialog.current?.showModal();
    dialog.current?.scrollTo(0,0);
  }

  async function persist(change: Achievement | {remove:string}) {
    setBusy(true);
    setError("");
    try {
      setRecords(await readYear(year,change));
      dialog.current?.close();
    } catch {
      setError("Could not save changes. Check your device storage and try again.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title")).trim();
    if (!photo) return setError("Choose a photo first.");
    if (!title) return setError("Enter a title.");
    if (!busy) void persist({
      id:editing?.id ?? crypto.randomUUID(), created:editing?.created ?? Date.now(),
      year, month, title, description:String(data.get("description")).trim(), image:photo,
    });
  }

  return <>
    <header className="album-header">
      <Link href="/recap" aria-label="Back to recap" className="round">
        <svg aria-hidden width="22" height="22" viewBox="0 0 22 22"><path d="M14 4 7 11l7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </Link>
      <h1>{months[month-1]}</h1>
      <button className="round" aria-label="Add achievement" onClick={()=>open()}><Plus/></button>
    </header>
    {failed && <p role="alert">Could not load achievements. Check browser storage and reload.</p>}
    {items?.length === 0 && <div className="mt-[24dvh]">
      <h2 className="text-xl font-semibold tracking-tight">What did you achieve?</h2>
      <p className="mt-2 text-[color:var(--muted)]">Tap + above to add your first photo.</p>
    </div>}
    <div className="mt-7 grid grid-cols-2 items-start gap-4">
      {items?.map(item => <button className="memory" key={item.id} onClick={()=>open(item)}>
        <span className="block aspect-square overflow-hidden rounded-2xl"><Photo blob={item.image}/></span>
        <span className="block px-1.5 pt-3 pb-2">
          <strong className="block text-[17px] leading-tight font-semibold tracking-tight">{item.title}</strong>
          {item.description && <span className="mt-1 line-clamp-3 text-sm text-[color:var(--muted)]">{item.description}</span>}
        </span>
      </button>)}
    </div>
    <dialog ref={dialog} className="editor" aria-labelledby="editor-heading"
      onCancel={event=>{if(busy) event.preventDefault()}}
      onClose={()=>{setEditing(undefined);setPhoto(undefined);dialog.current?.querySelector("form")?.reset()}}>
      <header className="flex items-center justify-between gap-2 px-5 py-4">
        <h2 id="editor-heading" className="text-[21px] font-semibold tracking-tight">{editing?"Edit achievement":"New achievement"}</h2>
        <button className="round" disabled={busy} aria-label="Close" onClick={()=>dialog.current?.close()}><Plus close/></button>
      </header>
      <form key={editing?.id ?? "new"} onSubmit={save} className="grid gap-4 px-5 pb-6">
        <label className="picker">
          {photo && <Photo blob={photo}/>}
          <span>{photo?"Change photo":"Choose photo"}</span>
          <input aria-label="Photo" type="file" accept="image/*" disabled={busy} onChange={async event=>{
            const file=event.target.files?.[0];
            event.target.value="";
            if(!file) return;
            setBusy(true);
            setError("");
            try {setPhoto(await shrink(file))}
            catch {setError("Could not open that photo. Try a JPEG, PNG or WebP image.")}
            finally {setBusy(false)}
          }}/>
        </label>
        <label>Title<input name="title" required defaultValue={editing?.title} placeholder="What did you achieve?"/></label>
        <label>Description (optional)<textarea name="description" rows={2} defaultValue={editing?.description} placeholder="Add a few details"/></label>
        {error && <p role="alert" className="text-sm text-[color:var(--danger)]">{error}</p>}
        <button disabled={busy} className="h-12 rounded-full bg-[var(--primary)] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)] disabled:opacity-60">{editing?"Save changes":"Save achievement"}</button>
        {editing && <button type="button" disabled={busy} className="min-h-11 text-[color:var(--danger)] hover:underline"
          onClick={()=>{if(confirm("Delete this achievement and its photo?")) void persist({remove:editing.id})}}>Delete achievement</button>}
      </form>
    </dialog>
  </>;
}
