import { TITLES } from "../shared/seo.ts";

export interface Visit { path: string; title: string; referrer: string }
/** What https://gc.zgo.at/count.js adds to the page. */
interface GoatCounter { count?: (visit: Visit) => void; get_data: (visit?: Visit) => Record<string, unknown> }

/** The visit without what somebody searches for, which is in the title of the home page and in addresses of this site. */
export function withoutSearch(visit: Visit, host: string): Visit {
  const own = URL.canParse(visit.referrer) && new URL(visit.referrer).hostname === host;
  return { path: visit.path, title: visit.path === "/" ? TITLES.home : visit.title, referrer: own ? "" : visit.referrer };
}

let counted: string | null = null;

/** Tells GoatCounter that a page was opened. build.ts adds its script when there is a site code; without it nothing is sent. */
export function countVisit(path: string): void {
  const script = document.querySelector<HTMLScriptElement>("script[data-goatcounter]");
  if (!script || path === counted) return;
  // Later pages were reached from this site itself, but the browser keeps the first referrer.
  const visit = withoutSearch({ path, title: document.title, referrer: counted === null ? document.referrer : "" }, location.hostname);
  counted = path;
  const send = () => {
    const counter = (window as { goatcounter?: GoatCounter }).goatcounter;
    if (!counter?.count) return;
    const data = counter.get_data;
    // It would add the whole query of the address, and with it the search.
    counter.get_data = (v) => ({ ...data(v), q: "" });
    counter.count(visit);
    counter.get_data = data;
  };
  if ((window as { goatcounter?: GoatCounter }).goatcounter?.count) send();
  else script.addEventListener("load", send, { once: true });
}
