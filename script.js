/* Hero profile image toggle: keeps both local portraits layered in one fixed box. */
(function () {
  "use strict";

  var button = document.getElementById("profile-toggle");
  var stack = document.getElementById("profile-stack");
  var defaultImage = document.getElementById("profile-image");
  var rimuruImage = document.getElementById("profile-rimuru");
  if (!button || !stack || !defaultImage || !rimuruImage || !Element.prototype.animate) return;

  var isAnimating = false;
  var hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var easing = getComputedStyle(document.documentElement).getPropertyValue("--ease-out").trim() || "cubic-bezier(0.23, 1, 0.32, 1)";

  function activeImage() {
    return stack.querySelector(".hero__profile-image.is-current");
  }

  function alternateImage() {
    return stack.querySelector(".hero__profile-image.is-alternate");
  }

  function updateAccessibleState() {
    var current = activeImage();
    var showingRimuru = current === rimuruImage;
    var alternate = alternateImage();
    button.setAttribute("aria-pressed", String(showingRimuru));
    button.setAttribute("aria-label", showingRimuru ? "Show original profile image" : "Show alternate profile image");
    current.removeAttribute("aria-hidden");
    alternate.setAttribute("aria-hidden", "true");
    current.alt = showingRimuru ? "Alternate profile portrait" : "Portrait of John Ezekiel M. Yorong";
    alternate.alt = "";
  }

  function pointInStack(event) {
    var rect = stack.getBoundingClientRect();
    var x = event && event.detail !== 0 ? event.clientX - rect.left : rect.width / 2;
    var y = event && event.detail !== 0 ? event.clientY - rect.top : rect.height / 2;
    return {
      x: Math.max(0, Math.min(rect.width, x)),
      y: Math.max(0, Math.min(rect.height, y))
    };
  }

  function setHoverPoint(event) {
    var point = pointInStack(event);
    button.style.setProperty("--reveal-x", point.x + "px");
    button.style.setProperty("--reveal-y", point.y + "px");
    button.classList.add("is-hovering");
  }

  function animate(element, keyframes, duration, animations) {
    var motion = element.animate(keyframes, { duration: duration, easing: easing, fill: "forwards" });
    animations.push(motion);
    return motion.finished;
  }

  async function toggleProfileImage(event) {
    if (isAnimating) return;
    isAnimating = true;
    button.setAttribute("aria-busy", "true");
    button.classList.remove("is-hovering");

    var current = activeImage();
    var next = alternateImage();
    var point = pointInStack(event);
    var width = stack.clientWidth;
    var height = stack.clientHeight;
    // The farthest corner determines a circle large enough to cover every edge.
    var radius = Math.ceil(Math.max(
      Math.hypot(point.x, point.y),
      Math.hypot(width - point.x, point.y),
      Math.hypot(point.x, height - point.y),
      Math.hypot(width - point.x, height - point.y)
    )) + 1;
    var reduce = reducedMotion.matches;
    var enlarged = reduce ? 1.012 : 1.045;
    var settled = reduce ? 1.004 : 1.01;
    var initialDuration = reduce ? 120 : 400;
    var revealDuration = reduce ? 180 : 750;
    var settleDuration = reduce ? 100 : 300;
    var animations = [];
    var switched = false;

    button.style.setProperty("--reveal-x", point.x + "px");
    button.style.setProperty("--reveal-y", point.y + "px");
    next.classList.add("is-transition-target");

    try {
      // Slightly enlarge the current portrait first, within the clipped image area.
      await animate(current, [
        { transform: "scale(1)" },
        { transform: "scale(" + enlarged + ")" }
      ], initialDuration, animations);

      // Expand the alternate portrait from the click point as both images settle.
      var origin = "" + point.x + "px " + point.y + "px";
      await Promise.all([
        animate(current, [
          { transform: "scale(" + enlarged + ")" },
          { transform: "scale(" + settled + ")" }
        ], revealDuration, animations),
        animate(next, [
          { transform: "scale(" + enlarged + ")", clipPath: "circle(0px at " + origin + ")" },
          { transform: "scale(" + settled + ")", clipPath: "circle(" + radius + "px at " + origin + ")" }
        ], revealDuration, animations)
      ]);

      current.classList.remove("is-current");
      current.classList.add("is-alternate");
      next.classList.remove("is-alternate", "is-transition-target");
      next.classList.add("is-current");
      updateAccessibleState();
      switched = true;

      // Finish with the new portrait at its exact original scale and position.
      await animate(next, [
        { transform: "scale(" + settled + ")" },
        { transform: "scale(1)" }
      ], settleDuration, animations);
    } catch (error) {
      // If a browser cancels an animation unexpectedly, keep a stable complete image.
      if (!switched) next.classList.remove("is-transition-target");
      updateAccessibleState();
    } finally {
      animations.forEach(function (motion) { motion.cancel(); });
      button.setAttribute("aria-busy", "false");
      isAnimating = false;
    }
  }

  button.addEventListener("click", toggleProfileImage);

  // Keep the existing small cursor-origin preview for fine pointers.
  if (hoverCapable) {
    button.addEventListener("pointerenter", function (event) {
      if (!isAnimating) setHoverPoint(event);
    });
    button.addEventListener("pointermove", function (event) {
      if (!isAnimating) setHoverPoint(event);
    });
    button.addEventListener("pointerleave", function () {
      if (!isAnimating) button.classList.remove("is-hovering");
    });
  }

  updateAccessibleState();
})();
