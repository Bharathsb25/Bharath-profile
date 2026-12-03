/**
 * Everything the site stores in a visitor's browser, shown on /privacy.
 * tests/privacy/storageItems.test.ts fails if the site's code writes a
 * storage key that isn't listed here, or if a "This site" entry is no
 * longer written. Third-party cookies (Consentin, Google) come from the
 * cookie scan and are kept in step with it by hand.
 */
export type StorageItem = {
  name: string;
  setBy: string;
  category: "Necessary" | "Functional" | "Analytics";
  where: "Cookie" | "Local storage" | "Session storage";
  kept: string;
  purpose: string;
};

export const SITE = "This site";

export const storageItems: StorageItem[] = [
  {
    name: "ccp",
    setBy: "Consentin (cookie banner)",
    category: "Necessary",
    where: "Cookie",
    kept: "1 year",
    purpose: "Remembers that you've answered the cookie banner, so it isn't shown again.",
  },
  {
    name: "user_consent",
    setBy: "Consentin (cookie banner)",
    category: "Necessary",
    where: "Cookie",
    kept: "1 year",
    purpose: "Stores which cookie categories you accepted or declined.",
  },
  {
    name: "theme",
    setBy: SITE,
    category: "Functional",
    where: "Local storage",
    kept: "Until you clear it",
    purpose: "Remembers light or dark mode.",
  },
  {
    name: "services-lang",
    setBy: SITE,
    category: "Functional",
    where: "Local storage",
    kept: "Until you clear it",
    purpose: "Remembers the language you picked on the services page.",
  },
  {
    name: "welcome_seen",
    setBy: SITE,
    category: "Functional",
    where: "Session storage",
    kept: "Until you close the tab",
    purpose: "Stops the welcome popup from showing on every page.",
  },
  {
    name: "analytics_opt_out",
    setBy: SITE,
    category: "Necessary",
    where: "Local storage",
    kept: "Until you clear it",
    purpose: "Remembers that you turned analytics off.",
  },
  {
    name: "analytics_consent_seen",
    setBy: SITE,
    category: "Necessary",
    where: "Local storage",
    kept: "Until you clear it",
    purpose: "Remembers that you've seen the analytics notice.",
  },
  {
    name: "analytics_visitor_id",
    setBy: SITE,
    category: "Analytics",
    where: "Local storage",
    kept: "Until you clear it (data linked to it is deleted after ~400 days)",
    purpose: "A random ID used to count returning visitors. It holds no name, email or account.",
  },
  {
    name: "analytics_session",
    setBy: SITE,
    category: "Analytics",
    where: "Session storage",
    kept: "Until you close the tab (renews after 30 minutes idle)",
    purpose: "Groups the pages you view in one visit.",
  },
  {
    name: "_ga, _ga_*",
    setBy: "Google Analytics (via Google Tag Manager)",
    category: "Analytics",
    where: "Cookie",
    kept: "Up to 2 years",
    purpose: "Google Analytics visitor and session IDs. Only set if GA4 loads.",
  },
];
