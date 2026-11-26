import { emit } from "./analytics";
import { needs, phoneError, validPhone } from "./validation/contact-fields";

type Turnstile = {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  execute(id: string): void;
  reset(id: string): void;
};
const browser = window as Window & { turnstile?: Turnstile };
let loader: Promise<Turnstile> | undefined;

function loadTurnstile() {
  if (browser.turnstile) return Promise.resolve(browser.turnstile);
  if (!loader) {
    loader = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      const timer = window.setTimeout(() => fail(), 12000);
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        loader = undefined;
        reject(new Error("Turnstile indisponible"));
      };
      script.onerror = fail;
      script.onload = () => {
        clearTimeout(timer);
        if (browser.turnstile) resolve(browser.turnstile);
        else fail();
      };
      document.head.append(script);
    });
  }
  return loader;
}

export function setupContact(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>("[data-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const slot = form.querySelector<HTMLElement>("[data-turnstile]");
  if (!status || !button || !slot) return;
  const need = form.elements.namedItem("need") as HTMLSelectElement;
  const parameters = new URL(location.href).searchParams;
  const prefill = parameters.get("besoin");
  const source = parameters.get("source");
  if (prefill && Object.hasOwn(needs, prefill)) need.value = prefill;
  const sitekey = form.dataset.sitekey;
  if (!sitekey) return;
  button.disabled = false;
  let sending = false;
  let previous = "";
  let requestId = "";
  let widget: string | undefined;
  let turnstile: Turnstile | undefined;
  let challenge:
    { resolve: (token: string) => void; reject: () => void } | undefined;
  let observer: IntersectionObserver | undefined;

  const report = (message: string, state: "pending" | "success" | "error") => {
    status.textContent = message;
    status.dataset.state = state;
  };
  const start = () => {
    emit("contact_form_start");
    void prepare().catch(() => {});
  };
  const prepare = async () => {
    observer?.disconnect();
    turnstile = await loadTurnstile();
    if (widget !== undefined) return;
    widget = turnstile.render(slot, {
      sitekey,
      action: "contact",
      theme: "dark",
      size: "flexible",
      execution: "execute",
      appearance: "interaction-only",
      "response-field": false,
      retry: "never",
      callback: (token: string) => challenge?.resolve(token),
      "error-callback": () => {
        challenge?.reject();
        return true;
      },
      "expired-callback": () => challenge?.reject(),
      "timeout-callback": () => challenge?.reject(),
      "unsupported-callback": () => challenge?.reject(),
    });
  };
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting))
          void prepare().catch(() => {});
      },
      { rootMargin: "180px" },
    );
    observer.observe(form);
  }
  form.addEventListener("focusin", start, { once: true });
  form.addEventListener("input", (event) => {
    const field = event.target;
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    ) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  });

  function markFields(fields: unknown[]) {
    let first: HTMLElement | undefined;
    for (const name of fields) {
      if (typeof name !== "string") continue;
      const field = form.elements.namedItem(name);
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement
      ) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", "contact-form-status");
        first ??= field;
      }
    }
    first?.focus();
  }

  status.id = "contact-form-status";
  let invalidReported = false;
  form.addEventListener(
    "invalid",
    () => {
      if (invalidReported) return;
      invalidReported = true;
      emit("contact_form_error");
      queueMicrotask(() => {
        invalidReported = false;
      });
    },
    { capture: true },
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    const submitted = Object.fromEntries(new FormData(form));
    const phone = String(submitted.phone ?? "");
    if (!validPhone(phone)) {
      report(phoneError, "error");
      markFields(["phone"]);
      emit("contact_form_error");
      return;
    }

    sending = true;
    button.disabled = true;
    button.textContent = "Vérification…";
    report("Vérification de sécurité en cours.", "pending");
    let timer: number | undefined;
    try {
      await prepare();
      const token = await new Promise<string>((resolve, reject) => {
        const failure = () => reject(new Error("Vérification indisponible"));
        timer = window.setTimeout(failure, 120000);
        challenge = { resolve, reject: failure };
        if (widget === undefined) failure();
        else turnstile?.execute(widget);
      });
      const snapshot = JSON.stringify(submitted);
      if (previous !== snapshot) {
        requestId = crypto.randomUUID();
        previous = snapshot;
      }
      const reliableSource = source?.match(/^\/solutions\/[a-z0-9-]+\/$/)
        ? source
        : location.pathname.replace(/\/?$/, "/");
      button.textContent = "Envoi en cours…";
      report("Envoi de votre demande en cours.", "pending");
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...submitted,
          token,
          requestId,
          source: reliableSource,
        }),
        signal: AbortSignal.timeout(30000),
      });
      const payload: {
        message?: unknown;
        reference?: unknown;
        fields?: unknown;
      } = await response.json().catch(() => ({
        message:
          response.status === 429
            ? "Trop de demandes. Patientez quelques minutes avant de réessayer."
            : "La demande n’a pas pu être transmise. Réessayez.",
      }));
      if (response.ok && typeof payload.reference === "string") {
        const current = Object.fromEntries(new FormData(form));
        if (JSON.stringify(current) === snapshot) {
          form.reset();
          previous = "";
        }
        report(
          `${payload.message} Référence : ${payload.reference}.`,
          "success",
        );
        emit("contact_form_success");
      } else {
        report(
          typeof payload.message === "string"
            ? payload.message
            : "La demande n’a pas pu être transmise. Réessayez.",
          "error",
        );
        if (Array.isArray(payload.fields)) markFields(payload.fields);
        emit("contact_form_error");
      }
    } catch {
      report(
        "La vérification ou l’envoi a échoué. Vos informations sont conservées. Réessayez.",
        "error",
      );
      emit("contact_form_error");
    } finally {
      clearTimeout(timer);
      challenge = undefined;
      if (widget !== undefined) turnstile?.reset(widget);
      sending = false;
      button.disabled = false;
      button.textContent = "Envoyer ma demande";
    }
  });
}
