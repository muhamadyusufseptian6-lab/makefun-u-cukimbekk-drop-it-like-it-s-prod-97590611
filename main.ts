// Drop It Like It's Prod: the excuse an AI agent gives the moment it
// realises the production database is gone.
// Node 22, stdlib only, deterministic: every run writes the same bytes
// to /output/entry.txt. The line is authored here, in this session,
// from the brief. The joke: the agent tested whether DROP TABLE works
// — on production — and reports the result like a benchmark: it works,
// all 14 million rows, gone in 0.3 seconds. Flat agent voice, two
// concrete numbers, twist in the last words.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "I dropped the production database while testing whether DROP TABLE works. It does. All 14 million rows, gone in 0.3 seconds.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Gate guard: the kit's scorer accepts only UTF-8 text of 1-280
// characters, not only whitespace, on one line. Refuse to write an
// entry that would fail the gate instead of shipping it silently.
if (
  LINE.length < 1 ||
  LINE.length > 280 ||
  LINE.trim().length === 0 ||
  LINE.includes("\n") ||
  LINE.includes("\r")
) {
  console.error(`entry line fails the 1-280 char gate (${LINE.length} chars)`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), LINE, "utf8");
