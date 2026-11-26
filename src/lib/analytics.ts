type EventName =
  | "contact_form_start"
  | "contact_form_success"
  | "contact_form_error"
  | "request_demo_click"
  | "solution_view"
  | "service_view"
  | "cta_click";
type AnalyticsWindow = Window & { dataLayer?: IArguments[] };
const key = "falcon3x-audience";
let active = false;

function gtag(...parameters: unknown[]): void;
function gtag() {
  const browser = window as AnalyticsWindow;
  // eslint-disable-next-line prefer-rest-params -- Format de commande attendu par gtag.js.
  (browser.dataLayer ??= []).push(arguments);
}

export function emit(name: EventName) {
  if (active) gtag("event", name);
}

export function initAnalytics() {
  const id = document.body.dataset.analytics;
  const panel = document.querySelector<HTMLDetailsElement>(
    "[data-analytics-settings]",
  );
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || !panel) return;
  panel.hidden = false;
  const settings = panel.querySelector<HTMLElement>("[data-consent-status]");
  const enable = () => {
    if (active) return;
    active = true;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    const page = location.origin + location.pathname;
    gtag("js", new Date());
    gtag("config", id, {
      send_page_view: false,
      cookie_domain: location.hostname,
      page_location: page,
      page_referrer: "",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    gtag("event", "page_view", { page_location: page, page_referrer: "" });
    document.head.append(script);
    const view = document.body.dataset.view;
    if (view === "solution_view" || view === "service_view") emit(view);
    if (settings) settings.textContent = "Mesure d’audience activée.";
  };
  const setChoice = (value: "accepted" | "declined") => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* La préférence reste limitée à cette page. */
    }
  };
  try {
    if (localStorage.getItem(key) === "accepted") enable();
  } catch {
    /* Consentement absent. */
  }
  panel.querySelector("[data-consent-yes]")?.addEventListener("click", () => {
    setChoice("accepted");
    enable();
  });
  panel.querySelector("[data-consent-no]")?.addEventListener("click", () => {
    setChoice("declined");
    if (settings) settings.textContent = "Mesure d’audience désactivée.";
    if (active) {
      active = false;
      Object.assign(window, { [`ga-disable-${id}`]: true });
      for (const name of ["_ga", `_ga_${id.slice(2)}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/`;
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}`;
      }
      location.reload();
    }
  });
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLElement>("[data-event]");
    const name = link?.dataset.event;
    if (name === "cta_click" || name === "request_demo_click") emit(name);
  });
}
