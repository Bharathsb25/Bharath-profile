/*
 * Analytics consent for every page (the static /redesign pages and the
 * Next.js app). Loaded before Google Tag Manager so Google's consent starts
 * as "denied", then asks the visitor once with a Decline / Accept banner.
 *
 * The choice is saved as localStorage "analytics_consent" ("granted" or
 * "denied"), the same key src/lib/analytics/consent.ts and
 * public/redesign/tracker.js read. Accepting fires "analytics-consent-change"
 * so trackers already on the page start straight away.
 *
 * When the Consentin banner is installed, it replaces this banner: Consentin
 * should save the visitor's analytics choice to the same key and fire the
 * same event.
 */
(function () {
  var KEY = "analytics_consent";
  var ls = null;
  try { ls = window.localStorage; } catch { /* storage blocked */ }
  var saved = ls && ls.getItem(KEY);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: saved === "granted" ? "granted" : "denied",
  });

  if (saved === "granted" || saved === "denied") return;
  if (ls && ls.getItem("analytics_opt_out") === "true") return; // declined on the old banner
  if (/^\/admin(\/|$)/.test(window.location.pathname)) return;

  var keeper = null;
  function close(banner) {
    if (keeper) clearInterval(keeper);
    keeper = null;
    banner.remove();
  }

  function choose(granted, banner) {
    var value = granted ? "granted" : "denied";
    try { if (ls) ls.setItem(KEY, value); } catch { /* storage blocked */ }
    gtag("consent", "update", { analytics_storage: value });
    window.dispatchEvent(new Event("analytics-consent-change"));
    close(banner);
  }

  function button(label, consent, primary, banner) {
    var b = document.createElement("button");
    b.setAttribute("type", "button");
    b.setAttribute("data-consent", consent);
    b.setAttribute("class", primary ? "ac-btn ac-primary" : "ac-btn");
    b.textContent = label;
    b.addEventListener("click", function () { choose(consent === "accept", banner); });
    return b;
  }

  function show() {
    var style = document.createElement("style");
    style.textContent =
      ".ac-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:70;max-width:40rem;margin:0 auto;" +
      "display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px;border-radius:16px;" +
      "background:#12131f;color:#e8e9f3;border:1px solid #2a2c42;box-shadow:0 12px 40px rgba(0,0,0,.35);" +
      "font:13px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}" +
      ".ac-banner p{flex:1 1 18rem;margin:0}.ac-banner a{color:#c4b5fd;font-weight:600}" +
      ".ac-actions{display:flex;gap:8px;flex-shrink:0}" +
      ".ac-btn{cursor:pointer;border-radius:999px;padding:8px 16px;font:600 12px/1 inherit;font-family:inherit;" +
      "border:1px solid #3a3d5c;background:transparent;color:#e8e9f3}" +
      ".ac-btn:hover{border-color:#a78bfa}" +
      ".ac-primary{background:#6d28d9;border-color:#6d28d9;color:#fff}.ac-primary:hover{background:#5b21b6}";

    var banner = document.createElement("div");
    banner.setAttribute("class", "ac-banner");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Analytics consent");
    banner.appendChild(style); // styles travel with the banner if the page is swapped

    var text = document.createElement("p");
    text.textContent =
      "Can I use anonymous, first-party analytics to see which pages get used? No ads, no cross-site tracking. Nothing is recorded unless you accept. ";
    var link = document.createElement("a");
    link.setAttribute("href", "/privacy");
    link.textContent = "Privacy policy";
    text.appendChild(link);

    var actions = document.createElement("div");
    actions.setAttribute("class", "ac-actions");
    actions.appendChild(button("Decline", "decline", false, banner));
    actions.appendChild(button("Accept", "accept", true, banner));

    banner.appendChild(text);
    banner.appendChild(actions);

    // The static homepage replaces its whole <html> once its bundle loads,
    // which would drop the banner, so keep it attached until the visitor
    // chooses (the same approach as welcome.js).
    function attach() {
      var host = document.body || document.documentElement;
      if (host && banner.parentNode !== host) host.appendChild(banner);
    }
    attach();
    keeper = setInterval(attach, 250);

    // A choice made elsewhere on the page (the privacy-page toggle) closes the banner.
    window.addEventListener("analytics-consent-change", function () { close(banner); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();
