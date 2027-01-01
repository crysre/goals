"use client";

import { useEffect, useState, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { goalsDB, type Goal } from "../goals";

function Check() {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 20 20">
    <path d="m4 10 4 4 8-8" stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

function Card({goal, update}: {goal: Goal; update: (goal: Goal) => void}) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const start = useRef<number | null>(null);
  const [undo, setUndo] = useState(false);
  const done = goal.completed !== null;
  useEffect(() => {
    if (!goal.completed) return;
    const remaining = goal.completed + 5000 - Date.now();
    if (remaining <= 0) return;
    setUndo(true);
    const timer = setTimeout(() => setUndo(false), remaining);
    return () => clearTimeout(timer);
  }, [goal.completed]);

  function complete() {
    update({...goal, completed: Date.now()});
  }
  function reset() {
    start.current = null;
    if (reduced) x.set(0);
    else animate(x, 0, {type:"spring", stiffness:460, damping:34});
  }
  return <motion.li layout={!reduced} transition={{duration:0.2}} className="goal">
    {!done && <div aria-hidden className="absolute inset-y-0 left-6 flex items-center text-[color:var(--on-primary)]"><Check/></div>}
    <motion.div className="goal-body" style={{x, touchAction: done ? "auto" : "pan-y pinch-zoom"}}
      onPointerDown={e => {
        if (done || !e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        x.stop();
        start.current = e.clientX - x.get();
      }}
      onPointerMove={e => {
        if (start.current === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        x.set(Math.min(e.currentTarget.clientWidth, Math.max(0, e.clientX - start.current)));
      }}
      onPointerUp={e => {
        if (start.current === null || !e.isPrimary) return;
        if (x.get() >= e.currentTarget.clientWidth * .35) complete();
        reset();
      }}
      onLostPointerCapture={() => { if (start.current !== null) reset(); }}>
      {done ? <span className="mx-2 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--badge)] text-[color:var(--on-primary)]"><Check/></span> :
        <button className="check" aria-label={"Complete " + goal.title} onClick={complete}><span/></button>}
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <h3 className="text-[18px] font-semibold leading-snug tracking-tight">{goal.title}</h3>
        {goal.note && <p className="mt-1 whitespace-pre-wrap text-[15px] leading-5 text-[color:var(--muted)]">{goal.note}</p>}
      </div>
      {undo && <button className="min-h-11 px-2 font-semibold text-[color:var(--undo)] hover:underline" onClick={() => update({...goal,completed:null})}>Undo</button>}
    </motion.div>
  </motion.li>;
}

export default function Goals() {
  const [items,setItems] = useState<Goal[] | null>(null);
  const [error,setError] = useState("");
  useEffect(() => {
    let active = true;
    function load() {
      goalsDB().then(rows => {
        if (active) { setItems(rows); setError(""); }
      }).catch(() => setError("Could not load goals. Check browser storage and reload."));
    }
    load();
    window.addEventListener("goals-changed",load);
    window.addEventListener("focus",load);
    return () => {
      active = false;
      window.removeEventListener("goals-changed",load);
      window.removeEventListener("focus",load);
    };
  }, []);
  function update(goal: Goal) {
    goalsDB(goal).catch(() => setError("Could not update this goal. Please try again."));
  }
  const pending = items?.filter(g => !g.completed).sort((a,b) => b.created-a.created);
  const done = items?.filter(g => g.completed).sort((a,b) => Number(b.completed)-Number(a.completed));
  const card = (g: Goal) => <Card key={g.id} goal={g} update={update}/>;
  return <div className="mt-7">
    {error && <p role="alert">{error}</p>}
    {pending?.length === 0 && <div className={done?.length ? "my-8" : "mt-[24dvh]"}>
      <h2 className="text-xl font-semibold tracking-tight">{done?.length ? "All caught up" : "What’s your first goal?"}</h2>
      <p className="mt-2 text-[color:var(--muted)]">Tap + to add a goal.</p>
    </div>}
    <ul className="grid gap-4">{pending?.map(card)}</ul>
    {!!done?.length && <section className="mt-9">
      <h2 className="mb-4 text-left text-xl font-semibold tracking-tight">Completed</h2>
      <ul className="grid gap-4">{done.map(card)}</ul>
    </section>}
  </div>;
}
