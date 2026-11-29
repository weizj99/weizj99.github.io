/* ==========================================================================
   CV in a pop-up box
   ==========================================================================

   Links to /cv/ (the "CV" menu item and "Curriculum Vitae" on the About page)
   open the CV PDF in a box on top of the current page, so visitors stay on
   the site. The close button, Esc, a click outside the box and the browser's
   Back button all close it, and the page stays where it was.

   Phones, tablets and narrow windows often cannot show a PDF inside a page,
   so there the CV opens in a new tab. Without JavaScript, or with a Ctrl/Cmd
   or middle click, the link works as before: /cv/ redirects to the PDF.

   The PDF path comes from data-pdf in _includes/scripts.html. Keep it the
   same as redirect_to in _pages/cv.md.
   ========================================================================== */

(function () {
  "use strict";

  var me = document.currentScript;
  var pdf = (me && me.getAttribute("data-pdf")) || "/files/Zhongji_Wei_CV.pdf";
  var root = document.documentElement;
  var hasDialog = typeof document.createElement("dialog").showModal === "function";
  var dialog = null;
  var frame = null;
  var opener = null;
  var closedByHistory = false;
  var downOutside = false;

  function isCvLink(a) {
    return !!a && a.origin === window.location.origin && /\/cv\/?$/.test(a.pathname);
  }

  // The box needs a wide window, a mouse or trackpad, and a browser that shows PDFs inline.
  function canUseBox() {
    if (!hasDialog || navigator.pdfViewerEnabled === false || !window.matchMedia) return false;
    return window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
  }

  function onBoxEntry() {
    return !!(window.history.state && window.history.state.cvModal);
  }

  function outsideBox(e) {
    var r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  // Close the menu that holds links which do not fit in the top bar.
  function collapseMenu(a) {
    var menu = a && a.closest(".hidden-links");
    var button = document.querySelector("#site-nav > button");
    if (menu && button && !menu.classList.contains("hidden")) button.click();
  }

  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "cv-modal";
    dialog.setAttribute("aria-labelledby", "cv-modal-title");
    dialog.innerHTML =
      '<div class="cv-modal__bar">' +
        '<span class="cv-modal__title" id="cv-modal-title">Curriculum Vitae</span>' +
        '<a class="cv-modal__link" target="_blank" rel="noopener">Open in new tab</a>' +
        '<a class="cv-modal__link" download>Download</a>' +
        '<button type="button" class="cv-modal__close" title="Close (Esc)" autofocus>' +
          '<span aria-hidden="true">&times;</span> Close' +
        '</button>' +
      '</div>' +
      '<iframe class="cv-modal__frame" title="Curriculum Vitae (PDF)"></iframe>';

    var links = dialog.querySelectorAll(".cv-modal__link");
    for (var i = 0; i < links.length; i++) links[i].setAttribute("href", pdf);
    frame = dialog.querySelector(".cv-modal__frame");

    dialog.querySelector(".cv-modal__close").addEventListener("click", function () {
      dialog.close();
    });

    // A click on the dimmed page around the box closes it.
    dialog.addEventListener("mousedown", function (e) {
      downOutside = e.target === dialog && outsideBox(e);
    });
    dialog.addEventListener("click", function (e) {
      if (downOutside && e.target === dialog && outsideBox(e)) dialog.close();
      downOutside = false;
    });

    // Runs however the box was closed (button, Esc, outside click, Back).
    dialog.addEventListener("close", function () {
      root.classList.remove("cv-modal-open");
      root.classList.remove("cv-modal-gutter");
      if (opener) {
        try { opener.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
        opener = null;
      }
      if (!closedByHistory && onBoxEntry()) window.history.back();
      closedByHistory = false;
    });

    document.body.appendChild(dialog);
  }

  function openBox(link, addHistoryEntry) {
    if (!dialog) build();
    if (dialog.open) return;
    opener = link;
    // Fit the page to the box width; hide the thumbnail column (Chrome, Edge).
    if (!frame.getAttribute("src")) frame.setAttribute("src", pdf + "#navpanes=0&view=FitH");
    // Keep the scrollbar's space while the page is locked, so nothing shifts sideways.
    if (window.innerWidth - root.clientWidth > 2) root.classList.add("cv-modal-gutter");
    root.classList.add("cv-modal-open");
    dialog.showModal();
    // One history entry for the open box, so the Back button closes it.
    if (addHistoryEntry && !onBoxEntry()) {
      try { window.history.pushState({ cvModal: true }, ""); } catch (err) { /* ignore */ }
    }
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!isCvLink(a)) return;
    if (canUseBox()) {
      e.preventDefault();
      collapseMenu(a);
      openBox(a, true);
    } else if (window.open(pdf, "_blank")) {
      e.preventDefault();
      collapseMenu(a);
    }
    // If the new tab was blocked, the link opens /cv/ in this tab as before.
  });

  window.addEventListener("popstate", function () {
    if (onBoxEntry()) {
      if ((!dialog || !dialog.open) && canUseBox()) openBox(null, false);
    } else if (dialog && dialog.open) {
      closedByHistory = true;
      dialog.close();
    }
  });

  // Coming back (or reloading) while the box was open: show it again.
  if (onBoxEntry()) {
    if (canUseBox()) {
      openBox(null, false);
    } else {
      try { window.history.replaceState(null, ""); } catch (err) { /* ignore */ }
    }
  }
})();
