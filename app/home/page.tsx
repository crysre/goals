import Appearance from "./appearance";
import Backup from "./backup-panel";
import Goals from "./list";
export const metadata = { title: "Goals" };
export default function Home() { return <><header className="relative"><h1>Goals</h1><Backup/><Appearance/></header><Goals /></>; }


