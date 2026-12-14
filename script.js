/* =========================================================================
   CIEL PORTFOLIO — script.js

   This file handles the Hero profile image toggle and its pointer reveal.
   Other interactive features are grouped in sections.js, navigation.js,
   and motion.js.

   ---------------------------------------------------------------------
   About disclosures use native <details>. Project cards begin as HTML and
   sections.js moves and renders their content in the shared project view.
   Skill categories, achievement chapters, phone copying, Contact backgrounds,
   image viewing, section navigation, and reveals have separate feature files.
   ---------------------------------------------------------------------

   HTML + JS connection (see index.html):
     <button id="profile-toggle" data... aria-pressed="false"> wraps
     <img id="profile-image" src="...Profile.png">. Clicking the button runs
     toggleProfileImage(), which swaps the <img> "src" and flips
     aria-pressed on the <button>. No CSS class changes.
   ========================================================================= */

(function () {
  "use strict";

  /* ------------------------- PAGE ELEMENTS -------------------------
     The two hero elements this script needs. Everything is found once,
     safely; if either is missing the script simply does nothing. */

  // Button that wraps the profile image. Clicking it toggles the image.
  var profileToggleButton = document.getElementById("profile-toggle"); // #profile-toggle in index.html

  // The actual <img> whose "src" is swapped. #profile-image in index.html.
  var profileImage = document.getElementById("profile-image");

  /* ------------------------- PROFILE IMAGE -------------------------
     Switches between the two EXISTING local image files. No images are
     created, renamed, moved, or generated. */

  // Default image shown on load. Existing file; not renamed.
  var PROFILE_DEFAULT_SRC = "Assets/Profile Images/Profile.png";

  // Image shown after clicking once. Existing file; not renamed.
  var PROFILE_RIMURU_SRC = "Assets/Profile Images/Profile-Rimuru.png";

  // Swaps the image source and updates aria-pressed for assistive tech.
  function toggleProfileImage(event) {
    // aria-pressed "true" means we are currently showing the Rimuru image.
    var isShowingRimuru = profileToggleButton.getAttribute("aria-pressed") === "true";

    if (isShowingRimuru) {
      // Currently Rimuru -> return to the default image.
      profileImage.setAttribute("src", PROFILE_DEFAULT_SRC);
      profileToggleButton.setAttribute("aria-pressed", "false");
    } else {
      // Currently default -> show the Rimuru image.
      profileImage.setAttribute("src", PROFILE_RIMURU_SRC);
      profileToggleButton.setAttribute("aria-pressed", "true");
    }

    // ONE existing click handler drives both preserved toggle + click-origin reveal.
    // `toggleProfileReveal` is invoked after the preserved src/aria toggle above.
    toggleProfileReveal(event);
  }

  /* ------------------------- SETUP -------------------------
     Wire one click listener. Loaded with `defer`, so the DOM already exists. */

  // Safety: do nothing if the expected elements are not in the HTML.
  if (!profileToggleButton || !profileImage) {
    return;
  }

  // Clicking #profile-toggle calls toggleProfileImage(). Native <button>,
  // so Enter/Space keyboard activation works automatically.
  profileToggleButton.addEventListener("click", toggleProfileImage);

  /* ----------------- CURSOR-FOLLOWING PROFILE REVEAL -----------------
     Extend, don't replace, the existing click toggle above.
     Pointer coordinates are relative to #profile-stack, not the viewport.
     CSS paints actual existing Profile-Rimuru.png as an aligned overlay and
     masks ONLY that overlay; Profile.png remains complete underneath.
     No extra DOM per pointer move, no dependency, no duplicate listeners.

     FLUID FOLLOW: pointer events update `revealTarget`; `requestAnimationFrame`
     separately updates `revealCurrent`. Frame-rate-independent exponential
     interpolation smooths slightly-behind motion. The loop stops at rest,
     on pointer leave, or on blur. CSS opacity smooths entrance/exit; reduced
     motion disables those transitions without breaking image reveal. */

  // The aligned two-image box; falls back to the button if markup is reused.
  var profileStack = document.getElementById("profile-stack") || profileToggleButton;

  var revealTargetX = 0;
  var revealTargetY = 0;
  var revealCurrentX = 0;
  var revealCurrentY = 0;
  var revealRadiusCurrent = 0;
  var revealRadiusTarget = 0;
  var revealRadiusBase = 88;
  var revealClickActive = false;
  var revealClickOriginX = 0;
  var revealClickOriginY = 0;
  var PROFILE_REVEAL_RADIUS_SMOOTHING = 12;
  var revealFrame = null;
  var revealLastTime = null;
  var revealActive = false;
  var revealInitialized = false;
  var revealReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PROFILE_REVEAL_SMOOTHING = 16;       // higher = less lag; responsive not instant
  var PROFILE_REVEAL_MAX_DELTA = 0.05;     // clamp frame gaps for consistent easing
  var PROFILE_REVEAL_EPSILON = 0.08;       // stop when effectively at rest

  // Write the current reveal center and size to the existing profile button.
  function applyProfileRevealPosition() {
    profileToggleButton.style.setProperty("--reveal-x", revealCurrentX + "px");
    profileToggleButton.style.setProperty("--reveal-y", revealCurrentY + "px");
    profileToggleButton.style.setProperty("--reveal-radius", revealRadiusCurrent + "px");
  }

  // Pointer input only changes the target; rendering happens once per frame.
  function setProfileRevealTarget(event) {
    var rect = profileStack.getBoundingClientRect();
    var width = rect.width || 1;
    var height = rect.height || 1;
    var x = event.clientX - rect.left;
    var y = event.clientY - rect.top;

    // Keep the mask center inside the actual resized image box.
    if (x < 0) x = 0; else if (x > width) x = width;
    if (y < 0) y = 0; else if (y > height) y = height;

    revealTargetX = x;
    revealTargetY = y;

    if (!revealInitialized || revealReducedMotion) {
      revealCurrentX = x;
      revealCurrentY = y;
      revealInitialized = true;
      applyProfileRevealPosition();
    }

    startProfileRevealAnimation();
  }

  // Start one animation frame loop only when movement is needed.
  function startProfileRevealAnimation() {
    if (revealFrame !== null || !revealActive) return;
    revealLastTime = null;
    revealFrame = window.requestAnimationFrame(updateProfileRevealFrame);
  }

  // Ease the reveal mask toward the pointer target and stop when it settles.
  function updateProfileRevealFrame(time) {
    revealFrame = null;
    if (!revealActive) return;

    var previousTime = revealLastTime;
    revealLastTime = time;
    var deltaTime = previousTime === null ? 1 / 60 : Math.min((time - previousTime) / 1000, PROFILE_REVEAL_MAX_DELTA);
    if (deltaTime < 0) deltaTime = 1 / 60;

    var radiusFactor = 1 - Math.exp(-PROFILE_REVEAL_RADIUS_SMOOTHING * deltaTime);

    if (revealReducedMotion) {
      revealCurrentX = revealTargetX;
      revealCurrentY = revealTargetY;
      revealRadiusCurrent = revealRadiusTarget;
    } else {
      // Exponential easing is independent of display refresh rate.
      var factor = 1 - Math.exp(-PROFILE_REVEAL_SMOOTHING * deltaTime);
      revealCurrentX += (revealTargetX - revealCurrentX) * factor;
      revealCurrentY += (revealTargetY - revealCurrentY) * factor;
      revealRadiusCurrent += (revealRadiusTarget - revealRadiusCurrent) * radiusFactor;
    }

    applyProfileRevealPosition();

    var distanceX = revealTargetX - revealCurrentX;
    var distanceY = revealTargetY - revealCurrentY;
    var radiusDistance = revealRadiusTarget - revealRadiusCurrent;
    if (distanceX * distanceX + distanceY * distanceY <= PROFILE_REVEAL_EPSILON * PROFILE_REVEAL_EPSILON && Math.abs(radiusDistance) <= PROFILE_REVEAL_EPSILON) {
      revealCurrentX = revealTargetX;
      revealCurrentY = revealTargetY;
      revealRadiusCurrent = revealRadiusTarget;
      applyProfileRevealPosition();
      return; // no idle animation loop
    }

    revealFrame = window.requestAnimationFrame(updateProfileRevealFrame);
  }

  // Show the Rimuru image around a mouse or pen pointer while hovering.
  function showProfileReveal(event) {
    revealActive = true;
    profileToggleButton.classList.add("is-revealing");
    // `revealRadiusBase` is configuration, never read back from an animated CSS variable.
    if (!revealClickActive) {
      revealRadiusTarget = revealRadiusBase;
      revealRadiusCurrent = 0; // clean predictable state; no inherited growth
    }
    setProfileRevealTarget(event);
  }

  // CLICK ORIGIN: expand a soft circle smoothly from the actual click point.
  // Called by the existing click handler, not a second competing listener.
  // Repeated click at same point collapses; a click at another point restarts.
  function toggleProfileReveal(event) {
    var rect = profileStack.getBoundingClientRect();
    var hasPointerPosition = event && typeof event.clientX === "number" && typeof event.clientY === "number" && (event.detail !== 0 || event.clientX !== 0 || event.clientY !== 0);
    var pointerX = hasPointerPosition ? event.clientX - rect.left : revealCurrentX;
    var pointerY = hasPointerPosition ? event.clientY - rect.top : revealCurrentY;

    if (revealClickActive) {
      var moved = hasPointerPosition && (Math.abs(pointerX - revealClickOriginX) > 1 || Math.abs(pointerY - revealClickOriginY) > 1);
      if (!moved) {
        hideProfileReveal();
        return;
      }
      // Smooth restart at new origin; no cancellation/snap. Existing toggle still ran.
    } else {
      revealClickActive = true;
    }

    revealActive = true;
    profileToggleButton.classList.add("is-revealing", "is-reveal-expanded");

    // One fixed maximum radius. Repeated clicks reset to zero; they never accumulate.
    revealRadiusTarget = revealRadiusBase;
    revealRadiusCurrent = 0; // no instant full reveal; expand outward from click
    revealClickOriginX = pointerX;
    revealClickOriginY = pointerY;

    // Native keyboard click has no pointer coordinate; retain current position.
    if (hasPointerPosition) setProfileRevealTarget(event);
    else startProfileRevealAnimation();
  }

  // Hide and reset the reveal mask when the pointer or focus leaves the control.
  function hideProfileReveal() {
    revealActive = false;
    revealClickActive = false;
    profileToggleButton.classList.remove("is-revealing", "is-reveal-expanded");
    revealRadiusTarget = 0;
    revealRadiusCurrent = 0; // reset; repeated clicks cannot accumulate size
    if (revealFrame !== null) {
      window.cancelAnimationFrame(revealFrame);
      revealFrame = null;
    }
  }

  // Native `.focus-visible` styling is untouched; keyboard click still works.
  var hoverCapable = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  profileToggleButton.addEventListener("pointerenter", function (event) {
    if (!hoverCapable || event.pointerType === "touch") return;
    showProfileReveal(event);
  });

  profileToggleButton.addEventListener("pointermove", function (event) {
    if (!revealActive) return;
    setProfileRevealTarget(event);
  });

  profileToggleButton.addEventListener("pointerleave", function (event) {
    // On touch, leaving after a tap must not immediately undo tap activation.
    if (event.pointerType === "touch" || !hoverCapable) return;
    hideProfileReveal();
  });

  profileToggleButton.addEventListener("pointercancel", hideProfileReveal);

  // Appropriate mobile interaction; does not prevent scrolling or existing click.
  // `click` alone owns toggling so touch does not conflict with reveal state.
  profileToggleButton.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    setProfileRevealTarget(event);
  });

  // Hide reveal on keyboard blur; native button remains accessible.
  profileToggleButton.addEventListener("blur", hideProfileReveal);
})();
