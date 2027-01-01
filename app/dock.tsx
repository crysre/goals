"use client";

import { useRef, useState, type FormEvent } from "react";
import { goalsDB } from "./goals";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

export default function Dock() {
  const recap = usePathname().startsWith("/recap");
  const reduce = useReducedMotion();
  const sheet = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title")).trim();
    if (!title) {
      setError("Enter a goal title.");
      form.querySelector("input")?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await goalsDB({ id: crypto.randomUUID(), title, note: String(data.get("note")).trim(),
        created: Date.now(), completed: null });
      form.reset();
      sheet.current?.close();
      if (recap) router.push("/home");
    } catch {
      setError("Could not save on this device. Check browser storage and try again.");
    } finally {
      setSaving(false);
    }
  }
  return <>
    <nav aria-label="Main">
      <motion.span aria-hidden className="selection" initial={false}
        animate={{ left: recap ? "calc(100% - 68px)" : "8px" }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 510, damping: 37 }} />
      <Link href="/home" aria-label="Goals" aria-current={!recap ? "page" : undefined}>
        <svg aria-hidden viewBox="0 0 32 32" fill="currentColor">
          <rect x="11" y="2" width="10" height="6" rx="3"/>
          <path fillRule="evenodd" d="M9 5a7 7 0 0 0-5 7v11q0 7 7 7h10q7 0 7-7V12a7 7 0 0 0-5-7q0 5-5 5h-4q-5 0-5-5Zm1 10a1.3 1.3 0 0 0 0 2.6h12a1.3 1.3 0 0 0 0-2.6Zm0 6a1.3 1.3 0 0 0 0 2.6h7a1.3 1.3 0 0 0 0-2.6Z"/>
        </svg>
      </Link>
      <button aria-label="New goal" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <svg aria-hidden viewBox="0 0 32 32"><path d="M16 4v24M4 16h24" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round"/></svg>
      </button>
      <Link href="/recap" aria-label="Recap" aria-current={recap ? "page" : undefined}>
        <svg aria-hidden viewBox="0 0 32 32" fill="currentColor">
          <path d="M2 8h3v15q6 0 10 5H2zm5-6q8 1 8 9v14q-3-3-8-4zm10 10q0-4 5-4h8v20H17z"/>
        </svg>
      </Link>
    </nav>
    <dialog ref={sheet} onClose={() => setError("")} aria-labelledby="goal-heading" onClick={e => {
      if (e.target === e.currentTarget) sheet.current?.close();
    }}>
      <header className="flex items-center justify-between px-6 py-4">
        <h2 id="goal-heading" className="text-2xl font-semibold tracking-tight">New goal</h2>
        <button aria-label="Close" onClick={() => sheet.current?.close()}
          className="grid place-items-center size-11 rounded-full bg-[var(--secondary)] hover:bg-[var(--hover)]"><svg aria-hidden width="20" height="20" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></button>
      </header>
      <form onSubmit={save} className="grid gap-4 px-6 pb-6">
        <label className="grid gap-1 text-sm font-medium">Title
          <input name="title" required placeholder="What do you want to achieve?" className="min-w-0 rounded-2xl bg-[var(--input)] p-3 text-base font-normal"/>
        </label>
        <label className="grid gap-1 text-sm font-medium">Note (optional)
          <textarea name="note" rows={2} placeholder="Add a note" className="min-w-0 resize-none rounded-2xl bg-[var(--input)] p-3 text-base font-normal"/>
        </label>
        {error && <p role="alert" className="text-sm text-[color:var(--danger)]">{error}</p>}
        <button disabled={saving} className="h-12 rounded-full bg-[var(--primary)] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed">Save goal</button>
      </form>
    </dialog>
  </>;
}


