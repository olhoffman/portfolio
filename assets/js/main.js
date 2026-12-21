/* Olivia Hoffman Portfolio: small, dependency-free helpers. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Footer year */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* Home hero: fading photo slideshow (4s per slide, 1s fade, from WordPress).
     Reduced-motion visitors see the first image only. */
  var slides = document.querySelectorAll(".slideshow img");
  if (slides.length > 1 && !reduceMotion) {
    var current = 0;
    var timer = null;
    var advance = function () {
      slides[current].classList.remove("is-active");
      current = (current + 1) % slides.length;
      slides[current].classList.add("is-active");
    };
    var start = function () { if (!timer) timer = setInterval(advance, 4000); };
    var stop = function () { clearInterval(timer); timer = null; };
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  /* Fade-up on scroll for anything marked .reveal */
  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* Portfolio posters on tablet and mobile: two columns that fit together like puzzle pieces.
     On desktop the posters go back into their original three columns. */
  var posters = document.querySelector(".sec-posters");
  if (posters) {
    var homes = Array.prototype.map.call(posters.querySelectorAll(".poster-col"), function (col) {
      return { col: col, tiles: Array.prototype.slice.call(col.children) };
    });
    var narrow = window.matchMedia("(max-width: 1199px)");
    var arrange = function () {
      posters.querySelectorAll(".puzzle-col").forEach(function (el) { el.remove(); });
      if (!narrow.matches) {
        homes.forEach(function (h) { h.tiles.forEach(function (t) { h.col.appendChild(t); }); });
        return;
      }
      var left = document.createElement("div"), right = document.createElement("div");
      left.className = right.className = "puzzle-col";
      /* homes: [column][row]. Alternate so both columns come out the same height. */
      [homes[0].tiles[0], homes[2].tiles[0], homes[1].tiles[1]].forEach(function (t) { left.appendChild(t); });
      [homes[1].tiles[0], homes[0].tiles[1], homes[2].tiles[1]].forEach(function (t) { right.appendChild(t); });
      posters.appendChild(left);
      posters.appendChild(right);
    };
    narrow.addEventListener("change", arrange);
    arrange();
  }

  /* Contact form: send to Formspree without leaving the page, and report the result. */
  var form = document.querySelector(".contact-form");
  if (form && window.fetch) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (form.action.indexOf("YOUR_FORM_ID") !== -1) {
        status.textContent = "This form isn\u2019t connected yet, so your message was not sent.";
        return;
      }
      button.disabled = true;
      status.textContent = "Sending\u2026";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (response) {
          if (!response.ok) throw new Error("send failed");
          form.reset();
          status.textContent = "Thank you! Your message has been sent.";
        })
        .catch(function () {
          status.textContent = "Sorry, your message didn\u2019t send. Please try again in a moment.";
        })
        .then(function () { button.disabled = false; });
    });
  }

  /* Project pages: image carousel (5s autoplay, 1s slide, loops, stops once you take over). */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-carousel]").forEach(function (gallery) {
    var track = gallery.querySelector(".gallery-track");
    var slideEls = track.querySelectorAll(".slide");
    var dotsBox = gallery.querySelector(".gallery-dots");
    var count = slideEls.length;
    var current = 0, timer = null, stopped = reduceMotion, visible = true;

    function mark(index) {
      current = index;
      dots.forEach(function (dot, i) { dot.setAttribute("aria-current", i === index ? "true" : "false"); });
    }
    function go(index) {
      var next = (index + count) % count;
      track.scrollTo({ left: next * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
      mark(next);
    }
    function pause() { clearInterval(timer); timer = null; }
    function play() {
      if (!timer && !stopped && visible) timer = setInterval(function () { go(current + 1); }, 5000);
    }
    function takeOver() { stopped = true; pause(); }

    var dots = Array.prototype.map.call(slideEls, function (slide, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Show image " + (i + 1) + " of " + count);
      dot.addEventListener("click", function () { takeOver(); go(i); });
      dotsBox.appendChild(dot);
      return dot;
    });
    mark(0);

    gallery.querySelector(".is-prev").addEventListener("click", function () { takeOver(); go(current - 1); });
    gallery.querySelector(".is-next").addEventListener("click", function () { takeOver(); go(current + 1); });
    track.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      takeOver();
      go(current + (event.key === "ArrowRight" ? 1 : -1));
    });
    ["touchstart", "wheel", "pointerdown"].forEach(function (type) {
      track.addEventListener(type, takeOver, { passive: true });
    });
    track.addEventListener("scroll", function () {
      if (stopped) mark(Math.round(track.scrollLeft / track.clientWidth));
    }, { passive: true });
    window.addEventListener("resize", function () { track.scrollLeft = current * track.clientWidth; });
    gallery.addEventListener("mouseenter", pause);
    gallery.addEventListener("mouseleave", play);
    gallery.addEventListener("focusin", pause);
    document.addEventListener("visibilitychange", function () {
      visible = !document.hidden;
      if (visible) play(); else pause();
    });
    play();
  });

  /* Project pages: click an image to see it large. */
  var lightbox = document.querySelector(".lightbox");
  if (lightbox && lightbox.showModal) {
    var large = lightbox.querySelector("img");
    document.querySelectorAll(".slide a").forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        large.src = link.href;
        large.alt = link.querySelector("img").alt;
        lightbox.showModal();
      });
    });
    lightbox.addEventListener("click", function () { lightbox.close(); });
  }

  /* Spinning logo: a copy of the header's O-H mark, pinned to the bottom under the nav.
     Scrolling down turns it clockwise, scrolling up turns it back; at the top it is upright.
     It rises so it always stays one section gap above the footer. */
  var brandMark = document.querySelector(".brand img");
  var footer = document.querySelector(".site-footer");
  if (brandMark && footer) {
    var spinner = document.createElement("div");
    spinner.className = "spin-logo";
    spinner.setAttribute("aria-hidden", "true");
    var mark = document.createElement("img");
    mark.src = brandMark.src;
    mark.alt = "";
    spinner.appendChild(mark);
    document.body.appendChild(spinner);

    var degreesPerPixel = 0.4;  /* spin speed: a bigger number spins faster */
    var queued = false;
    var update = function () {
      queued = false;
      spinner.style.setProperty("--footer-showing", (window.innerHeight - footer.getBoundingClientRect().top) + "px");
      mark.style.transform = reduceMotion ? "" : "rotate(" + Math.max(0, window.scrollY) * degreesPerPixel + "deg)";
    };
    var queue = function () {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("load", queue);
    if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.body);
    update();
  }

  /* Match the colour behind the page to whichever end you are nearer (see styles.css). */
  var theme = document.querySelector('meta[name="theme-color"]');
  function edgeColour() {
    var root = document.documentElement;
    var room = root.scrollHeight - window.innerHeight;
    /* The home page on phones keeps fixed edge colours (see styles.css), so it never switches. */
    var fixedEdges = document.body.classList.contains("home") && window.matchMedia("(max-width: 767px)").matches;
    var bottom = !fixedEdges && room > 0 && window.scrollY > room / 2;
    root.classList.toggle("at-bottom", bottom);
    if (theme) theme.content = bottom ? "#2e3d32" : "#ffc1f1";
  }
  window.addEventListener("scroll", edgeColour, { passive: true });
  window.addEventListener("resize", edgeColour);
  edgeColour();
})();
