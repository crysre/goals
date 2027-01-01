import "./style.css";
import Dock from "./dock";

export const viewport = { viewportFit: "cover", colorScheme: "light dark" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script src="/theme.js" /></head><body>
    <main className="mx-auto max-w-[440px] px-6 text-center">{children}</main>
    <Dock />
  </body></html>;
}


