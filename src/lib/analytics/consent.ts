/**
 * Analytics is opt-in: nothing is tracked or stored until the visitor
 * accepts. The choice lives in localStorage under CONSENT_KEY and is shared
 * with the static pages (public/redesign/tracker.js and consent.js read the
 * same key). When the Consentin banner is installed, it should call
 * setAnalyticsConsent (or write the same key) with the visitor's choice.
 */
export const CONSENT_KEY = "analytics_consent";
export const CONSENT_EVENT = "analytics-consent-change";
/** Written by the old opt-out banner; still honoured as a decline. */
const LEGACY_OPT_OUT_KEY = "analytics_opt_out";

export type AnalyticsConsent = "granted" | "denied" | "unset";

type ConsentWindow = Window & { dataLayer?: unknown[] };

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    // Storage can throw in locked-down/private-browsing contexts.
    return null;
  }
}

export function analyticsConsent(): AnalyticsConsent {
  const storage = safeLocalStorage();
  const saved = storage?.getItem(CONSENT_KEY);
  if (saved === "granted" || saved === "denied") return saved;
  if (storage?.getItem(LEGACY_OPT_OUT_KEY) === "true") return "denied";
  return "unset";
}

export function setAnalyticsConsent(granted: boolean): void {
  if (typeof window === "undefined") return;
  const value = granted ? "granted" : "denied";
  const storage = safeLocalStorage();
  storage?.setItem(CONSENT_KEY, value);
  storage?.removeItem(LEGACY_OPT_OUT_KEY);

  // Google Consent Mode: tags in the GTM container follow this.
  const w = window as ConsentWindow;
  w.dataLayer = w.dataLayer || [];
  // gtag() pushes its `arguments` object, which GTM expects rather than an array.
  const gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  } as (...args: unknown[]) => void;
  gtag("consent", "update", { analytics_storage: value });

  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Whether tracking should run at all right now — checked before every send. */
export function trackingAllowed(): boolean {
  if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") return false;
  return analyticsConsent() === "granted";
}
