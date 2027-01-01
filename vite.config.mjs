import {fileURLToPath} from "node:url";
const router = fileURLToPath(new URL("./mobile/router.tsx",import.meta.url));
export default {
  resolve: {alias: {"next/link":router,"next/navigation":router}},
  build: {assetsDir:"", target:"chrome105"}
};

