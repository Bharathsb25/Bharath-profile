import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE, storageItems } from "../../src/data/storageItems.ts";
import { storageKeysWritten } from "./storageKeys.ts";

const ROOT = join(import.meta.dirname, "..", "..");

/** Every key the site's own code (Next.js app and static pages) writes to browser storage. */
function keysWrittenBySite(): string[] {
  const keys = new Set<string>();
  for (const dir of ["src", "public"]) {
    for (const entry of readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(tsx?|js)$/.test(entry.name)) continue;
      const source = readFileSync(join(entry.parentPath, entry.name), "utf8");
      for (const key of storageKeysWritten(source)) keys.add(key);
    }
  }
  return [...keys].sort();
}

const listedNames = new Set(storageItems.map((item) => item.name));

test("privacy page lists every browser-storage key the site's code writes", () => {
  const missing = keysWrittenBySite().filter((key) => !listedNames.has(key));
  assert.deepEqual(missing, [], `Add these to src/data/storageItems.ts: ${missing.join(", ")}`);
});

test("privacy page lists no site storage key the code no longer writes", () => {
  const written = new Set(keysWrittenBySite());
  const stale = storageItems
    .filter((item) => item.setBy === SITE && !written.has(item.name))
    .map((item) => item.name);
  assert.deepEqual(stale, [], `Remove these from src/data/storageItems.ts: ${stale.join(", ")}`);
});
