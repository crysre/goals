import "./style.css";
import Dock from "./dock";

export const viewport = { viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <main className="mx-auto max-w-[440px] px-6 text-center">{children}</main>
    <Dock />
  </body></html>;
}

