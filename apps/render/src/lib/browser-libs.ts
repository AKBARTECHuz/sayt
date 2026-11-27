import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./paths";

/**
 * Headless Chrome needs libnss3 / libnspr4 which this image lacks and we cannot
 * apt-install without root. `scripts/setup-browser-deps.sh` unpacks them into
 * .deps/lib; point the dynamic loader at that folder before spawning Chrome.
 */
export function ensureBrowserLibs(): void {
  const dir = path.join(ROOT, ".deps/lib");
  if (!fs.existsSync(dir)) return;
  const current = process.env.LD_LIBRARY_PATH ?? "";
  if (!current.split(":").includes(dir)) {
    process.env.LD_LIBRARY_PATH = current ? `${dir}:${current}` : dir;
  }
}
