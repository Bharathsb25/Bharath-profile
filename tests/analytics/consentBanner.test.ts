import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

// public/redesign/consent.js runs on every page (static and Next.js), before
// Google Tag Manager. It is run here against a minimal fake DOM.
const SCRIPT = readFileSync(
  join(import.meta.dirname, "..", "..", "public", "redesign", "consent.js"),
  "utf8",
);

type FakeEl = {
  tag: string;
  attrs: Record<string, string>;
  children: FakeEl[];
  listeners: Record<string, () => void>;
  removed: boolean;
  style: Record<string, string>;
  textContent: string;
  appendChild(child: FakeEl): FakeEl;
  setAttribute(name: string, value: string): void;
  addEventListener(type: string, fn: () => void): void;
  remove(): void;
};

function el(tag: string): FakeEl {
  return {
    tag,
    attrs: {},
    children: [],
    listeners: {},
    removed: false,
    style: {},
    textContent: "",
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    },
    remove() {
      this.removed = true;
    },
  };
}

function find(root: FakeEl, consent: string): FakeEl | undefined {
  if (root.attrs["data-consent"] === consent) return root;
  for (const child of root.children) {
    const hit = find(child, consent);
    if (hit) return hit;
  }
}

function loadPage({ saved, path = "/" }: { saved?: string; path?: string } = {}) {
  const stored = new Map<string, string>(saved ? [["analytics_consent", saved]] : []);
  const dispatched: string[] = [];
  const intervals: (() => void)[] = [];
  const body = el("body");
  const head = el("head");
  const page: Record<string, unknown> = {
    localStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
      removeItem: (k: string) => stored.delete(k),
    },
    location: { pathname: path },
    document: {
      readyState: "complete",
      body,
      head,
      createElement: el,
      addEventListener: () => {},
    },
    addEventListener: () => {},
    dispatchEvent: (e: { type: string }) => dispatched.push(e.type),
    setInterval: (fn: () => void) => intervals.push(fn),
    clearInterval: () => intervals.splice(0),
    Event: class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
  };
  page.window = page;
  vm.runInNewContext(SCRIPT, page);
  const dataLayer = page.dataLayer as ArrayLike<unknown>[];
  const banner = body.children[0];
  const doc = page.document as { body: FakeEl };
  /** The static homepage replaces its whole <html> once its bundle loads. */
  const swapPage = () => {
    doc.body = el("body");
    intervals.forEach((fn) => fn());
    return doc.body;
  };
  return { stored, dispatched, dataLayer, banner, swapPage };
}

// Objects made inside the vm have a different Object prototype; copy them out
// so deepStrictEqual compares values only.
const asArray = (entry: ArrayLike<unknown>) => JSON.parse(JSON.stringify(Array.from(entry)));

test("sets Google consent to denied before Tag Manager loads", () => {
  const page = loadPage();
  assert.deepEqual(asArray(page.dataLayer[0]), [
    "consent",
    "default",
    {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    },
  ]);
});

test("a returning visitor's yes carries into Google's default, ads stay denied", () => {
  const page = loadPage({ saved: "granted" });
  const settings = asArray(page.dataLayer[0])[2] as Record<string, string>;
  assert.equal(settings.analytics_storage, "granted");
  assert.equal(settings.ad_storage, "denied");
});

test("asks a visitor who hasn't chosen yet", () => {
  const page = loadPage();
  assert.ok(page.banner);
  assert.ok(find(page.banner, "accept"));
  assert.ok(find(page.banner, "decline"));
});

test("doesn't ask again once the visitor has chosen", () => {
  assert.equal(loadPage({ saved: "granted" }).banner, undefined);
  assert.equal(loadPage({ saved: "denied" }).banner, undefined);
});

test("doesn't ask on admin pages", () => {
  assert.equal(loadPage({ path: "/admin/analytics" }).banner, undefined);
});

test("Accept saves the yes, tells Google and starts trackers on the page", () => {
  const page = loadPage();
  find(page.banner, "accept")!.listeners.click();
  assert.equal(page.stored.get("analytics_consent"), "granted");
  assert.deepEqual(asArray(page.dataLayer.at(-1)!), [
    "consent",
    "update",
    { analytics_storage: "granted" },
  ]);
  assert.deepEqual(page.dispatched, ["analytics-consent-change"]);
  assert.equal(page.banner.removed, true);
});

test("Decline saves the no and keeps Google denied", () => {
  const page = loadPage();
  find(page.banner, "decline")!.listeners.click();
  assert.equal(page.stored.get("analytics_consent"), "denied");
  assert.deepEqual(asArray(page.dataLayer.at(-1)!), [
    "consent",
    "update",
    { analytics_storage: "denied" },
  ]);
  assert.equal(page.banner.removed, true);
});

test("keeps the banner on the page when the static homepage swaps its <html>", () => {
  const page = loadPage();
  const newBody = page.swapPage();
  assert.equal(newBody.children[0], page.banner);
});

test("stops re-attaching once the visitor has chosen", () => {
  const page = loadPage();
  find(page.banner, "accept")!.listeners.click();
  const newBody = page.swapPage();
  assert.equal(newBody.children.length, 0);
});
