// Service-worker registration and install-prompt capture.
// Kept framework-free so it runs before React mounts: Chrome can fire
// `beforeinstallprompt` very early, and a late listener would miss it.

const listeners = new Set();
const state = {
  installEvent: null, // deferred beforeinstallprompt event
  installed: false,
  updateReady: null, // ServiceWorkerRegistration with a waiting worker
  offlineReady: false,
};

const emit = () => listeners.forEach((listener) => listener());

export const subscribePwa = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

let snapshot = { ...state };
export const getPwaState = () => snapshot;
const update = (changes) => {
  Object.assign(state, changes);
  snapshot = { ...state };
  emit();
};

export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true);

export const isIos = () =>
  typeof navigator !== "undefined" &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac with touch.
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

export const promptInstall = async () => {
  const event = state.installEvent;
  if (!event) return "unavailable";
  event.prompt();
  const { outcome } = await event.userChoice;
  // The event can only be used once.
  update({ installEvent: null });
  return outcome;
};

export const applyUpdate = () => {
  const waiting = state.updateReady?.waiting;
  if (!waiting) return;
  waiting.postMessage({ type: "SKIP_WAITING" });
};

export const dismissPwaNotice = () =>
  update({ updateReady: null, offlineReady: false });

export const initPwa = () => {
  if (typeof window === "undefined") return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    update({ installEvent: event });
  });
  window.addEventListener("appinstalled", () =>
    update({ installEvent: null, installed: true }),
  );

  if (!("serviceWorker" in navigator)) return;

  if (!import.meta.env.PROD) {
    // A stale worker from a production preview would serve old modules and
    // break hot reload, so development always runs without one.
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        registrations.forEach((registration) => registration.unregister()),
      )
      .catch(() => {});
    return;
  }

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      const hadController = Boolean(navigator.serviceWorker.controller);

      const watch = (worker) => {
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state !== "installed") return;
          if (hadController || navigator.serviceWorker.controller)
            update({ updateReady: registration });
          else update({ offlineReady: true });
        });
      };

      if (registration.waiting && hadController)
        update({ updateReady: registration });
      watch(registration.installing);
      registration.addEventListener("updatefound", () =>
        watch(registration.installing),
      );

      // Reload once the new worker takes over, so every tab runs one version.
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloading || !hadController) return;
        reloading = true;
        window.location.reload();
      });

      // Long-lived installed apps rarely navigate; check hourly and on return.
      const check = () => registration.update().catch(() => {});
      window.setInterval(check, 60 * 60 * 1000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    } catch (error) {
      console.error("Service worker registration failed", error);
    }
  });
};
