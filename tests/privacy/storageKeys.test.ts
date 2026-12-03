import { test } from "node:test";
import assert from "node:assert/strict";
import { storageKeysWritten } from "./storageKeys.ts";

test("finds a key passed to setItem as a string literal", () => {
  const src = `localStorage.setItem("services-lang", next);`;
  assert.deepEqual(storageKeysWritten(src), ["services-lang"]);
});

test("resolves a key held in a const", () => {
  const src = `const VISITOR_KEY = "analytics_visitor_id";\nstorage.setItem(VISITOR_KEY, id);`;
  assert.deepEqual(storageKeysWritten(src), ["analytics_visitor_id"]);
});

test("resolves single-quoted keys in a comma-separated var list", () => {
  const src = `var a=1,VK='analytics_visitor_id',SK='analytics_session';ls.setItem(VK,v);ss.setItem(SK,"{}")`;
  assert.deepEqual(storageKeysWritten(src), ["analytics_session", "analytics_visitor_id"]);
});

test("lists a key once however often it is written", () => {
  const src = `sessionStorage.setItem('welcome_seen','1');sessionStorage.setItem('welcome_seen','1');`;
  assert.deepEqual(storageKeysWritten(src), ["welcome_seen"]);
});

test("throws on a key it cannot resolve, rather than skipping it", () => {
  const src = `localStorage.setItem(keyFor(user), "x");`;
  assert.throws(() => storageKeysWritten(src), /cannot resolve/i);
});

test("ignores getItem and removeItem", () => {
  const src = `localStorage.getItem("theme"); localStorage.removeItem("old");`;
  assert.deepEqual(storageKeysWritten(src), []);
});
