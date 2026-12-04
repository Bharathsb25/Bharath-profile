"use client";

import { useSyncExternalStore } from "react";
import {
  analyticsConsent,
  CONSENT_EVENT,
  setAnalyticsConsent,
} from "@/lib/analytics/consent";

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}

export default function PrivacyAnalyticsToggle() {
  // Server render has no localStorage: render nothing until the browser can read the choice.
  const consent = useSyncExternalStore(subscribe, analyticsConsent, () => null);
  if (consent === null) return null;

  const on = consent === "granted";

  return (
    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-line bg-background p-4">
      <div>
        <p className="text-sm font-medium text-foreground">
          Anonymous analytics: {on ? "on" : "off"}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {on
            ? "You accepted. Turn it off anytime. It takes effect immediately, on this device."
            : "Nothing is recorded unless you turn it on. It takes effect immediately, on this device."}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setAnalyticsConsent(!on)}
        className="shrink-0 rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
      >
        {on ? "Turn off" : "Turn on"}
      </button>
    </div>
  );
}
