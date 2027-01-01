import {useEffect, useRef, useState} from "react";

declare global {
  interface Window {
    GoalsUpdater?: {version():string; check(manual:boolean):void; update():void};
  }
}

export default function Updates() {
  const sheet=useRef<HTMLDialogElement>(null);
  const [status,setStatus]=useState("");
  const [detail,setDetail]=useState("");
  const [release,setRelease]=useState("");
  useEffect(()=>{
    const api=window.GoalsUpdater;
    if(!api) return;
    function receive(event:Event) {
      const [state,value]=(event as CustomEvent<[string,string]>).detail;
      if(state==="installer") {sheet.current?.close(); return;}
      setStatus(state);
      setDetail(value);
      if(state==="available") setRelease(value);
      if(!sheet.current?.open) sheet.current?.showModal();
    }
    function check() {
      if(document.visibilityState==="visible" && !document.querySelector("dialog[open]")) api?.check(false);
    }
    function manual() {
      setRelease("");
      api?.check(true);
    }
    window.addEventListener("goals-update",receive);
    window.addEventListener("check-updates",manual);
    document.addEventListener("visibilitychange",check);
    check();
    return ()=>{
      window.removeEventListener("goals-update",receive);
      window.removeEventListener("check-updates",manual);
      document.removeEventListener("visibilitychange",check);
    };
  },[]);
  const [version,...notes]=release.split("\n");
  const busy=status==="progress";
  const available=status==="available";
  return <dialog ref={sheet} aria-labelledby="update-title" onCancel={e=>{if(busy)e.preventDefault()}}>
    <div className="grid gap-4 p-6 text-left">
      <h2 id="update-title" className="text-2xl font-semibold tracking-tight">
        {available ? "Goals "+version+" is available" : busy ? "Downloading "+version :
          status==="current" ? "You're up to date" : status==="error" ? "Update unavailable" : "Checking for updates…"}
      </h2>
      {available && <>
        <div className="max-h-[34dvh] overflow-auto whitespace-pre-wrap text-[15px] [overflow-wrap:anywhere]">{notes.join("\n").replace(/^#+ +/gm,"").replaceAll("**","")}</div>
        <p className="text-sm text-[color:var(--hint)]">Android may ask you to allow installs from Goals. Review the update in the system installer.</p>
        <button className="h-12 rounded-full bg-[var(--primary)] font-semibold text-[color:var(--on-primary)]" onClick={()=>window.GoalsUpdater?.update()}>Update now</button>
      </>}
      {status==="current" && <p>Goals v{detail} is the latest release.</p>}
      {status==="error" && <p role="alert">{detail}</p>}
      {busy ? <div role="status">
        <progress aria-label="Download progress" className="w-full accent-[var(--progress)]" value={Number(detail)} max="100"/>
        <p>{detail==="100" ? "Verifying update…" : detail+"%"}</p>
      </div> : <button className="min-h-11 rounded-full bg-[var(--secondary)] font-medium" onClick={()=>sheet.current?.close()}>{available?"Later":"Close"}</button>}
    </div>
  </dialog>;
}
