import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

// The static homepage and /lifecycle (public/redesign) use this plain script
// instead of the Next.js tracker, so it is run here in a fake browser.
const TRACKER = readFileSync(
  join(import.meta.dirname, "..", "..", "public", "redesign", "tracker.js"),
  "utf8",
);

class MemoryStorage {
  items = new Map<string, string>();
  getItem(key: string) {
    return this.items.has(key) ? this.items.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.items.set(key, String(value));
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
}

function loadTracker(savedConsent?: string) {
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  if (savedConsent) local.setItem("analytics_consent", savedConsent);
  const sent: { events: { event_name: string }[] }[] = [];
  const intervals: (() => void)[] = [];
  const listeners: Record<string, ((e: unknown) => void)[]> = {};
  const on = (type: string, fn: (e: unknown) => void) => (listeners[type] ??= []).push(fn);
  const browser: Record<string, unknown> = {
    localStorage: local,
    sessionStorage: session,
    navigator: { userAgent: "Mozilla/5.0 Chrome/120.0", language: "en-IN" },
    location: { pathname: "/", search: "", host: "bharath-profile.vercel.app" },
    document: {
      referrer: "",
      visibilityState: "visible",
      documentElement: { scrollHeight: 2000, clientHeight: 800 },
      addEventListener: on,
    },
    screen: { width: 1920, height: 1080 },
    innerWidth: 1280,
    scrollY: 0,
    crypto: { randomUUID: () => "11111111-2222-4333-8444-555555555555" },
    URLSearchParams,
    addEventListener: on,
    dispatch: (type: string) => (listeners[type] ?? []).forEach((fn) => fn({ type })),
    setInterval: (fn: () => void) => intervals.push(fn),
    fetch: async (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
    },
  };
  browser.window = browser;
  vm.runInNewContext(TRACKER, browser);
  const flush = () => intervals.forEach((fn) => fn());
  return { local, session, sent, flush, browser };
}

test("static pages store and send nothing before the visitor chooses", () => {
  const page = loadTracker();
  page.flush();
  assert.equal(page.local.items.size, 0);
  assert.equal(page.session.items.size, 0);
  assert.equal(page.sent.length, 0);
});

test("static pages start tracking when the visitor accepts on the page", () => {
  const page = loadTracker();
  page.local.setItem("analytics_consent", "granted");
  (page.browser.dispatch as (t: string) => void)("analytics-consent-change");
  page.flush();
  const names = page.sent.flatMap((body) => body.events.map((e) => e.event_name));
  assert.deepEqual(names.slice(0, 2), ["session_start", "page_view"]);
  assert.equal(page.session.items.has("analytics_session"), true);
});

test("static pages track a visitor who accepted earlier from page load", () => {
  const page = loadTracker("granted");
  page.flush();
  const names = page.sent.flatMap((body) => body.events.map((e) => e.event_name));
  assert.deepEqual(names.slice(0, 2), ["session_start", "page_view"]);
});

test("static pages never track a visitor who declined", () => {
  const page = loadTracker("denied");
  (page.browser.dispatch as (t: string) => void)("analytics-consent-change");
  page.flush();
  assert.equal(page.sent.length, 0);
  assert.equal(page.session.items.size, 0);
});
