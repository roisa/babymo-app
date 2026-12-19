/* Baby Mo — sharp Mo on high-resolution screens.
   The render-1 poses ship at 480px (baby-mo-poses/*.webp); on a 2x/3x phone a big Mo (shown ~230px
   wide or more) looks soft. When such a picture is shown larger than its file can carry, it swaps to the
   800px version in baby-mo-poses/hd/ (made from the original 800×800 PNGs). Small Mo stays at 480,
   so nothing extra is downloaded for thumbnails. Works for pictures added later (frames that swap src). */
(function () {
  "use strict";
  var dpr = window.devicePixelRatio || 1;
  if (dpr < 1.5 || !document.addEventListener) return;
  var HD = {};
  "alright,fh-air,fh-back,fh-crouch,fh-follow,fh-hit,fh-hooray,fh-land,fh-leap,fh-oops,fh-ready,fh-run1,fh-run2,fh-run3,fh-run4,fh-run5,fh-run6,fh-tuck,fh-win,gw-calm,gw-eid,gw-flowers,gw-hope,gw-lantern,gw-proud,gw-quran,gw-stretch,gw-study,gw-trust,gw-tummy,gw-welcome,idea,ok,pose-01,pose-02,pose-03,pose-04,pose-05,pose-06,pose-07,pose-08,pose-09,pose-10,pose-11,pose-12,pose-13,pose-14,pose-15,pose-16,pose-17,pose-18,pose-19,pose-20,pose-21,pose-22,pose-23,pose-24,pose-25,pose-26,pose-27,pose-28,pose-29,pose-30,pose-31,pose-32,pose-33,pose-34,pose-35,pose-36,pose-37,pose-38,pose-39,pose-40,pose-41,pose-42,run,thank-you,wow,yes,yeyy".split(",").forEach(function (n) { HD[n] = 1; });
  var RE = /(^|\/)baby-mo-poses\/baby-mo-([a-z0-9-]+)\.webp(\?[^#]*)?$/i;
  function up(img) {
    if (!img || img.tagName !== "IMG" || img.dataset.bmHd === "no") return;
    var src = img.getAttribute("src") || "", m = RE.exec(src);
    if (!m || !HD[m[2]]) return;
    var w = img.getBoundingClientRect().width;
    if (!w) return;
    if (w * dpr <= 480 * 1.15) return;            // the 480 file is sharp enough here
    img.setAttribute("src", src.replace("baby-mo-poses/baby-mo-", "baby-mo-poses/hd/baby-mo-"));
    img.removeAttribute("srcset");
  }
  function all() { var a = document.images; for (var i = 0; i < a.length; i++) if (a[i].complete) up(a[i]); }
  document.addEventListener("load", function (e) { up(e.target); }, true);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all); else all();
  window.addEventListener("load", all);
  var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(all, 300); });
})();
