"use client";
import {useRef,useState} from "react";

const modes=["System","Light","Dark"] as const;
export default function Appearance() {
  const panel=useRef<HTMLDialogElement>(null);
  const [mode,setMode]=useState("System");
  return <>
    <button aria-label="Appearance" title="Appearance" className="round absolute right-0 bottom-1"
      onClick={()=>{
        setMode(document.documentElement.dataset.appearance || "System");
        panel.current?.showModal();
      }}>
      <svg aria-hidden width="23" height="23" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8"/>
        <path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>
      </svg>
    </button>
    <dialog ref={panel} aria-labelledby="appearance-heading" className="text-left">
      <div className="grid gap-4 p-6">
        <header className="flex items-center justify-between">
          <h2 id="appearance-heading" className="text-xl font-semibold tracking-tight">Appearance</h2>
          <button aria-label="Close" className="round" onClick={()=>panel.current?.close()}>
            <svg aria-hidden width="20" height="20" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </button>
        </header>
        <fieldset className="overflow-hidden rounded-2xl bg-[var(--secondary)]">
          <legend className="sr-only">Colour scheme</legend>
          {modes.map(option=><label key={option} className="flex min-h-14 cursor-pointer items-center justify-between px-4 hover:bg-[var(--hover)]">
            {option}
            <input type="radio" name="appearance" value={option} checked={mode===option}
              className="size-5 accent-[var(--progress)]" onChange={()=>{
                window.dispatchEvent(new CustomEvent("appearance-choice",{detail:option}));
                setMode(option);
              }}/>
          </label>)}
        </fieldset>
        <p className="text-sm text-[color:var(--muted)]">System follows your device’s light and dark settings.</p>
      </div>
    </dialog>
  </>;
}
