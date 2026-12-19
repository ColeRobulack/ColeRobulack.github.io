// Cole Robulack — personal site. Small enhancements; every page still reads fine without JS.
(function () {
  var root = document.documentElement;

  // ---- dark mode toggle (initial theme and season are set inline in <head> to avoid a flash) ----
  var toggle = document.querySelector(".theme-toggle");
  function labelToggle() {
    if (!toggle) return;
    toggle.setAttribute(
      "aria-label",
      root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
  }
  labelToggle();
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      labelToggle();
    });
  }

  // ---- copy email ----
  document.querySelectorAll(".copy-email").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var email = btn.dataset.user + "@" + btn.dataset.domain;
      if (!navigator.clipboard) { window.location.href = "mailto:" + email; return; }
      navigator.clipboard.writeText(email).then(function () {
        var toast = btn.querySelector(".toast");
        if (toast) toast.textContent = "copied";
        btn.classList.add("copied");
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.classList.remove("copied"); }, 1600);
      }, function () { window.location.href = "mailto:" + email; });
    });
  });

  // ---- season: label it, and describe the banner for screen readers ----
  var season = root.dataset.season || "summer";
  var seasonName = season.charAt(0).toUpperCase() + season.slice(1);
  document.querySelectorAll("[data-season-label]").forEach(function (el) { el.textContent = seasonName; });
  var bannerSvg = document.querySelector(".banner svg");
  if (bannerSvg) {
    var looks = {
      spring: "green fireweed shoots",
      summer: "fireweed in bloom",
      fall: "fireweed gone to seed with red leaves",
      winter: "snow, a frozen lake and dry fireweed stalks"
    };
    bannerSvg.setAttribute(
      "aria-label",
      "Illustration: Okanagan hills and lake giving way to Yukon mountains under the northern lights, in " +
        season + ", with " + looks[season] + " in the foreground"
    );
  }

  // ---- daylight today, worked out from latitude and the date ----
  // Sun's declination from its ecliptic longitude (accurate to about 0.01°),
  // then the hour angle at which the sun's centre is 0.833° below the horizon.
  function dayLengthHours(latDeg, date) {
    var rad = Math.PI / 180;
    var noon = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    var d = noon / 86400000 - 10957.5;                   // days since J2000.0
    var g = (357.529 + 0.98560028 * d) * rad;              // mean anomaly
    var q = 280.459 + 0.98564736 * d;                      // mean longitude, degrees
    var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
    var e = (23.439 - 0.00000036 * d) * rad;               // obliquity
    var dec = Math.asin(Math.sin(e) * Math.sin(L));
    var lat = latDeg * rad;
    var cosH = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
    if (cosH >= 1) return 0;     // polar night
    if (cosH <= -1) return 24;   // midnight sun
    return (2 * Math.acos(cosH)) / rad / 15;
  }

  var today = new Date();
  document.querySelectorAll(".dl-row").forEach(function (row) {
    var hours = dayLengthHours(Number(row.dataset.lat), today);
    var h = Math.floor(hours);
    var m = Math.round((hours - h) * 60);
    if (m === 60) { h += 1; m = 0; }
    var val = row.querySelector(".dl-val");
    var bar = row.querySelector(".dl-bar > span");
    if (val) val.textContent = h + "h " + (m < 10 ? "0" : "") + m + "m";
    if (bar) requestAnimationFrame(function () { bar.style.width = (hours / 24) * 100 + "%"; });
    row.setAttribute("aria-label", row.dataset.place + ": " + h + " hours " + m + " minutes of daylight today");
  });

  // ---- titles: rise and come into focus the first time they scroll into view ----
  // Only runs when the <head> script added .reveal (motion allowed, observer available).
  if (root.classList.contains("reveal")) {
    window.__revealReady = true;
    var reveal = new IntersectionObserver(function (entries) {
      var i = 0;
      entries.forEach(function (e) {
        if (!(e.isIntersecting || e.intersectionRatio > 0)) return;
        e.target.style.setProperty("--reveal-delay", (i++ * 0.09).toFixed(2) + "s");
        e.target.classList.add("in-view");
        reveal.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.2 });
    document.querySelectorAll("main h1, main h2").forEach(function (el) { reveal.observe(el); });
    document.addEventListener("animationend", function (e) {
      if (e.animationName === "title-sweep") e.target.classList.add("swept");
    });
  }

  // ---- CV: save as PDF ----
  document.querySelectorAll("[data-print]").forEach(function (b) {
    b.addEventListener("click", function () { window.print(); });
  });
})();
