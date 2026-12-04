/* =========================================================================
   CIEL PORTFOLIO — script.js

   This file is intentionally tiny.

   Only ONE thing is handled here: switching the Hero profile image.
   Everything else on the page is plain HTML + CSS and needs no JavaScript.

   ---------------------------------------------------------------------
   NO other features are wired in this file. These are native HTML and
   need no JavaScript at all:
     - Expandable About sections, project "Show Details", and
       "Show Other Projects"  -> native <details> / <summary>
     - Skills pie-chart hover + category selection -> CSS (:hover/:focus + :has)
     - Contact links -> normal <a href> links
   The header "Talk to CIEL" button, floating CIEL launcher, conversation
   panel, suggested questions, message form, minimize/close, request-system,
   clear, project filters, skill filters, mobile nav toggle, and back-to-top
   expose their hooks (data-action, id, aria-*), but THIS file does not wire
   them. Those controls are left for a later, separate JavaScript step and
   are intentionally untouched here.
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
  function toggleProfileImage() {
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
})();
