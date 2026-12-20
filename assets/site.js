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
        season + ", with " + looks[season] + " in the foreground."
    );
  }

  // ---- banner bear cub ----
  // A little bear plays in the banner. In winter it builds an igloo and naps in it, skis and
  // swings; the rest of the year it sniffs the fireweed and swings. It plays two rounds, then
  // sits on the swing; the corner button (or a click on the bear) plays another round, and the
  // button pauses it. It pauses off screen and in background tabs, and sits still on the swing
  // when the visitor reduces motion (also if they switch that on mid-visit). ?bear=<seconds>
  // freezes it at that moment, for checking poses.
  (function () {
    var svg = document.querySelector(".banner svg");
    var banner = document.querySelector(".banner");
    var bear = document.getElementById("bear");
    var wrap = document.getElementById("bear-wrap");
    if (!svg || !bear || !wrap) return;
    var NS = "http://www.w3.org/2000/svg";
    var part = function (sel) { return bear.querySelector(sel); };
    var legL = part(".bl1"), legR = part(".bl2"), armL = part(".al"), armR = part(".ar");
    var torso = part(".bear-torso"), head = part(".bear-head"), face = part(".bear-face"), skis = part(".bear-skis");
    var swingArm = svg.querySelector("#swing-arm");
    var rows = Array.prototype.slice.call(svg.querySelectorAll(".igloo-row"));
    var fx = svg.querySelector("#bear-fx");
    var winter = (root.dataset.season || "summer") === "winter";
    var baseLabel = svg.getAttribute("aria-label").replace(/, and a bear cub sitting on a swing\.?$/, "").replace(/\.$/, "");

    var GROUND = 225, PX = 578, PY = 174, SIT = 38.2, SEAT = PY + SIT, IGLOO = 255, IG = 1.5, BS = 1.1, BUILD = 203;
    var SWING_AMP = 13;
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    var lerp = function (a, b, u) { return a + (b - a) * u; };
    var smooth = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    var seg = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
    var r2 = function (n) { return Math.round(n * 100) / 100; };
    function setA(el, name, val) {             // only touch the DOM when a value changes
      var c = el._c || (el._c = {});
      if (c[name] !== val) { c[name] = val; el.setAttribute(name, val); }
    }
    function setS(el, name, val) {
      var c = el._s || (el._s = {});
      if (c[name] !== val) { c[name] = val; el.style[name] = val; }
    }

    // -- drawing one pose --
    function pose(s) {
      var bob = 0, l1 = 0, l2 = 0, aL = s.armL, aR = s.armR;
      if (s.walk != null) {
        var sn = Math.sin(s.walk);
        bob = -Math.abs(sn) * 1.2; l1 = -Math.max(0, sn) * 2.2; l2 = -Math.max(0, -sn) * 2.2;
        aL += sn * 16; aR -= sn * 16;
      }
      setA(bear, "transform", "translate(" + r2(s.x) + " " + r2(s.y) + ") rotate(" + r2(s.rot) +
        ") scale(" + r2(BS * (s.scale == null ? 1 : s.scale)) + ")");
      var op = s.op == null ? 1 : s.op;
      setS(bear, "opacity", String(r2(op)));
      setS(bear, "pointerEvents", op < 0.5 ? "none" : "");
      setA(wrap, "clip-path", s.door ? "url(#door-clip)" : "none");
      setA(legL, "transform", s.sit ? "translate(-1.6 -2.4)" : "translate(0 " + r2(l1) + ")");
      setA(legR, "transform", s.sit ? "translate(1.6 -2.4)" : "translate(0 " + r2(l2) + ")");
      setA(torso, "transform", "translate(0 " + r2(s.crouch * 2.5 + bob) + ")");
      setA(armL, "transform", "translate(-7 -15) rotate(" + r2(aL) + ")");
      setA(armR, "transform", "translate(7 -15) rotate(" + r2(-aR) + ")");
      setA(head, "transform", "translate(0 -23) rotate(" + r2(s.tilt) + ")");
      setA(face, "transform", "translate(" + r2(s.face * 1.8) + " 0)");
      setS(skis, "opacity", String(r2(s.skis)));
    }
    function setSwing(deg) { setA(swingArm, "transform", "rotate(" + r2(deg) + " " + PX + " " + PY + ")"); }
    function onSeat(deg) {
      var a = deg * Math.PI / 180;
      return { x: PX - SIT * Math.sin(a), y: PY + SIT * Math.cos(a), rot: deg, sit: true, face: 0, armL: 165, armR: 165 };
    }
    function walking(t, a, b, x0, x1) {
      var x = lerp(x0, x1, seg(t, a, b));
      return { x: x, y: GROUND, face: x1 > x0 ? 1 : -1, walk: x * 0.42 };
    }
    function hop(t, a, b, x0, y0, x1, y1, h) {
      var u = seg(t, a, b), e = smooth(u);
      return { x: lerp(x0, x1, e), y: lerp(y0, y1, e) - h * Math.sin(Math.PI * u) };
    }
    function swingDeg(t, a, b) {
      var k = t - a, amp = SWING_AMP * clamp(k / 1.2, 0, 1) * clamp((b - t) / 1.2, 0, 1);
      return amp * Math.sin(2 * Math.PI * k / 2.4);
    }

    // -- the two rounds (seconds); both start with the bear just seated on the swing --
    var ROWS_AT = [5.55, 6.65, 7.75, 8.85];
    function winterAt(t) {
      var s, deg = null, h, u;
      if (t < 5) s = walking(t, 0, 5, -30, BUILD);
      else if (t < 9.4) {                         // build the igloo, one row of blocks at a time
        var fr = ((t - 5) / 1.1) % 1;
        s = { x: BUILD, y: GROUND, face: 1, armL: 12, armR: 15 + 110 * Math.sin(Math.PI * fr) };
      } else if (t < 10.4) s = { x: BUILD, y: GROUND, face: 0, armL: 10, armR: 150 + 22 * Math.sin(t * 14) };   // wave
      else if (t < 11.2) s = walking(t, 10.4, 11.2, BUILD, IGLOO);
      else if (t < 11.7) { u = smooth(seg(t, 11.2, 11.7)); s = { x: IGLOO, y: GROUND, face: 0, scale: 1 - 0.6 * u, crouch: 0.4 * u }; }  // walk into the doorway
      else if (t < 12) { u = seg(t, 11.7, 12); s = { x: IGLOO, y: GROUND - u, face: 0, scale: 0.4 - 0.08 * u, op: 1 - u, door: true }; }
      else if (t < 15.2) s = { x: IGLOO, y: GROUND, op: 0, scale: 0.32 };     // napping inside
      else if (t < 15.5) { u = seg(t, 15.2, 15.5); s = { x: IGLOO, y: GROUND - 1 + u, face: 0, scale: 0.32 + 0.08 * u, op: u, door: true }; }
      else if (t < 16) { u = smooth(seg(t, 15.5, 16)); s = { x: IGLOO, y: GROUND, face: 0, scale: 0.4 + 0.6 * u, crouch: 0.4 * (1 - u) }; }
      else if (t < 16.6) s = { x: IGLOO + 6 * smooth(seg(t, 16, 16.6)), y: GROUND, face: 1, skis: t > 16.2 ? 1 : 0, crouch: 0.3 };
      else if (t < 22) {                          // ski, with a jump in the middle
        var w = seg(t, 16.6, 22), jump = t > 18.6 && t < 19.6 ? 15 * Math.sin(Math.PI * (t - 18.6)) : 0;
        s = { x: lerp(IGLOO + 6, 520, smooth(w)), y: GROUND - jump, face: 1, skis: 1, crouch: jump ? 0.2 : 0.6,
              armL: 35 + 25 * Math.sin(t * 7), armR: 35 + 25 * Math.sin(t * 7 + Math.PI),
              rot: jump ? -6 * Math.cos(Math.PI * (t - 18.6)) : 3 };
      } else if (t < 22.6) s = { x: 520, y: GROUND, face: 1, skis: t < 22.2 ? 1 : 0, crouch: 0.6 * (1 - seg(t, 22, 22.6)) };
      else if (t < 24) s = walking(t, 22.6, 24, 520, PX);
      else if (t < 24.6) { h = hop(t, 24, 24.6, PX, GROUND, PX, SEAT, 4); s = { x: h.x, y: h.y, face: 0, sit: t > 24.35, armL: 165, armR: 165 }; }
      else if (t < 31) { deg = swingDeg(t, 24.6, 31); s = onSeat(deg); }
      else if (t < 31.6) { h = hop(t, 31, 31.6, PX, SEAT, 592, GROUND, 3); s = { x: h.x, y: h.y, face: 1, sit: t < 31.2 }; }
      else if (t < 36) s = walking(t, 31.6, 36, 592, 800);
      else s = { x: 820, y: GROUND, op: 0 };
      return { s: s, deg: deg };
    }
    function otherAt(t) {
      var s, deg = null, h;
      if (t < 3) s = walking(t, 0, 3, -30, 134);
      else if (t < 5) s = { x: 134, y: GROUND, face: -1, tilt: 15 + 4 * Math.sin((t - 3) * 9), armL: 30, armR: 10 };   // sniff the fireweed
      else if (t < 12.5) s = walking(t, 5, 12.5, 134, PX);
      else if (t < 13.1) { h = hop(t, 12.5, 13.1, PX, GROUND, PX, SEAT, 4); s = { x: h.x, y: h.y, face: 0, sit: t > 12.85, armL: 165, armR: 165 }; }
      else if (t < 19.5) { deg = swingDeg(t, 13.1, 19.5); s = onSeat(deg); }
      else if (t < 20.1) { h = hop(t, 19.5, 20.1, PX, SEAT, 592, GROUND, 3); s = { x: h.x, y: h.y, face: 1, sit: t < 19.7 }; }
      else if (t < 24.5) s = walking(t, 20.1, 24.5, 592, 800);
      else s = { x: 820, y: GROUND, op: 0 };
      return { s: s, deg: deg };
    }
    function rowOpacity(t, k) {
      if (!winter) return 0;
      if (t >= 36) return clamp(1 - (t - 36) / 1.5, 0, 1);
      return clamp((t - ROWS_AT[k]) / 0.25, 0, 1);
    }

    // -- little effects: snow puffs, z's, notes, hearts --
    var parts = [];
    function addPart(el, p) { fx.appendChild(el); p.el = el; p.age = 0; parts.push(p); }
    function puff(x, y, n, speed, vx0, vy0) {
      for (var i = 0; i < n; i++) {
        var c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "fx-puff");
        c.setAttribute("r", r2(0.8 + Math.random() * 1.4));
        var a = Math.PI + Math.random() * Math.PI, sp = speed * (0.4 + Math.random() * 0.8);
        addPart(c, { x: x, y: y, vx: (vx0 || 0) + Math.cos(a) * sp, vy: (vy0 || 0) + Math.sin(a) * sp, life: 0.5 + Math.random() * 0.4 });
      }
    }
    function floatUp(txt, cls, x, y, size, life) {
      var el = document.createElementNS(NS, "text");
      el.setAttribute("class", "fx-text " + cls);
      el.setAttribute("font-size", size);
      el.setAttribute("text-anchor", "middle");
      el.textContent = txt;
      addPart(el, { x: x, y: y, vx: 3, vy: -9, life: life, text: true, wob: Math.random() * 6 });
    }
    function stepParts(dt) {
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.age >= p.life) { p.el.remove(); parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (!p.text) p.vy += 30 * dt;
        var u = p.age / p.life, op = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
        if (p.text) { p.el.setAttribute("x", r2(p.x + Math.sin(p.age * 4 + p.wob) * 2)); p.el.setAttribute("y", r2(p.y)); }
        else { p.el.setAttribute("cx", r2(p.x)); p.el.setAttribute("cy", r2(p.y)); }
        p.el.style.opacity = r2(op);
      }
    }
    function clearParts() { parts.forEach(function (p) { p.el.remove(); }); parts = []; }
    var ROW_PUFF = [[-14, -3], [10, -9], [-8, -14], [0, -19]].map(function (p) { return [p[0] * IG, p[1] * IG]; });
    var NOTE = function (txt) { return function (s) { floatUp(txt, "fx-note", s.x + 14, 166, 9, 1.6); }; };
    var events = winter ? [
      { t: 5.55, fn: function () { puff(IGLOO + ROW_PUFF[0][0], GROUND + ROW_PUFF[0][1], 4, 10); } },
      { t: 6.65, fn: function () { puff(IGLOO + ROW_PUFF[1][0], GROUND + ROW_PUFF[1][1], 4, 10); } },
      { t: 7.75, fn: function () { puff(IGLOO + ROW_PUFF[2][0], GROUND + ROW_PUFF[2][1], 4, 10); } },
      { t: 8.85, fn: function () { puff(IGLOO + ROW_PUFF[3][0], GROUND + ROW_PUFF[3][1], 4, 10); } },
      { t: 12.4, fn: function () { floatUp("z", "fx-z", IGLOO + 8, GROUND - 34, 6, 1.8); } },
      { t: 13.3, fn: function () { floatUp("z", "fx-z", IGLOO + 8, GROUND - 34, 7.5, 1.8); } },
      { t: 14.2, fn: function () { floatUp("Z", "fx-z", IGLOO + 8, GROUND - 34, 9, 1.8); } },
      { t: 16.15, fn: function () { puff(IGLOO + 4, GROUND, 8, 14); } },
      { t: 19.6, fn: function (s) { puff(s.x, GROUND, 7, 14); } },
      { t: 22.15, fn: function () { puff(520, GROUND, 8, 14); } },
      { t: 25.6, fn: NOTE("♪") }, { t: 27.4, fn: NOTE("♫") }, { t: 29.2, fn: NOTE("♪") },
      { t: 31.6, fn: function () { puff(592, GROUND, 4, 8); } }
    ] : [
      { t: 3.9, fn: function () { floatUp("♥", "fx-heart", 128, 180, 8, 1.6); } },
      { t: 14.1, fn: NOTE("♪") }, { t: 15.9, fn: NOTE("♫") }, { t: 17.7, fn: NOTE("♪") }
    ];
    var LOOP = winter ? 40 : 28, at = winter ? winterAt : otherAt;
    var SEATED = winter ? 24.6 : 13.1;          // the moment that matches the still picture

    // pose values ease toward their targets so nothing snaps between moves
    var SMOOTHED = ["armL", "armR", "rot", "crouch", "face", "tilt", "skis"];
    var DEFAULTS = { armL: 8, armR: 8, rot: 0, crouch: 0, face: 0, tilt: 0, skis: 0 };
    var sm = null;
    function eased(s, dt) {
      var out = {}, k;
      for (k in s) out[k] = s[k];
      for (var i = 0; i < SMOOTHED.length; i++) {
        k = SMOOTHED[i];
        var target = s[k] == null ? DEFAULTS[k] : s[k];
        if (!sm || !dt) { out[k] = target; continue; }
        var rate = k === "skis" ? 10 : 16;
        out[k] = sm[k] + (target - sm[k]) * (1 - Math.exp(-rate * dt));
      }
      sm = out;
      return out;
    }

    var clock = SEATED, prev = SEATED, stopAt = SEATED + 2 * LOOP, last = null, lastDraw = 0;
    var running = false, paused = false, rafId = 0, hopAt = -1, current = null, inView = true;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function render(t, dt) {
      var r = at(t), s = eased(r.s, dt);
      if (hopAt >= 0) {                            // a hop after a click
        var hu = (clock - hopAt) / 0.5;
        if (hu >= 1) hopAt = -1;
        else if (!s.sit && (s.op == null || s.op > 0.5)) s.y -= 8 * Math.sin(Math.PI * hu);
      }
      pose(s);
      current = s;
      setSwing(r.deg != null ? r.deg : 0);
      for (var k = 0; k < rows.length; k++) setS(rows[k], "opacity", String(r2(rowOpacity(t, k))));
      if (winter && dt && t > 16.6 && t < 22 && !(t > 18.6 && t < 19.6) && Math.random() < dt * 30) {
        puff(s.x - 10, GROUND, 1, 4, -14, -6);    // spray behind the skis
      }
      return s;
    }
    function still() {                            // the resting picture: on the swing (igloo built in winter)
      sm = null; clearParts();
      pose(eased(onSeat(0), 0)); setSwing(0);
      for (var k = 0; k < rows.length; k++) setS(rows[k], "opacity", winter ? "1" : "0");
    }
    function describe(playing) {
      svg.setAttribute("aria-label", baseLabel + ". A bear cub " + (playing
        ? (winter ? "builds an igloo and naps in it, skis, and swings on a swing." : "sniffs the fireweed and swings on a swing.")
        : "sits on a swing" + (winter ? " beside its igloo." : ".")));
    }

    function frame(now) {
      rafId = 0;
      if (!running) return;
      if (now - lastDraw < 30) { rafId = requestAnimationFrame(frame); return; }   // about 30 frames a second is plenty
      var dt = last == null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now; lastDraw = now;
      clock += dt;
      var done = clock >= stopAt;
      if (done) clock = stopAt;
      var t = clock % LOOP;
      if (t < prev) prev = 0;                      // looped around
      var s = render(t, dt);
      for (var i = 0; i < events.length; i++) if (prev < events[i].t && t >= events[i].t) events[i].fn(s);
      stepParts(dt);
      prev = t;
      if (done) { finish(); return; }
      rafId = requestAnimationFrame(frame);
    }
    function update() {
      var on = inView && !document.hidden && !paused && !reduce.matches && clock < stopAt;
      if (on === running) return;
      running = on; last = null;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (on) rafId = requestAnimationFrame(frame);
    }
    function finish() { running = false; still(); describe(false); setButton(false); }
    function play() {                             // one more round from the swing
      if (reduce.matches) return;
      paused = false;
      if (clock >= stopAt) { clock = stopAt; prev = clock % LOOP; stopAt = clock + LOOP; }
      describe(true); setButton(true); update();
    }
    function pause() { paused = true; update(); setButton(false); }

    // pause / play button in the banner corner
    var btn = null;
    var ICON_PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" rx="1"/><rect x="9.5" y="3" width="3" height="10" rx="1"/></svg>';
    var ICON_PLAY = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5z"/></svg>';
    function setButton(playing) {
      if (!btn) return;
      btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute("aria-label", playing ? "Pause the bear animation" : "Play the bear animation");
      btn.title = btn.getAttribute("aria-label");
    }

    var freezeAt = null;
    try { var b = new URLSearchParams(location.search).get("bear"); if (b) freezeAt = parseFloat(b); } catch (e) {}
    if (freezeAt != null && !isNaN(freezeAt)) { render(freezeAt % LOOP, 0); return; }

    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "banner-toggle";
    btn.addEventListener("click", function () { if (running) pause(); else play(); });
    banner.appendChild(btn);

    bear.addEventListener("click", function () {
      if (reduce.matches) return;
      if (!running) { play(); return; }
      if (!current || current.op === 0) return;
      hopAt = clock;
      floatUp("♥", "fx-heart", current.x, current.y - 34, 8, 1.4);
    });

    function applyMotionSetting() {
      if (reduce.matches) {                       // reduced motion: rest on the swing, no controls
        update(); still(); describe(false);
        btn.hidden = true; bear.style.cursor = "default";
      } else {
        btn.hidden = false; bear.style.cursor = "";
        describe(clock < stopAt); setButton(clock < stopAt && !paused); update();
      }
    }
    if (reduce.addEventListener) reduce.addEventListener("change", applyMotionSetting);
    else if (reduce.addListener) reduce.addListener(applyMotionSetting);

    render(clock % LOOP, 0);                      // first frame matches the still picture
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; update(); }).observe(svg);
    }
    document.addEventListener("visibilitychange", update);
    applyMotionSetting();
  })();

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

  // ---- experience: a path through time, with the bear walking it as you scroll ----
  var trail = document.getElementById("trail");
  if (trail) (function () {
    var NS = "http://www.w3.org/2000/svg";
    var svg = trail.querySelector(".trail-svg");
    var list = trail.querySelector(".trail-list");
    var gLines = svg.querySelector(".tr-lines");
    var gNodes = svg.querySelector(".tr-nodes");
    var gScenery = svg.querySelector(".tr-scenery"), gScenes = svg.querySelector(".tr-scenes");
    var tpls = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-tpl]"), function (t) { tpls[t.dataset.tpl] = t; });
    var walked = svg.querySelector(".tr-walked");
    var bear = svg.querySelector("#trail-bear");
    var inner = bear.querySelector(".tb-in");
    var legL = bear.querySelector(".tb-l1"), legR = bear.querySelector(".tb-l2");
    var armL = bear.querySelector(".tb-al"), armR = bear.querySelector(".tb-ar");
    var face = bear.querySelector(".tb-face");
    var bubble = svg.querySelector(".tr-bubble");
    var bubbleRect = bubble.querySelector("rect"), bubbleText = bubble.querySelector("text");
    var cursorArt = svg.querySelector(".tr-cursor");
    var taps = [], swipeAt = 0, swipeFrom = null, lockUntil = 0;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    var WAVE = 520;                       // px of page per left-right swing of the path
    var geo = null, raf = 0, layoutRaf = 0;
    var lastY = null, phase = 0, restTimer = 0, facingUp = false;
    var hopUntil = 0, waveUntil = 0, bubbleUntil = 0, animRaf = 0;

    function el(name, attrs, parent) {
      var e = document.createElementNS(NS, name);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function shown(li) { return li.offsetParent !== null; }
    // vertical anchor of a row, in trail coordinates (offsetTop ignores the title-reveal transform)
    function anchor(li) {
      var t;
      if (li.classList.contains("t-item")) { t = li.querySelector(".card-head"); return t.offsetTop + Math.min(t.offsetHeight, 24) / 2; }
      if (li.classList.contains("t-mark")) { t = li.querySelector(".t-date"); return t.offsetTop + t.offsetHeight / 2; }
      t = li.querySelector("h2, span") || li;
      return t.offsetTop + t.offsetHeight / 2;
    }
    function xAt(y) { return geo.cx + geo.amp * Math.sin((2 * Math.PI * (y - geo.y0)) / WAVE); }
    function lenAt(y) {
      var p = geo.pts, lo = 0, hi = p.length - 1;
      if (y <= p[0].y) return 0;
      if (y >= p[hi].y) return geo.total;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (p[mid].y <= y) lo = mid; else hi = mid; }
      var f = (y - p[lo].y) / (p[hi].y - p[lo].y);
      return p[lo].len + f * (p[hi].len - p[lo].len);
    }
    // the same "random" numbers every time, so the scenery never jumps around
    function rand(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
    function stamp(name, x, y, s, parent) {
      var t = tpls[name]; if (!t) return null;
      var g = t.cloneNode(true); g.removeAttribute("data-tpl");
      g.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + s.toFixed(3) + ")");
      parent.appendChild(g); return g;
    }
    function pathD(pts) { return pts.map(function (q, i) { return (i ? "L" : "M") + q.x.toFixed(1) + " " + q.y.toFixed(1); }).join(" "); }

    function layout() {
      layoutRaf = 0;
      var box = svg.getBoundingClientRect(), W = box.width, H = box.height || list.offsetHeight;
      if (!W || !H) return;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("preserveAspectRatio", "xMinYMin meet");
      svg.setAttribute("width", W); svg.setAttribute("height", H);
      gLines.textContent = ""; gNodes.textContent = ""; gScenery.textContent = ""; gScenes.textContent = "";
      var rows = Array.prototype.filter.call(list.children, shown);
      if (!rows.length) return;
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
      var small = W / rem < 90;
      var main = trail.closest("main");
      var pad = main ? Math.max(0, trail.getBoundingClientRect().left - main.getBoundingClientRect().left) : 0;
      geo = { pad: pad, W: W, cx: W * 0.62, amp: W * (small ? 0.07 : 0.075), lanes: [W * 0.07, W * 0.15, W * 0.23],
              y0: anchor(rows[0]), yEnd: anchor(rows[rows.length - 1]), scale: small ? 1.1 : 1.55, nodes: [] };
      geo.rem = rem; geo.scale *= rem; svg.style.setProperty("--rem", rem.toFixed(3));
      var nowLi = list.querySelector(".t-now");
      var yNow = nowLi && shown(nowLi) ? anchor(nowLi) : geo.y0;
      // the path itself, sampled every 16px so we know its length at any height
      var pts = [], len = 0, prev = null;
      for (var y = geo.y0; ; y += 16) {
        if (y > geo.yEnd) y = geo.yEnd;
        var q = { y: y, x: xAt(y) };
        if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y);
        q.len = len; pts.push(q); prev = q;
        if (y >= geo.yEnd) break;
      }
      geo.pts = pts; geo.total = len;
      var future = pts.filter(function (q) { return q.y <= yNow + 8; });
      var past = pts.filter(function (q) { return q.y >= yNow; });
      if (future.length > 1) el("path", { "class": "tr-dirt tr-future", d: pathD(future) }, gLines);
      if (past.length > 1) el("path", { "class": "tr-dirt", d: pathD(past) }, gLines);
      walked.setAttribute("d", pathD(pts));
      // rails: one per role, from its card (most recent) down to where it started
      var ends = {};
      rows.forEach(function (li) {
        var key = li.dataset.rail; if (!key) return;
        var r = ends[key] || (ends[key] = { lane: null, top: null, bottom: null });
        if (li.dataset.lane != null) r.lane = Number(li.dataset.lane);
        var a = anchor(li);
        if (li.dataset.edge === "end") r.top = a;
        if (li.dataset.edge === "start") r.bottom = a;
      });
      var laneOf = {};
      Object.keys(ends).forEach(function (key) {
        var r = ends[key]; if (r.lane == null || r.top == null || r.bottom == null) return;
        laneOf[key] = r.lane;
        var x = geo.lanes[r.lane];
        el("line", { "class": "tr-rail", x1: x, x2: x, y1: r.top, y2: r.bottom, style: "--rail: var(--r-" + key + ")" }, gLines);
      });
      // a stop for every row
      rows.forEach(function (li) {
        var a = anchor(li), key = li.dataset.rail, x, cls = "tr-node", r = 5;
        if (li.classList.contains("t-year")) { x = xAt(a); cls += " year"; r = 6.5; }
        else if (li.classList.contains("t-now")) { x = xAt(a); cls += " now"; r = 6; }
        else if (li.classList.contains("t-start")) { x = xAt(a); cls += " year"; r = 6; }
        else if (key && laneOf[key] != null) { x = geo.lanes[laneOf[key]]; cls += " role"; r = li.classList.contains("t-mark") ? 3.5 : 5.5; }
        else if (key) { x = xAt(a); cls += " role"; r = li.classList.contains("t-mark") ? 3.5 : 5; }
        else { x = xAt(a); }
        var style = key ? "--rail: var(--r-" + key + ")" : "";
        if (li.classList.contains("t-item") || li.classList.contains("t-mark")) {
          el("line", { "class": "tr-link", x1: x + r + 1, x2: W - 3, y1: a, y2: a }, gLines);
        }
        var c = el("circle", { "class": cls, cx: x, cy: a, r: (r * geo.rem).toFixed(2), style: style }, gNodes);
        geo.nodes.push({ y: a, li: li, circle: c, card: li.querySelector(".t-card"), word: li.dataset.bear || "", visited: false });
      });
      // landmarks for stops that have a place (or a thing) of their own
      var boxes = [];
      rows.forEach(function (li) {
        var name = li.dataset.scene; if (!name || !tpls[name]) return;
        var a = anchor(li), s, x, y;
        if (li.classList.contains("t-now")) { s = (small ? 0.7 : 0.95) * geo.rem; x = xAt(a) + (small ? 15 : 26) * geo.rem; y = a + 8 * geo.rem; }
        else if (li.classList.contains("t-start")) { s = (small ? 0.6 : 0.85) * geo.rem; x = xAt(a) + (small ? 15 : 24) * geo.rem; y = a + 7 * geo.rem; }
        else {
          var room = li.offsetTop + li.offsetHeight - 16 - (a + 14);
          s = Math.min((small ? 0.6 : 1) * geo.rem, room / 56);
          if (s < 0.35) return;
          x = geo.cx;
          s = Math.min(s, (W - 2 - x) / 44, (x - geo.lanes[2] - 4) / 44);
          if (s < 0.35) return;
          y = a + 14 + 56 * s;
        }
        stamp(name, x, y, s, gScenes);
        boxes.push({ x0: x - 44 * s, x1: x + 44 * s, y0: y - 58 * s, y1: y + 3 });
      });
      // everyday scenery along both sides of the path, seasonal like the banner
      var step = (small ? 64 : 34) * geo.rem, placed = [], kinds = ["spruce", "spruce", "aspen", "grass", "grass", "rock", "flower"];
      for (var i = 0, yy = geo.y0 + 18; yy < geo.yEnd - 14; i++, yy += step) {
        var gy = yy + (rand(i * 3 + 3) - 0.5) * step * 0.6;
        var px = xAt(gy), sc = (small ? 0.62 + rand(i * 11 + 7) * 0.3 : 0.95 + rand(i * 11 + 7) * 0.5) * geo.rem;
        var gap = 10 * geo.rem + 7 * sc;
        var left = [geo.lanes[2] + 7 * sc + 4, px - gap], right = [px + gap, W - 4 - 7 * sc];
        var zone = rand(i * 3 + 1) < 0.5 ? left : right;
        if (zone[1] - zone[0] < 4) zone = zone === left ? right : left;
        if (zone[1] - zone[0] < 4) continue;
        var gx = zone[0] + rand(i * 3 + 2) * (zone[1] - zone[0]);
        var hit = boxes.some(function (b) { return gx > b.x0 - 6 && gx < b.x1 + 6 && gy > b.y0 - 4 && gy - 26 * sc < b.y1 + 4; }) ||
                  geo.nodes.some(function (n) { return n.y > gy - 27 * sc - 4 && n.y < gy + 5; }) ||
                  placed.some(function (p) { return Math.abs(p.x - gx) < 9 * (p.s + sc) && gy > p.y - 26 * p.s - 2 && gy - 26 * sc < p.y + 2; });
        if (hit) continue;
        placed.push({ x: gx, y: gy, s: sc });
        stamp(kinds[Math.floor(rand(i * 7 + 5) * kinds.length)], gx, gy, sc, gScenery);
      }
      trail.classList.add("ready");
      bubble.classList.remove("show");
      lastY = null;
      update();
    }
    function queueLayout() { if (!layoutRaf) layoutRaf = requestAnimationFrame(layout); }

    function showBubble(word, now) {
      if (reduce.matches || !word) return;
      bubbleText.textContent = word;
      bubbleUntil = now + 1700;
      bubble.classList.add("show");
      tick();
    }

    var hereCard = null;
    function update() {
      raf = 0;
      if (!geo) return;
      var now = performance.now();
      var top = trail.getBoundingClientRect().top;
      var still = reduce.matches;
      var y = still ? geo.y0 : clamp(window.innerHeight * 0.45 - top, geo.y0, geo.yEnd);
      if (!still) {
        var vh = window.innerHeight, sy = window.scrollY, maxS = Math.max(0, document.documentElement.scrollHeight - vh);
        var zone = vh * 0.5;
        if (sy < zone) y = geo.y0 + (y - geo.y0) * (sy / zone);
        if (maxS - sy < zone) y = geo.yEnd + (y - geo.yEnd) * Math.max(0, maxS - sy) / zone;
      }
      var dy = lastY == null ? 0 : y - lastY;
      var prevY = lastY == null ? y : lastY;
      lastY = y;
      if (dy < 0 || Math.abs(dy) > 200) bubble.classList.remove("show");
      var x = xAt(y);
      walked.style.strokeDasharray = still ? "0 " + (geo.total + 10) : lenAt(y).toFixed(1) + " " + (geo.total + 10);

      // stops behind the bear are visited; the card beside it is highlighted
      var best = null, bestD = 1e9;
      geo.nodes.forEach(function (n) {
        var v = !still && n.y <= y + 1;
        if (v !== n.visited) { n.visited = v; n.circle.classList.toggle("visited", v); }
        if (n.card) { var d = Math.abs(n.y - y); if (d < bestD) { bestD = d; best = n.card; } }
        if (dy > 0 && n.word && n.y > prevY && n.y <= y + 0.5) showBubble(n.word, now);
      });
      if (still || bestD > 90) best = null;
      if (best !== hereCard) {
        if (hereCard) hereCard.classList.remove("here");
        if (best) best.classList.add("here");
        hereCard = best;
      }

      // walk cycle driven by how far you scrolled, not by time
      if (!still && Math.abs(dy) > 0.2) {
        phase += Math.abs(dy) / 6;
        var s = Math.sin(phase);
        legL.setAttribute("transform", "translate(-1.6 " + (-2.4 - Math.max(0, s) * 2.4).toFixed(2) + ")");
        legR.setAttribute("transform", "translate(1.6 " + (-2.4 - Math.max(0, -s) * 2.4).toFixed(2) + ")");
        inner.setAttribute("transform", "translate(0 " + (-Math.abs(s) * 0.9).toFixed(2) + ")");
        if (now > waveUntil && !swipeAt) {
          armL.setAttribute("transform", "translate(-7 -15) rotate(" + (20 + s * 16).toFixed(1) + ")");
          armR.setAttribute("transform", "translate(7 -15) rotate(" + (-20 + s * 16).toFixed(1) + ")");
        }
        facingUp = dy < 0;
        face.style.opacity = facingUp ? "0" : "";
        clearTimeout(restTimer);
        restTimer = setTimeout(rest, 180);
      }
      if (!still && dy > 0 && y >= geo.yEnd - 0.5 && prevY < geo.yEnd - 0.5) { wave(now, 1600); }

      var hop = now < hopUntil ? Math.sin(Math.PI * (1 - (hopUntil - now) / 380)) * 7 : 0;
      var tilt = still ? 0 : Math.atan(geo.amp * 2 * Math.PI / WAVE * Math.cos((2 * Math.PI * (y - geo.y0)) / WAVE)) * 57.3 * -0.6;
      bear.setAttribute("transform", "translate(" + x.toFixed(1) + " " + (y - hop).toFixed(1) + ") rotate(" + tilt.toFixed(1) + ") scale(" + geo.scale + ")");

      if (bubble.classList.contains("show")) {
        if (now > bubbleUntil) bubble.classList.remove("show");
        var w = bubbleText.getComputedTextLength() + 16;
        var bx = clamp(x - w / 2, 2 - geo.pad, geo.W - 4 - w);
        var by = Math.max(-36 * geo.rem, y - hop - geo.scale * 40 - 24);
        bubbleRect.setAttribute("width", w.toFixed(1));
        bubble.setAttribute("transform", "translate(" + bx.toFixed(1) + " " + by.toFixed(1) + ")");
        bubbleText.setAttribute("x", "8");
      }
    }
    function rest() {
      legL.setAttribute("transform", "translate(-1.6 -2.4)");
      legR.setAttribute("transform", "translate(1.6 -2.4)");
      inner.setAttribute("transform", "");
      if (performance.now() > waveUntil) {
        armL.setAttribute("transform", "translate(-7 -15) rotate(20)");
        armR.setAttribute("transform", "translate(7 -15) rotate(-20)");
      }
      face.style.opacity = "";
    }
    // short time-based moments (a wave, a hop, a speech bubble) run their own frames, then stop
    function tick() {
      if (animRaf) return;
      animRaf = requestAnimationFrame(function step(now) {
        animRaf = 0;
        if (now < waveUntil) armR.setAttribute("transform", "translate(7 -15) rotate(" + (-150 + Math.sin(now / 90) * 22).toFixed(1) + ")");
        else if (waveUntil && now >= waveUntil) { waveUntil = 0; rest(); }
        var swiping = swipeAt && now < swipeAt + 900;
        if (swiping) swipeFrame(now - swipeAt);
        else if (swipeAt) { swipeAt = 0; cursorArt.style.display = "none"; bear.classList.remove("grumpy"); bear.style.cursor = ""; rest(); }
        update();
        if (!animRaf && (now < waveUntil || now < hopUntil || swiping || bubble.classList.contains("show"))) animRaf = requestAnimationFrame(step);
      });
    }
    function wave(now, ms) {
      if (reduce.matches) return;
      waveUntil = now + ms;
      var start = list.querySelector(".t-start");
      if (start && geo && lastY >= geo.yEnd - 0.5) showBubble(start.dataset.bear, now);
      tick();
    }
    // too many taps and the bear swats the pointer away (a page can't move the real one,
    // so the real cursor hides over the bear while a cartoon one goes flying)
    function swipeFrame(t) {
      var ease = function (v) { return 1 - Math.pow(1 - v, 3); };
      var a;
      if (t < 160) a = -20 + 50 * (t / 160);
      else if (t < 290) a = 30 - 160 * ease((t - 160) / 130);
      else if (t < 650) a = -130 + 110 * ease((t - 290) / 360);
      else a = -20;
      armR.setAttribute("transform", "translate(7 -15) rotate(" + a.toFixed(1) + ")");
      if (t >= 250 && swipeFrom) {
        var p = Math.min(1, (t - 250) / 600), e = ease(p);
        var cx = swipeFrom.x + e * 150, cy = swipeFrom.y - e * 110 + p * p * 60;
        cursorArt.style.display = "";
        cursorArt.setAttribute("opacity", (1 - p * p).toFixed(2));
        cursorArt.setAttribute("transform", "translate(" + cx.toFixed(1) + " " + cy.toFixed(1) + ") rotate(" + (e * 620).toFixed(0) + " 6 9) scale(" + (1 - 0.35 * p).toFixed(2) + ")");
      }
    }
    bear.addEventListener("click", function (ev) {
      if (reduce.matches) return;
      var now = performance.now();
      if (now < lockUntil) return;
      taps = taps.filter(function (t) { return now - t < 2000; });
      taps.push(now);
      if (taps.length >= 5) {
        taps = [];
        var r = svg.getBoundingClientRect();
        swipeFrom = { x: ev.clientX - r.left - 2, y: ev.clientY - r.top - 2 };
        swipeAt = now; lockUntil = now + 1400;
        bear.classList.add("grumpy");
        bear.style.cursor = "none";
        face.style.opacity = "";
        cursorArt.setAttribute("transform", "translate(" + swipeFrom.x + " " + swipeFrom.y + ")");
        cursorArt.setAttribute("opacity", "1");
        cursorArt.style.display = "";
        showBubble("Hey!", now);
        return;
      }
      if (now >= hopUntil) hopUntil = now + 380;
      showBubble("♥", now);
    });

    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(queueLayout).observe(list);
    window.addEventListener("resize", queueLayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueLayout);
    if (reduce.addEventListener) reduce.addEventListener("change", function () { bubble.classList.remove("show"); rest(); queueLayout(); });

    // a year (or "Coming up") with nothing left under the current filter hides, and so does its jump link
    function hideEmptyYears() {
      Array.prototype.forEach.call(list.querySelectorAll(".t-year"), function (y) {
        y.classList.remove("t-empty");
        var any = false;
        for (var n = y.nextElementSibling; n && !n.matches(".t-year, .t-now, .t-start"); n = n.nextElementSibling) {
          if (n.matches(".t-item, .t-mark") && getComputedStyle(n).display !== "none") { any = true; break; }
        }
        y.classList.toggle("t-empty", !any);
        var link = trail.parentNode.querySelector('.trail-years a[href="#' + y.id + '"]');
        if (link) link.hidden = !any;
      });
    }
    // printing opens every "More" so nothing is left out, then puts them back
    window.addEventListener("beforeprint", function () {
      Array.prototype.forEach.call(trail.querySelectorAll("details"), function (d) { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; });
    });
    window.addEventListener("afterprint", function () {
      Array.prototype.forEach.call(trail.querySelectorAll("details"), function (d) { d.open = d.dataset.wasOpen === "1"; });
    });

    // filters
    var filterBox = trail.parentNode.querySelector(".trail-filters");
    if (filterBox) filterBox.hidden = false;
    var status = document.getElementById("trail-status");
    var buttons = trail.parentNode.querySelectorAll(".trail-filters button");
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(buttons, function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        if (b.dataset.filter === "all") delete trail.dataset.filter; else trail.dataset.filter = b.dataset.filter;
        hideEmptyYears();
        if (status) {
          var n = Array.prototype.filter.call(list.querySelectorAll(".t-item, .t-mark"), function (li) { return getComputedStyle(li).display !== "none"; }).length;
          var nouns = { all: ["stop", "stops"], work: ["work stop", "work stops"], research: ["research stop", "research stops"], projects: ["project", "projects"],
                        talks: ["talk or event", "talks and events"], programs: ["program", "programs"], service: ["service or media stop", "service and media stops"] };
          var w = nouns[b.dataset.filter] || nouns.all;
          status.textContent = (b.dataset.filter === "all" ? "Showing all " : "Showing ") + n + " " + w[n === 1 ? 0 : 1];
        }
        queueLayout();
      });
    });

    // a link straight to a stop (e.g. #latte-coach from the Life page) opens its details
    function openFromHash() {
      if (!location.hash) return;
      var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
      var t = document.getElementById(id);
      var d = t && trail.contains(t) && t.querySelector("details");
      if (d) d.open = true;
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);

    layout();
    if (!reduce.matches && window.scrollY < 10) setTimeout(function () { wave(performance.now(), 1300); }, 500);
  })();

  // ---- CV: save as PDF ----
  document.querySelectorAll("[data-print]").forEach(function (b) {
    b.addEventListener("click", function () { window.print(); });
  });
})();
