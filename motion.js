/* =========================================================================
   MOTION — motion.js

   Restrained, isolated animation system. Does NOT rewrite existing markup,
   styles, or scripts; adds scoped classes only. No animation library, no
   extra animation loop (IntersectionObserver + CSS transitions only).

   Goals (intentional, not "animate everything"):
     - smooth page entrance,
     - subtle section reveal on scroll.
   Existing hovers/transitions, navigation, buttons, links, profile toggle,
   scrolling, and the Earth/Clock/Raphael Three.js scenes are untouched and
   never blocked. 

   Safety / accessibility:
     - Progressive enhancement: content is VISIBLE by default. Hiding is
       applied only after JS adds `html.js-reveal-ready`; if JS fails or is
       off, nothing is hidden.
     - prefers-reduced-motion: reduce => no hiding, no motion; everything
       stays visible. Reacts to changes at runtime.
     - Only existing `<section>`s in <main> are targeted; nothing added.
     - No layout shift caused by us; no scroll locking; no interference.
   ========================================================================= */

(function () {
  "use strict";

  var html = document.documentElement;

  // Existing sections inside main (do NOT touch header / etc.).
  var SECTION_SELECTOR = "main > section";

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var observer = null;
  var revealedTargets = [];

  /* ------------------------- reduced motion ------------------------- */

  // Read the current accessibility preference before starting an animation.
  function reducedMotion() {
    return !!(motionQuery && motionQuery.matches);
  }

  /* ---------------------------- reveal ------------------------------ */

  var HERO_LEFT_SELECTOR = [
    "#hero .hero__eyebrow",
    "#hero .hero__title",
    "#hero .hero__role",
    "#hero .hero__affiliation",
    "#hero .hero__intro",
    "#hero .hero__expertise",
    "#hero .hero__actions",
    "#hero .hero__social"
  ].join(",");

  /* Left-side Hero entrance only; right profile untouched. Content remains
     visible without JS. Transform+opacity no layout shifts. Phone remains
     interactive immediately in source/focus/keyboard; motion never gates click. */
  function setupHeroLeftEntrance() {
    if (reducedMotion()) return;
    var targets = Array.from(document.querySelectorAll(HERO_LEFT_SELECTOR));
    if (!targets.length) return;
    targets.forEach(function (el, index) {
      el.classList.add("hero__left-enter");
      el.style.transitionDelay = (index * 160) + "ms"; // relaxed cascade; phone remains interactive
    });
    // One shared two-frame reveal; no loop, no delayed interaction.
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        targets.forEach(function (el) { el.classList.add("is-visible"); });
      });
    });
  }

  // Reveal sections as they enter view, then stop observing each one.
  function onIntersect(entries, obs) {
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    }
  }

  // Make every observed section visible when reduced motion is enabled.
  function revealAll() {
    for (var i = 0; i < revealedTargets.length; i++) {
      revealedTargets[i].classList.add("is-visible");
    }
  }

  // Stop the observer when preferences change or the page unloads.
  function teardownReveal() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // Add scroll reveals only when motion is allowed and IntersectionObserver exists.
  function setupReveal() {
    // Nothing to reveal / respect reduced motion: keep everything visible.
    if (reducedMotion()) {
      return;
    }

    var targets = document.querySelectorAll(SECTION_SELECTOR);
    if (!targets.length) {
      return;
    }

    // Enable scoped hiding ONLY now that JS is running.
    html.classList.add("js-reveal-ready");

    revealedTargets = [];

    if (typeof IntersectionObserver === "undefined") {
      // No observer support: show everything, no hiding.
      html.classList.remove("js-reveal-ready");
      return;
    }

    observer = new IntersectionObserver(onIntersect, {
      root: null,
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.04,
    });

    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      // Hero is above the fold: treat as entrance, reveal immediately.
      if (el.id === "hero") {
        el.classList.add("is-visible");
        continue;
      }
      el.classList.add("reveal");
      revealedTargets.push(el);
      observer.observe(el);
    }
  }

  /* ---------------------- react to pref changes ---------------------- */

  // Rebuild or remove section reveals when the OS motion setting changes.
  function onMotionPreferenceChange() {
    if (reducedMotion()) {
      teardownReveal();
      revealAll();
      html.classList.remove("js-reveal-ready");
    } else {
      // Re-run a clean setup for the new preference.
      teardownReveal();
      html.classList.remove("js-reveal-ready");
      var targets = document.querySelectorAll(SECTION_SELECTOR);
      for (var i = 0; i < targets.length; i++) {
        targets[i].classList.remove("reveal");
        targets[i].classList.remove("is-visible");
      }
      revealedTargets = [];
      setupReveal();
    }
  }

  /* ------------------------------ setup ------------------------------ */

  // Wait until the page sections exist before selecting animation targets.
  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    } else {
      fn();
    }
  }

  ready(function () {
    setupReveal();
    setupHeroLeftEntrance();

    if (motionQuery) {
      if (typeof motionQuery.addEventListener === "function") {
        motionQuery.addEventListener("change", onMotionPreferenceChange);
      } else if (typeof motionQuery.addListener === "function") {
        motionQuery.addListener(onMotionPreferenceChange);
      }
    }
  });

  // Cleanup if the page is unloaded.
  window.addEventListener("pagehide", teardownReveal, { once: true });
})();
