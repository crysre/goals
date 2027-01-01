"use client";

import { useEffect, useState, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { months, readYear } from "./data";
import "./folders.css";

const palette = ["#ed9da9","#79b6a0","#f2ac68","#efce69","#c9a4e7","#80c6ed",
  "#f59782","#98c57d","#94a7e8","#e5aa79","#d59cc6","#81c5c6"];
const spring = { type: "spring", duration: .35, bounce: .16 } as const;
type Preview = {count: number; urls: string[]};

export default function Recap() {
  const [year, setYear] = useState<number>();
  const [folders, setFolders] = useState<Preview[]>([]);
  const [failed, setFailed] = useState(false);
  const [opening, setOpening] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const router = useRouter();
  const reduce = useReducedMotion();

  useEffect(() => {
    const current = new Date().getFullYear();
    setYear(current);
    setOpening(null);
    let active = true;
    const urls: string[] = [];
    readYear(current).then(records => {
      if (!active) return;
      setFolders(months.map((_, i) => {
        const items = records.filter(item => item.month === i + 1);
        return {count: items.length, urls: items.slice(0,3).map(item => {
          const url = URL.createObjectURL(item.image);
          urls.push(url);
          return url;
        })};
      }));
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      urls.forEach(url => URL.revokeObjectURL(url));
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    };
  }, []);

  return <>
    <title>Recap</title>
    <h1>{year}</h1>
    {failed && <p role="alert">Could not load your photos. Check browser storage and reload.</p>}
    {year && <div className="months">
      {months.map((name,i) => {
        const href = "/recap/" + year + "/" + (i+1);
        const open = opening === i && !reduce;
        const folder = folders[i];
        return <Link key={name} href={href} className="month"
          style={{"--tint":palette[i]} as CSSProperties}
          onNavigate={event => {
            if (reduce) return;
            event.preventDefault();
            if (timer.current !== null) return;
            setOpening(i);
            timer.current = window.setTimeout(() => {
              timer.current = null;
              router.push(href);
            },350);
          }}>
          <span className="folder-art" aria-hidden>
            <svg className="back" viewBox="0 0 160 120">
              <defs>
                <linearGradient id={"shade"+i} x2="0" y2="1">
                  <stop stopColor="white" stopOpacity=".35"/>
                  <stop offset=".38" stopColor="white" stopOpacity="0"/>
                  <stop offset="1" stopColor="black" stopOpacity=".12"/>
                </linearGradient>
              </defs>
              <path id={"tab"+i} fill="var(--tint)" d="M1 18Q1 1 18 1H55C68 1 68 14 81 14H142Q159 14 159 31V100Q159 118 141 118H19Q1 118 1 100Z"/>
              <use href={"#tab"+i} fill={"url(#shade"+i+")"} stroke="#ffffff85"/>
            </svg>
            {folder?.urls.map((url,j) => {
              const side = [0,-1,1][j];
              return <motion.img key={url} src={url} alt="" className="photo"
                initial={false} transition={spring}
                style={{zIndex:3-j}}
                animate={{x: side*(open?56:42)+"%", y: (open?-41:-9)+Math.abs(side)*9+"%",
                  rotate: side*(open?24:12) || -3}}/>;
            })}
            <motion.span className="flap" initial={false} transition={spring}
              animate={{rotateX:open ? -39 : 3, scaleX:open ? 1.025 : 1}}/>
          </span>
          <span className="month-name">{name}</span>
          <span className="count">{folder && (folder.count + (folder.count === 1 ? " item" : " items"))}</span>
        </Link>;
      })}
    </div>}
  </>;
}

