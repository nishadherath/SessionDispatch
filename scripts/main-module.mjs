// Answers one question for a script that is also imported as a module: was this
// file the one Node was started with? It does not parse arguments or run anything.
// Compare real paths on both sides. Node resolves links in import.meta.url and
// leaves them in process.argv[1], so a plain comparison is false through a symlink
// or a junction (macOS /var, a relocated home folder) and the script exits 0
// having done nothing. The native realpath also expands a Windows 8.3 name.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/** True when `moduleUrl` (the caller's import.meta.url) is the script Node was started with. */
export function isMainModule(moduleUrl) {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(fileURLToPath(moduleUrl));
  } catch {
    return false; // argv[1] names no file (node -e, a REPL): nothing was started from a script.
  }
}
