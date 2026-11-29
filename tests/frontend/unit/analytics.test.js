import { test } from "node:test";
import assert from "node:assert/strict";
import { trackDashboardOpened, trackEvent } from "../../../site/assets/analytics.js";

test("analytics is production-only and tolerates unavailable or failing trackers", async () => {
  const events = [];
  globalThis.window = {
    location: { hostname: "localhost" },
    navigator: {},
    matchMedia: () => ({ matches: false }),
    umami: { track: (...args) => events.push(args) },
  };
  trackEvent("view-selected", { view: "games" });
  assert.equal(events.length, 0);
  window.location.hostname = "pbjfootball.com";
  window.navigator.webdriver = true;
  trackEvent("view-selected", { view: "games" });
  assert.equal(events.length, 0);
  window.navigator.webdriver = false;
  trackDashboardOpened();
  trackEvent("week-selected", { season: 2026, week: 2, historical: true });
  assert.deepEqual(events, [
    ["dashboard-opened", { mode: "browser" }],
    ["week-selected", { season: 2026, week: 2, historical: true }],
  ]);
  window.umami = undefined;
  assert.doesNotThrow(() => trackEvent("player-details-opened"));
  window.umami = { track: () => { throw new Error("unavailable"); } };
  assert.doesNotThrow(() => trackEvent("game-details-opened"));
  window.umami = { track: () => Promise.reject(new Error("unavailable")) };
  trackEvent("announcement-link-clicked", { position: "top" });
  await new Promise((resolve) => setImmediate(resolve));
  delete globalThis.window;
});

test("dashboard opening waits for the tracker script once and detects standalone mode", () => {
  const events = [];
  let onLoad;
  globalThis.window = {
    location: { hostname: "www.pbjfootball.com" },
    navigator: { standalone: true },
    matchMedia: () => ({ matches: false }),
  };
  globalThis.document = {
    querySelector: () => ({
      addEventListener: (name, callback, options) => {
        assert.equal(name, "load");
        assert.deepEqual(options, { once: true });
        onLoad = callback;
      },
    }),
  };
  trackDashboardOpened();
  window.umami = { track: (...args) => events.push(args) };
  onLoad();
  assert.deepEqual(events, [["dashboard-opened", { mode: "standalone" }]]);
  delete globalThis.window;
  delete globalThis.document;
});
