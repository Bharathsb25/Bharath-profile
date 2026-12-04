import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { AnalyticsClient } from "../../src/lib/analytics/track.ts";
import { setAnalyticsConsent } from "../../src/lib/analytics/consent.ts";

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

let local: MemoryStorage;
let session: MemoryStorage;
let sent: { visitor_id: string; events: { event_name: string }[] }[];

beforeEach(() => {
  local = new MemoryStorage();
  session = new MemoryStorage();
  sent = [];
  const g = globalThis as Record<string, unknown>;
  g.window = Object.assign(new EventTarget(), {
    localStorage: local,
    sessionStorage: session,
    location: { pathname: "/services", search: "" },
    innerWidth: 1280,
  });
  g.document = Object.assign(new EventTarget(), { visibilityState: "visible", referrer: "" });
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent: "Mozilla/5.0 Chrome/120.0", language: "en-IN" },
    configurable: true,
    writable: true,
  });
  g.setInterval = () => 0; // no real timers; tests flush by hand
  g.fetch = async (_url: string, init: { body: string }) => {
    sent.push(JSON.parse(init.body));
    return new Response(null, { status: 204 });
  };
});

test("before consent, starting and tracking stores nothing and sends nothing", () => {
  const client = new AnalyticsClient();
  client.start();
  client.track("page_view");
  client.flush();
  assert.equal(local.items.size, 0);
  assert.equal(session.items.size, 0);
  assert.equal(sent.length, 0);
});

test("starts a session as soon as the visitor accepts on the current page", () => {
  const client = new AnalyticsClient();
  client.start();
  setAnalyticsConsent(true);
  client.flush();
  assert.equal(sent.length, 1);
  assert.deepEqual(
    sent[0].events.map((e) => e.event_name),
    ["session_start"],
  );
  assert.equal(session.items.has("analytics_session"), true);
  assert.equal(local.getItem("analytics_visitor_id"), sent[0].visitor_id);
});

test("a visitor who accepted earlier is tracked from page load", () => {
  local.setItem("analytics_consent", "granted");
  const client = new AnalyticsClient();
  client.start();
  client.flush();
  assert.deepEqual(
    sent[0]?.events.map((e) => e.event_name),
    ["session_start"],
  );
});
