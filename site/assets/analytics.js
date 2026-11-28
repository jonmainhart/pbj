// Match the public Umami script's production domain allowlist.
const productionHosts = new Set(["pbjfootball.com", "www.pbjfootball.com"]);

export function trackEvent(name, properties) {
  try {
    if (!productionHosts.has(window.location.hostname) || window.navigator.webdriver) return;
    const result = window.umami?.track(name, properties);
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch {
    // Analytics must never interrupt the dashboard.
  }
}

export function trackDashboardOpened() {
  try {
    if (!productionHosts.has(window.location.hostname) || window.navigator.webdriver) return;
    const mode = window.matchMedia?.("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ? "standalone" : "browser";
    const send = () => trackEvent("dashboard-opened", { mode });
    if (window.umami?.track) send();
    else document.querySelector('script[src="https://cloud.umami.is/script.js"]')
      ?.addEventListener("load", send, { once: true });
  } catch {
    // Tracker setup is optional.
  }
}
