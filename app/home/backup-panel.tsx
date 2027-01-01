"use client";
import {useState,useRef} from "react";
import {pack,unpack,merge,download} from "./backup";

export default function Backup() {
  const dialog=useRef<HTMLDialogElement>(null);
  const picker=useRef<HTMLInputElement>(null);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [pending,setPending]=useState<Awaited<ReturnType<typeof unpack>>>();
  async function run(action:()=>Promise<string>,error:string) {
    setBusy(true);
    setMessage("Working…");
    try {setMessage(await action())}
    catch {setMessage(error)}
    finally {setBusy(false)}
  }
  return <>
    <button aria-label="Backup and restore" className="round absolute left-0 bottom-1" onClick={()=>{
      setMessage(""); setPending(undefined); dialog.current?.showModal();
    }}>
      <svg aria-hidden width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M4 10a8.5 8.5 0 1 1 1 7M4 5v5h5M12 16V8m-3 3 3-3 3 3"/>
      </svg>
    </button>
    <dialog ref={dialog} aria-labelledby="backup-heading" className="text-left" onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>setPending(undefined)}>
      <div className="grid gap-4 p-6">
        <header className="flex items-center justify-between gap-2">
          <h2 id="backup-heading" className="text-xl font-semibold tracking-tight">Backup &amp; Restore</h2>
          <button aria-label="Close" disabled={busy} className="round" onClick={()=>dialog.current?.close()}>
            <svg aria-hidden width="20" height="20" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        </header>
        {pending ? <>
          <p>{pending.goals.length} goals · {pending.achievements.length} achievements</p>
          <p className="text-sm">Only missing items will be added. Existing items and edits stay as they are.</p>
          <button disabled={busy} className="h-12 rounded-full bg-[var(--primary)] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)]" onClick={()=>run(async()=>{
            const count=await merge(pending);
            setPending(undefined);
            return count ? "Restored "+count+(count===1?" item.":" items.") : "Everything is already here.";
          },"Restore incomplete. Check available storage and retry.")}>Restore missing items</button>
          <button className="min-h-11" disabled={busy} onClick={()=>{setPending(undefined);setMessage("")}}>Cancel</button>
        </> : <>
          <p className="text-[15px]">Save all goals, achievements and photos in one .goals file. Keep it somewhere private. The file is not encrypted.</p>
          <button disabled={busy} className="h-12 rounded-full bg-[var(--primary)] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)]" onClick={()=>run(async()=>download(await pack()),"Could not save the backup. Check storage and try again.")}>Save backup</button>
          <button disabled={busy} className="h-12 rounded-full bg-[var(--secondary)] font-semibold hover:bg-[var(--hover)]" onClick={()=>picker.current?.click()}>Restore from file</button>
          <input hidden type="file" ref={picker} accept="*/*" aria-label="Backup file" onChange={e=>{
            const file=e.target.files?.[0];
            e.target.value="";
            if(file) void run(async()=>{setPending(await unpack(file));return ""},"Invalid or damaged backup. No changes made.");
          }}/>
        </>}
        {!pending && typeof window!=="undefined" && window.GoalsUpdater && <button disabled={busy} className="min-h-11 text-sm font-semibold text-[color:var(--link)] hover:underline" onClick={()=>{
          dialog.current?.close();
          window.dispatchEvent(new Event("check-updates"));
        }}>Check for updates · v{window.GoalsUpdater.version()}</button>}
        {message && <p className="text-sm" role="status">{message}</p>}
      </div>
    </dialog>
  </>;
}


