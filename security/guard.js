/* Made in GCC · صنع في الخليج — content protection (owner 2026-12-04: «تقفل ان اي حد يعمل كوبي لاي حاجه في الموقع او يشوف السورس كود»).
   Loaded on every page by security/harden.mjs (scripts/build-site.sh). Deterrence only: a browser always receives the page, so the
   text stays in the HTML for search engines, AI crawlers and screen readers (nothing is hidden, nothing is obfuscated).
   Blocks, outside form fields: the context menu (right click, long press), selection, copy / cut, dragging text and images, printing
   (guard.css) and the shortcuts Ctrl/Cmd + C X A S U P, F12, Ctrl+Shift+I J C (Cmd+Option+I J C U on a Mac).
   Never blocks: typing, pasting, copying inside inputs / textareas / contenteditable / [data-allow-copy], buttons, links, Tab and the
   keyboard, the 3D canvas (pointer events are untouched), the microphone and camera, Zayed's live call, taps.
   No devtools detection, no debugger traps, no redirects. ES5 on purpose. */
(function () {
  "use strict";
  var w = window, d = document;
  if (w.__migGuard) return;
  w.__migGuard = 1;

  function editable(n) {
    for (; n && n.nodeType !== 9; n = n.parentNode) {
      if (n.nodeType !== 1) continue;
      var t = n.tagName;
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return true;
      if (n.isContentEditable) return true;
      if (n.hasAttribute && n.hasAttribute("data-allow-copy")) return true;
    }
    return false;
  }
  function inCanvas(n) {
    for (; n && n.nodeType === 1; n = n.parentNode) if (n.tagName === "CANVAS" || n.tagName === "VIDEO") return true;
    return false;
  }
  function active() { return d.activeElement; }

  var toastEl = null, toastTimer = 0, lastToast = 0;
  function toast() {
    var now = new Date().getTime();
    if (now - lastToast < 1500) return;
    lastToast = now;
    var en = String(d.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
    var msg = en ? "Protected content — © Made in GCC"
                 : "المحتوى محمي — حقوق النشر محفوظة لمنصة صنع في الخليج";
    if (!d.body) return;
    if (!toastEl) {
      toastEl = d.createElement("div");
      toastEl.className = "mig-guard-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      d.body.appendChild(toastEl);
    }
    toastEl.setAttribute("dir", en ? "ltr" : "rtl");
    toastEl.setAttribute("lang", en ? "en" : "ar");
    toastEl.textContent = msg;
    toastEl.className = "mig-guard-toast on";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "mig-guard-toast"; }, 2600);
  }
  function stop(e) { if (e.cancelable !== false) e.preventDefault(); }

  // right click and long press (the 3D canvas keeps its own handling: three.js uses the right button to pan)
  d.addEventListener("contextmenu", function (e) {
    if (editable(e.target)) return;
    stop(e);
    if (!inCanvas(e.target)) toast();
  }, true);

  // selection, outside form fields
  d.addEventListener("selectstart", function (e) {
    if (editable(e.target)) return;
    stop(e);
  }, true);

  // copy / cut: allowed only from a form field
  function clip(e) {
    if (editable(e.target) || editable(active())) return;
    stop(e);
    try { if (e.clipboardData) e.clipboardData.setData("text/plain", ""); } catch (x) {}
    toast();
  }
  d.addEventListener("copy", clip, true);
  d.addEventListener("cut", clip, true);

  // dragging text and images out of the page (never pointer drags: the canvas does not use HTML drag and drop)
  d.addEventListener("dragstart", function (e) {
    if (editable(e.target)) return;
    stop(e);
  }, true);

  // shortcuts; e.code keeps working with an Arabic keyboard layout (e.key is then an Arabic letter)
  function letter(e) {
    var c = e.code || "";
    if (c.indexOf("Key") === 0 && c.length === 4) return c.charAt(3).toLowerCase();
    return String(e.key || "").toLowerCase();
  }
  w.addEventListener("keydown", function (e) {
    var k = letter(e), mod = e.ctrlKey || e.metaKey;
    if (e.key === "F12" || e.keyCode === 123) { stop(e); return; }
    if (!mod) return;
    // developer tools: Ctrl+Shift+I/J/C, Cmd+Option+I/J/C, view source Cmd+Option+U
    if ((e.shiftKey || e.altKey) && (k === "i" || k === "j" || k === "c" || (e.altKey && k === "u"))) { stop(e); return; }
    if (e.altKey || e.shiftKey) return;
    if (k === "u" || k === "s" || k === "p") { stop(e); if (k !== "p") toast(); return; }
    if (k === "c" || k === "x" || k === "a") {
      if (editable(e.target) || editable(active())) return;
      stop(e);
      if (k !== "a") toast();
    }
  }, true);

  // printing: guard.css hides the page in print; this blocks the menu's print where the browser asks the page first
  w.addEventListener("beforeprint", function () { toast(); });

  w.MIGGuard = { version: 1 };
})();
