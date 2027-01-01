import Updates from "./updates";
import {createRoot} from "react-dom/client";
import {useLayoutEffect} from "react";
import {usePathname} from "./router";
import "../app/style.css";
import Home from "../app/home/page";
import Recap from "../app/recap/page";
import Album from "../app/recap/album";
import Dock from "../app/dock";

function App() {
  const path = usePathname();
  const match = /^\/recap\/(\d{4})\/(\d+)$/.exec(path);
  useLayoutEffect(() => {window.scrollTo(0,0)}, [path]);
  return <>
    <main className="mx-auto max-w-[440px] px-6 text-center">
      {match ? <Album key={path} year={Number(match[1])} month={Number(match[2])}/> :
        path === "/recap" ? <Recap/> : <Home/>}
    </main>
    <Dock/><Updates/>
  </>;
}
createRoot(document.getElementById("root")!).render(<App/>);

