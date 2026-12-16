/* Private Merswel navigation. Ordinary links still work without this script. */
(() => {
  "use strict";
  if (window.__merswelSpatial) return;
  window.__merswelSpatial = true;
  const root = document.documentElement;
  const order = {"/watch": -1, "": 0, "/play": 1, "/settings": 2};
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const at = url => {
    const target = new URL(url, location.href);
    const path = target.pathname.replace(/\/$/, "");
    if (path === "/qlok/studio" && ["recordings","channel"].includes(target.searchParams.get("view"))) return 3;
    return order[path];
  };
  const preference = {sound:"merswel-app-glide-sound-v1", motion:"merswel-app-motion-v1"};
  function pref(name) {
    try { return localStorage.getItem(preference[name]) !== "off"; }
    catch { return true; }
  }
  function directionFor(a,b) {
    if (b === 3) return "right";
    if (a === 3) return "left";
    if (b === 2 || a === -2) return "down";
    if (b === -2 || a === 2) return "up";
    return b < a ? "left" : "right";
  }
  function syncPreferences() {
    root.dataset.spatialMotion = pref("motion") ? "on" : "off";
    document.querySelectorAll("[data-merswel-pref]").forEach(input => {
      if (!Object.hasOwn(preference, input.dataset.merswelPref)) return;
      input.checked = pref(input.dataset.merswelPref);
      input.disabled = false;
    });
  }
  syncPreferences();
  addEventListener("DOMContentLoaded", syncPreferences, {once:true});
  
  document.addEventListener("change", e => {
    const field = e.target;
    if (!(field instanceof HTMLInputElement) || !Object.hasOwn(preference, field.dataset.merswelPref)) return;
    const status = document.querySelector("[data-merswel-pref-status]");
    try {
      localStorage.setItem(preference[field.dataset.merswelPref], field.checked ? "on" : "off");
      if (status) status.textContent = "Saved on this browser.";
    } catch {
      if (status) status.textContent = "This browser couldn’t save that preference.";
    }
    syncPreferences();
  });
  function transition(event, activation) {
    if (!event.viewTransition) return;
    const from = activation?.from?.url;
    const to = activation?.entry?.url;
    const a = from && at(from), b = to && at(to);
    if (motion.matches || !pref("motion") || !Number.isInteger(a) || !Number.isInteger(b) || a === b) {
      event.viewTransition.skipTransition();
      return;
    }
    const direction = directionFor(a,b);
    root.dataset.spatialDirection = direction;
    event.viewTransition.finished.finally(() => {
      if (root.dataset.spatialDirection === direction) delete root.dataset.spatialDirection;
    }).catch(() => {});
  }
  addEventListener("pageswap", event => transition(event, event.activation));
  addEventListener("pagereveal", event => transition(event, window.navigation?.activation));

  let pending = false;
  addEventListener("pageshow", () => {
    pending = false;
    syncPreferences();
    root.removeAttribute("data-spatial-prepan");
  });
  const air = new Audio("/spatial-air.mp3");
  air.preload = "none";

  document.addEventListener("click", e => {
    if (!(e.target instanceof Element)) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest("a[data-spatial-link]");
    if (!link || (link.target && link.target !== "_self")) return;
    const next = new URL(link.href, location.href);
    const a = at(location.href), b = at(next.href);
    if (next.origin !== location.origin || !Number.isInteger(a) || !Number.isInteger(b) || a === b) return;
    if (pending) { e.preventDefault(); return; }
    if (motion.matches || !pref("sound") || !pref("motion") || document.visibilityState === "hidden") return;
    e.preventDefault();
    pending = true;
    root.dataset.spatialPrepan = directionFor(a,b);
    let done = false;
    let timer;
    const go = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      air.removeEventListener("ended", go);
      location.assign(next.href);
    };
    timer = setTimeout(go, 325);
    air.addEventListener("ended", go, {once:true});
    try { air.play().catch(go); } catch { go(); }
  });
})();
