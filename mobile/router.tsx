import {useSyncExternalStore, type ComponentProps} from "react";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange",callback);
  return () => window.removeEventListener("hashchange",callback);
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => location.hash.slice(1) || "/home");
}

const router = {push(href:string) {location.hash = href;}};
export function useRouter() {return router;}

type Props = ComponentProps<"a"> & {onNavigate?: (e:{preventDefault():void})=>void};
export default function Link({href,onNavigate,...props}:Props) {
  return <a {...props} href={"#"+href} onClick={event=>onNavigate?.(event)}/>;
}
