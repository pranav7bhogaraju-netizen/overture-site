// Overture website: picks the right download for this computer, fills in the version, size and "what's new" from
// latest.json (written by each release), and draws the ring from Overture's opening behind the headline.
(function () {
  "use strict";
  var site = window.OVERTURE_SITE || {};
  var names = { windows: "Windows", mac: "macOS", linux: "Linux", android: "Android" };

  function detectOS() {
    var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "").toLowerCase();
    var ua = navigator.userAgent.toLowerCase();
    if (ua.indexOf("android") >= 0) return "android";
    if (/iphone|ipad|mobile/.test(ua)) return "phone";
    if (p.indexOf("win") >= 0 || ua.indexOf("windows") >= 0) return "windows";
    if (p.indexOf("mac") >= 0 || ua.indexOf("mac os") >= 0) return "mac";
    if (p.indexOf("linux") >= 0 || ua.indexOf("linux") >= 0 || ua.indexOf("x11") >= 0) return "linux";
    return "windows";
  }
  function mb(bytes) {
    if (!bytes) return "";
    if (bytes < 1048576) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / 1048576).toFixed(bytes > 104857600 ? 0 : 1) + " MB";
  }
  function niceDate(iso) {
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function text(el, s) { if (el) el.textContent = s; }

  // Links to the website repository (report a problem, all files)
  all("[data-repo]").forEach(function (a) {
    if (site.repo && site.repo.indexOf("YOUR-GITHUB-NAME") < 0) a.href = "https://github.com/" + site.repo + a.getAttribute("data-repo");
  });
  all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var os = detectOS();
  all(".dl").forEach(function (card) {
    if (card.getAttribute("data-os") === os) {
      card.classList.add("mine");
      var tag = document.createElement("span");
      tag.className = "yours";
      tag.textContent = os === "android" ? "Your device" : "Your computer";
      card.appendChild(tag);
    }
  });

  function fill(latest) {
    all("[data-file]").forEach(function (el) {
      var d = latest.downloads && latest.downloads[el.getAttribute("data-file")];
      if (d) el.textContent = d.file;
    });
    all("[data-version]").forEach(function (el) { el.textContent = latest.version; });
    all("[data-date]").forEach(function (el) { el.textContent = niceDate(latest.date); });
    var notes = document.getElementById("notes");
    if (notes) {
      notes.innerHTML = "";
      (latest.notes || []).forEach(function (n) { var li = document.createElement("li"); li.textContent = n; notes.appendChild(li); });
    }
    all(".dl").forEach(function (card) {
      var d = latest.downloads && latest.downloads[card.getAttribute("data-os")];
      var btn = card.querySelector(".btn");
      if (!d) { btn.classList.add("disabled"); btn.textContent = "Coming soon"; return; }
      btn.href = d.url;
      btn.classList.remove("disabled");
      text(card.querySelector(".file"), d.file + " \u00b7 " + mb(d.size));
      var sha = card.querySelector(".sha");
      if (sha) sha.textContent = "SHA-256: " + d.sha256;
    });
    // The big button at the top: straight to this computer's download
    var main = document.getElementById("main-download");
    var d = latest.downloads && latest.downloads[os];
    if (main && d) {
      main.href = d.url;
      text(main.querySelector("[data-label]"), "Download for " + names[os]);
      text(document.getElementById("main-note"), "Version " + latest.version + " \u00b7 " + mb(d.size) + " \u00b7 free, no sign-up");
    } else if (main && os === "phone") {
      text(main.querySelector("[data-label]"), "See the downloads");
      main.href = "#download";
      text(document.getElementById("main-note"), "Overture runs on Windows, Mac and Linux computers, and on Android. There's no iPhone or iPad version yet.");
    }
  }

  function notYet() {
    all("[data-version]").forEach(function (el) { el.textContent = "coming soon"; });
    all(".dl .btn").forEach(function (b) { b.classList.add("disabled"); b.textContent = "Coming soon"; });
    var notes = document.getElementById("notes");
    if (notes) notes.innerHTML = "<li>The first version is on its way. Check back soon!</li>";
    var main = document.getElementById("main-download");
    if (main) { main.href = "#download"; text(main.querySelector("[data-label]"), "Coming soon"); }
    text(document.getElementById("main-note"), "The first public version is almost ready.");
  }

  if (document.getElementById("download") || document.getElementById("main-download")) {
    fetch("latest.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(fill)
      .catch(notYet);
  }

  // All versions (versions.html)
  var list = document.getElementById("releases");
  if (list) {
    fetch("releases.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (releases) {
        list.innerHTML = "";
        releases.forEach(function (rel, i) {
          var box = document.createElement("article");
          box.className = "release";
          var h = document.createElement("h2");
          h.textContent = "Overture " + rel.version;
          var small = document.createElement("small");
          small.textContent = niceDate(rel.date) + (i === 0 ? " \u00b7 newest" : "");
          h.appendChild(small);
          box.appendChild(h);
          var ul = document.createElement("ul");
          (rel.notes || []).forEach(function (n) { var li = document.createElement("li"); li.textContent = n; ul.appendChild(li); });
          box.appendChild(ul);
          var table = document.createElement("table");
          Object.keys(rel.downloads || {}).forEach(function (k) {
            var d = rel.downloads[k], tr = document.createElement("tr");
            var a = document.createElement("a");
            a.href = d.url; a.textContent = d.file;
            var td1 = document.createElement("td"), td2 = document.createElement("td"), td3 = document.createElement("td");
            td1.textContent = names[k] || k;
            td2.appendChild(a);
            td2.appendChild(document.createTextNode(" (" + mb(d.size) + ")"));
            td3.className = "sha"; td3.textContent = d.sha256;
            tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3);
            table.appendChild(tr);
          });
          box.appendChild(table);
          list.appendChild(box);
        });
      })
      .catch(function () { list.innerHTML = "<p class='muted'>The first version is on its way. Check back soon!</p>"; });
  }


  // ---- What to expect when you open it: shown when you download, or from "See how" ----
  var dialog = document.getElementById("guide");
  function showGuide(which, started) {
    if (!dialog) return;
    var shown = which === "auto" || !which ? (os === "phone" ? "windows" : os) : which;
    all("[data-guide-os]").forEach(function (sec) { sec.hidden = sec.getAttribute("data-guide-os") !== shown; });
    all("[data-guide-tab]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-guide-tab") === shown ? "true" : "false"); });
    var note = dialog.querySelector(".guide-started");
    if (note) note.hidden = !started;
    if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute("open", "");
  }
  function closeGuide() { if (!dialog) return; if (dialog.close) dialog.close(); else dialog.removeAttribute("open"); }
  if (dialog) {
    all("[data-guide]").forEach(function (b) { b.addEventListener("click", function () { showGuide(b.getAttribute("data-guide"), false); }); });
    all("[data-guide-tab]").forEach(function (b) { b.addEventListener("click", function () { showGuide(b.getAttribute("data-guide-tab"), dialog.querySelector(".guide-started").hidden === false); }); });
    dialog.querySelector(".guide-close").addEventListener("click", closeGuide);
    dialog.querySelector(".guide-ok").addEventListener("click", closeGuide);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) closeGuide(); }); // (click outside)
    // A real download (not "Coming soon" or a jump to the section): let it start, and show the steps alongside
    function isFile(a) { var h = a.getAttribute("href") || ""; return h.indexOf("http") === 0 && !a.classList.contains("disabled"); }
    all(".dl .btn").forEach(function (a) {
      a.addEventListener("click", function () { if (isFile(a)) showGuide(a.closest(".dl").getAttribute("data-os"), true); });
    });
    var top = document.getElementById("main-download");
    if (top) top.addEventListener("click", function () { if (isFile(top)) showGuide(os, true); });
  }

  // ---- The ring from Overture's opening, gently moving like music ----
  function ring(canvas, opts) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var sparks = [];
    var palette = ["#5ab0ff", "#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#38d9a9", "#4dabf7", "#748ffc", "#da77f2", "#f783ac"];
    for (var i = 0; i < (opts.sparks || 0); i++)
      sparks.push({ a: Math.random() * Math.PI * 2, r: 1.2 + Math.random() * 1.6, s: 0.05 + Math.random() * 0.12, z: 1 + Math.random() * 2.2, c: palette[i % palette.length] });
    var w = 0, h = 0, dpr = 1;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var cx = w / 2, cy = opts.centreY ? h * opts.centreY : h / 2;
      var R = Math.min(w, h) * (opts.radius || 0.3);
      // the glow
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, opts.fit ? Math.min(w, h) / 2 : R * 3);
      g.addColorStop(0, "rgba(90,176,255," + (0.16 * (opts.glow || 1)) + ")");
      g.addColorStop(1, "rgba(90,176,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // bars round the ring
      var bars = opts.bars || 96;
      for (var i = 0; i < bars; i++) {
        var a = (i / bars) * Math.PI * 2 - Math.PI / 2;
        var level = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.55) * Math.sin(t * 1.1 + i * 1.31);
        var len = R * (0.08 + 0.38 * level);
        var r0 = R * 1.14;
        ctx.strokeStyle = "hsla(" + Math.round((i / bars) * 360) + ",85%,62%," + (opts.alpha || 0.5) + ")";
        ctx.lineWidth = Math.max(2, R * 0.028);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len));
        ctx.stroke();
      }
      // the ring
      var ringA = opts.ring != null ? opts.ring : Math.min(1, (opts.alpha || 0.5) * 1.4);
      ctx.strokeStyle = "rgba(255,255,255," + (ringA * 0.25) + ")";
      ctx.lineWidth = R * 0.22; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255," + ringA + ")";
      ctx.lineWidth = R * 0.1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      // sparks drifting round it
      sparks.forEach(function (p) {
        var a = p.a + t * p.s, r = R * p.z;
        ctx.fillStyle = p.c; ctx.globalAlpha = 0.55 * (opts.alpha || 0.5) * 2;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
    size();
    window.addEventListener("resize", function () { size(); if (still) draw(1.3); });
    if (still) { draw(1.3); return; }
    draw(0.6);
    var start = performance.now(), visible = true;
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    (function frame(now) {
      if (visible && !document.hidden) draw((now - start) / 1000);
      requestAnimationFrame(frame);
    })(start);
  }
  // ---- Send feedback: the same form as Overture's Help > Send feedback, on every page ----
  (function feedback() {
    var links = all("[data-feedback]");
    if (!links.length || !site.repo || typeof HTMLDialogElement === "undefined") return; // (the links then go straight to GitHub)
    var hasEmail = (site.feedbackEmail || "").indexOf("@") > 0;
    var kinds = [
      { tag: "Problem", label: "Something's wrong", prompt: "What happened, and what did you expect? If you can, say what you clicked just before." },
      { tag: "Idea", label: "An idea", prompt: "What would you like Overture to do, or do differently?" },
      { tag: "Liked", label: "Something I like", prompt: "What's working well for you? (It helps to know what not to change.)" }
    ];
    var d = document.createElement("dialog");
    d.id = "feedback";
    d.setAttribute("aria-labelledby", "fb-title");
    d.innerHTML =
      '<div class="guide-body">' +
      '<button type="button" class="guide-close" aria-label="Close">&times;</button>' +
      '<h2 id="fb-title">Tell us what you think</h2>' +
      '<p class="fb-small">Overture is made by one person, and what you say decides what gets fixed and added next. ' +
      'Nothing is sent until you press Submit or Send in the page or email that opens.</p>' +
      '<div class="fb-kinds" role="group" aria-label="What is it about?"></div>' +
      '<textarea id="fb-text" aria-label="Your message"></textarea>' +
      '<label class="fb-details"><input type="checkbox" id="fb-details" checked> <span>Add which system and browser you\'re on (it helps with problems; nothing personal)</span></label>' +
      '<div class="fb-actions">' +
      '<button type="button" class="btn ghost fb-cancel">Cancel</button>' +
      '<button type="button" class="btn ' + (hasEmail ? "ghost " : "") + 'fb-github" title="Posts are public, so others can add to them and you\'ll see replies. You need a free GitHub account to press Submit.">Post on GitHub</button>' +
      (hasEmail ? '<button type="button" class="btn fb-email" title="Opens your email app, addressed to Overture\'s feedback inbox. Only we see it.">Send by email</button>' : "") +
      '</div></div>';
    document.body.appendChild(d);
    var text = d.querySelector("#fb-text"), box = d.querySelector(".fb-kinds"), kind = kinds[0];
    kinds.forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = k.label;
      b.addEventListener("click", function () { setKind(k); });
      k.button = b; box.appendChild(b);
    });
    function setKind(k) {
      kind = k;
      kinds.forEach(function (x) { x.button.setAttribute("aria-pressed", x === k ? "true" : "false"); });
      text.placeholder = k.prompt;
    }
    function enable() {
      var any = text.value.trim().length > 0;
      all("#feedback .fb-github, #feedback .fb-email").forEach(function (b) { b.disabled = !any; });
    }
    function title() {
      var first = text.value.trim().split("\n")[0].trim();
      if (first.length > 70) first = first.slice(0, 67).trim() + "...";
      return "[" + kind.tag + "] " + (first || "Feedback");
    }
    function body() {
      var b = text.value.trim();
      if (b.length > 5000) b = b.slice(0, 5000) + "\n\n[The rest didn't fit in the link: please paste it in]";
      if (d.querySelector("#fb-details").checked)
        b += "\n\n---\nFrom the website. System: " + (names[os] || os) + ". Browser: " + navigator.userAgent;
      return b + "\n\n(Sent from the Overture website)";
    }
    function sent(how) {
      d.close();
      text.value = ""; enable();
      alertBox(how === "email" ? "Your email app has your message ready: press Send there. Thank you!"
                               : "GitHub has your message ready in the new tab: check it, then press Submit new issue. Thank you!");
    }
    function alertBox(msg) {
      var t = document.getElementById("fb-toast");
      if (!t) {
        t = document.createElement("div"); t.id = "fb-toast"; t.setAttribute("role", "status");
        t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:min(560px,calc(100vw - 32px));" +
          "background:var(--panel);border:1px solid var(--accent);border-radius:14px;padding:14px 18px;z-index:50;box-shadow:0 20px 60px rgba(0,0,0,.5)";
        document.body.appendChild(t);
      }
      t.textContent = msg; t.hidden = false;
      clearTimeout(alertBox.timer);
      alertBox.timer = setTimeout(function () { t.hidden = true; }, 9000);
    }
    d.querySelector(".fb-github").addEventListener("click", function () {
      window.open("https://github.com/" + site.repo + "/issues/new?title=" + encodeURIComponent(title()) + "&body=" + encodeURIComponent(body()), "_blank", "noopener");
      sent("github");
    });
    var mail = d.querySelector(".fb-email");
    if (mail) mail.addEventListener("click", function () {
      location.href = "mailto:" + site.feedbackEmail + "?subject=" + encodeURIComponent("Overture: " + title()) + "&body=" + encodeURIComponent(body());
      sent("email");
    });
    function close() { d.close(); }
    d.querySelector(".guide-close").addEventListener("click", close);
    d.querySelector(".fb-cancel").addEventListener("click", close);
    d.addEventListener("click", function (e) { if (e.target === d) close(); });
    text.addEventListener("input", enable);
    setKind(kinds[0]); enable();
    links.forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); d.showModal(); text.focus(); });
    });
  })();

  ring(document.getElementById("hero-ring"), { radius: 0.2, centreY: 0.23, alpha: 0.16, ring: 0.1, sparks: 70, glow: 1.2 });
  ring(document.getElementById("final-ring"), { radius: 0.26, alpha: 0.85, ring: 0.9, bars: 72, sparks: 0, glow: 1, fit: true });
})();
