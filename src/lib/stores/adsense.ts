import { writable } from "svelte/store";

export type AdsenseStatus = "unknown" | "available" | "unavailable";

const ADSENSE_SRC =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8329850616808451";
const ADSENSE_HOST = "pagead2.googlesyndication.com";

export const adsenseStatus = writable<AdsenseStatus>("unknown");

let probeStarted = false;

function isAdsenseLoaded() {
  if (typeof window === "undefined") return false;
  return Array.isArray((window as typeof window & { adsbygoogle?: unknown[] }).adsbygoogle);
}

export function probeAdsenseAvailability(timeoutMs = 4500) {
  if (typeof window === "undefined") return;
  if (probeStarted) return;

  probeStarted = true;

  if (isAdsenseLoaded()) {
    adsenseStatus.set("available");
    return;
  }

  let resolved = false;

  const finish = (status: AdsenseStatus) => {
    if (resolved) return;
    resolved = true;
    adsenseStatus.set(status);
    cleanup();
  };

  const onLoad = () => finish("available");
  const onError = () => finish("unavailable");
  const onPolicyViolation = (event: SecurityPolicyViolationEvent) => {
    if (event.blockedURI.includes(ADSENSE_HOST)) {
      finish("unavailable");
    }
  };

  const cleanupFns: Array<() => void> = [];

  const addCleanup = (fn: () => void) => {
    cleanupFns.push(fn);
  };

  const cleanup = () => {
    for (const fn of cleanupFns) fn();
  };

  window.addEventListener("securitypolicyviolation", onPolicyViolation as EventListener);
  addCleanup(() =>
    window.removeEventListener(
      "securitypolicyviolation",
      onPolicyViolation as EventListener
    )
  );

  const script = document.querySelector<HTMLScriptElement>(`script[src*="${ADSENSE_HOST}"]`) ?? document.createElement("script");

  script.addEventListener("load", onLoad, { once: true });
  script.addEventListener("error", onError, { once: true });
  addCleanup(() => script.removeEventListener("load", onLoad));
  addCleanup(() => script.removeEventListener("error", onError));

  if (!script.src) {
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = ADSENSE_SRC;
    document.head.appendChild(script);
  }

  const timeout = window.setTimeout(() => {
    if (isAdsenseLoaded()) {
      finish("available");
      return;
    }
    finish("unavailable");
  }, timeoutMs);

  addCleanup(() => window.clearTimeout(timeout));
}
