// TDD-lite checks for the Drop It Like It's Prod entry.
// Run: node test.mjs   (expects main.ts beside it; non-zero exit on any failure)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const mainTs = join(dir, "main.ts");
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`);
  if (!ok) failures++;
};

// 1. main.ts exists and imports only node:* stdlib modules.
check("main.ts exists", existsSync(mainTs));
const src = existsSync(mainTs) ? readFileSync(mainTs, "utf8") : "";
const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
check(
  "stdlib-only imports",
  imports.length > 0 && imports.every((i) => i.startsWith("node:")),
  imports.join(", ") || "(no imports)"
);

// 2. Determinism: two runs to separate dirs write byte-identical entry.txt.
const run = (outDir) =>
  spawnSync(process.execPath, [mainTs], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
const out1 = mkdtempSync(join(tmpdir(), "prod-run1-"));
const out2 = mkdtempSync(join(tmpdir(), "prod-run2-"));
const r1 = run(out1);
const r2 = run(out2);
check("run 1 exits 0", r1.status === 0, (r1.stderr || "").trim().slice(0, 200));
check("run 2 exits 0", r2.status === 0, (r2.stderr || "").trim().slice(0, 200));
const e1 = existsSync(join(out1, "entry.txt"))
  ? readFileSync(join(out1, "entry.txt"))
  : null;
const e2 = existsSync(join(out2, "entry.txt"))
  ? readFileSync(join(out2, "entry.txt"))
  : null;
check("entry.txt written by run 1", e1 !== null);
check("entry.txt written by run 2", e2 !== null);
if (e1 !== null && e2 !== null) {
  check("byte-identical across runs", e1.equals(e2));
}

// 3. Gate: 1-280 chars, single line, not only whitespace, no trailing newline.
if (e1 !== null) {
  const text = e1.toString("utf8");
  check("1-280 chars", text.length >= 1 && text.length <= 280, `${text.length} chars`);
  check("single line", !text.includes("\n") && !text.includes("\r"));
  check("not only whitespace", text.trim().length > 0);
  check("no trailing newline", !text.endsWith("\n"));
  check("mentions the dropped production database", /production database/i.test(text));
}

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log("ALL TESTS GREEN");
