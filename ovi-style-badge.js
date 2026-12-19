/* OVI STYLE BADGE: the glass pill, top-right corner.
   Reads MADE BY OVI, slides left to OVI STYLE 🫴, holds, slides back, forever.
   Pull it: it stretches a little and springs back home (not draggable). Tap it: the info page (info-page/about.js).
   Used in: MAKE-IT-WAVE (first), SOUND-IN-SPACE.

   HOW TO USE
   1. <link rel="stylesheet" href="ovi-style-badge.css">
   2. paste the markup from snippet.html before </body>
   3. <script src="ovi-style-badge.js" defer></script>   (and info-page/about.js if the app has an info page) */
(function () {
  "use strict";
  var b = document.getElementById("badge");
  if (!b) return;

  // elastic: the further you pull, the harder it resists; let go and it springs home
  var bx = 0, by = 0, pulling = false;
  b.addEventListener("pointerdown", function (e) { pulling = true; b.setPointerCapture(e.pointerId); bx = e.clientX; by = e.clientY; b.style.transition = "none"; });
  b.addEventListener("pointermove", function (e) {
    if (!pulling) return;
    var dx = e.clientX - bx, dy = e.clientY - by, d = Math.hypot(dx, dy) || 1, k = 60 * Math.tanh(d / 120) / d;
    b.style.transform = "translate(" + (dx * k).toFixed(1) + "px," + (dy * k).toFixed(1) + "px)";
  });
  function release() { if (!pulling) return; pulling = false; b.style.transition = ""; b.style.transform = "translate(0,0)"; }
  b.addEventListener("pointerup", release);
  b.addEventListener("pointercancel", release);

  // the words: MADE BY OVI -> OVI STYLE 🫴 -> back, on a 9-second loop
  function show() {
    var bw = b.querySelector(".bw"), bt = b.querySelector(".bt"), b1 = b.querySelector(".b1"), b2 = b.querySelector(".b2"), b3 = b.querySelector(".b3");
    var w1 = b1.getBoundingClientRect().width, w2 = b2.getBoundingClientRect().width, w3 = b3.getBoundingClientRect().width;
    if (!w1 || !bt.animate) return;
    bw.style.width = Math.ceil(Math.max(w1 + w2, w2 + w3)) + "px";
    [bt, b1, b3].forEach(function (el) { el.getAnimations && el.getAnimations().forEach(function (a) { a.cancel(); }); });
    var T = { duration: 9000, iterations: Infinity }, ease = "cubic-bezier(.6,0,.3,1)";
    bt.animate([{ transform: "translateX(0)", offset: 0 }, { transform: "translateX(0)", offset: .3, easing: ease },
      { transform: "translateX(" + (-w1) + "px)", offset: .45 }, { transform: "translateX(" + (-w1) + "px)", offset: .8, easing: ease },
      { transform: "translateX(0)", offset: .95 }, { transform: "translateX(0)", offset: 1 }], T);
    // MADE BY fades as it leaves, STYLE 🫴 fades in as it arrives, so the two never show at once
    b1.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .3 }, { opacity: 0, offset: .42 }, { opacity: 0, offset: .83 }, { opacity: 1, offset: .95 }, { opacity: 1, offset: 1 }], T);
    b3.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: .33 }, { opacity: 1, offset: .45 }, { opacity: 1, offset: .8 }, { opacity: 0, offset: .92 }, { opacity: 0, offset: 1 }], T);
  }
  show();
  if (document.fonts) document.fonts.ready.then(show);
})();
