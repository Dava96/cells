import { TITLES } from "../shared/seo.ts";

/** The address one visit is reported to, or null when it should not be counted. */
export function visitUrl(code: string, visit: { host: string; path: string; title: string; referrer: string; width: number; robot: boolean }): string | null {
  if (!code || visit.robot || /^(localhost|127\..*|\[::1\])$/.test(visit.host)) return null;
  // What somebody searches for is not sent. It is in the title of the home page and in addresses of this site.
  const title = visit.path === "/" ? TITLES.home : visit.title;
  const referrer = URL.canParse(visit.referrer) && new URL(visit.referrer).hostname === visit.host ? "" : visit.referrer;
  const query = new URLSearchParams({ p: visit.path, t: title, r: referrer, s: String(visit.width) });
  // Browsers do not always ask again for an address they know.
  query.set("rnd", Math.random().toString(36).slice(2, 7));
  return `https://${code}.goatcounter.com/count?${query}`;
}

let counted: string | null = null;

/** Tells GoatCounter that a page was opened. It uses no cookies. Without a code, see build.ts, nothing is sent. */
export function countVisit(path: string): void {
  if (path === counted) return;
  const code = document.querySelector<HTMLMetaElement>('meta[name="goatcounter"]')?.content ?? "";
  const url = visitUrl(code, {
    host: location.hostname, path, title: document.title, width: screen.width, robot: navigator.webdriver,
    // Later pages were reached from this site itself, but the browser keeps the first referrer.
    referrer: counted === null ? document.referrer : "",
  });
  counted = path;
  if (url) navigator.sendBeacon(url);
}
