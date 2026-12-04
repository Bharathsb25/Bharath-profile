import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  analyticsConsent,
  setAnalyticsConsent,
  trackingAllowed,
} from "../../src/lib/analytics/consent.ts";

class MemoryStorage {
  private items = new Map<string, string>();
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

type FakeWindow = EventTarget & { localStorage: MemoryStorage; dataLayer?: unknown[] };
let win: FakeWindow;

function setDoNotTrack(value: string | undefined) {
  Object.defineProperty(globalThis, "navigator", {
    value: { doNotTrack: value },
    configurable: true,
    writable: true,
  });
}

beforeEach(() => {
  win = Object.assign(new EventTarget(), { localStorage: new MemoryStorage() });
  (globalThis as unknown as { window: FakeWindow }).window = win;
  setDoNotTrack(undefined);
});

test("does not track a visitor who hasn't chosen yet", () => {
  assert.equal(analyticsConsent(), "unset");
  assert.equal(trackingAllowed(), false);
});

test("tracks once the visitor accepts", () => {
  setAnalyticsConsent(true);
  assert.equal(analyticsConsent(), "granted");
  assert.equal(trackingAllowed(), true);
});

test("stops tracking when the visitor later declines", () => {
  setAnalyticsConsent(true);
  setAnalyticsConsent(false);
  assert.equal(analyticsConsent(), "denied");
  assert.equal(trackingAllowed(), false);
});

test("treats an opt-out saved by the old banner as a decline", () => {
  win.localStorage.setItem("analytics_opt_out", "true");
  assert.equal(analyticsConsent(), "denied");
});

test("an old 'OK' on the previous banner is not consent", () => {
  win.localStorage.setItem("analytics_consent_seen", "true");
  assert.equal(analyticsConsent(), "unset");
});

test("never tracks with Do Not Track on, even after accepting", () => {
  setAnalyticsConsent(true);
  setDoNotTrack("1");
  assert.equal(trackingAllowed(), false);
});

test("tells Google Tag Manager when consent changes", () => {
  setAnalyticsConsent(true);
  assert.deepEqual(Array.from(win.dataLayer!.at(-1) as ArrayLike<unknown>), [
    "consent",
    "update",
    { analytics_storage: "granted" },
  ]);
  setAnalyticsConsent(false);
  assert.deepEqual(Array.from(win.dataLayer!.at(-1) as ArrayLike<unknown>), [
    "consent",
    "update",
    { analytics_storage: "denied" },
  ]);
});

test("announces the change so trackers already on the page can start", () => {
  let heard = 0;
  win.addEventListener("analytics-consent-change", () => heard++);
  setAnalyticsConsent(true);
  assert.equal(heard, 1);
});
