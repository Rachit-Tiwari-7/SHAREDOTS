/* Hero headline A/B (PostHog flag `homepage-hero-headline`) + line-by-line blur-in.
   Waits for feature flags before revealing so variant B never flashes control copy.
   Headline split on <br>; sub uses static .hero-line spans from HTML. */
(function () {
  if (window.__heroSplitDone) return;
  var FLAG_KEY = 'homepage-hero-headline';
  var FLAG_TIMEOUT_MS = 1500;
  var HEADLINES = {
    control: "Pool idle compute across every<br>machine in your mesh",
    test: "Pool idle compute across every<br>machine in your mesh"
  };
  var headline = document.querySelector('.homepage-v3 .hero-headline') || document.querySelector('.hero-headline');
  var sub = document.querySelector('.homepage-v3 .hero-sub') || document.querySelector('.hero-sub');
  if (!headline || !sub || headline.getAttribute('data-react-hero') === '1') return;

  function resolveHeadlineHtml(variant) {
    return HEADLINES.control;
  }

  function splitHeadline(el) {
    var parts = el.innerHTML.split(/<br\s*\/?>/i)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    el.innerHTML = parts.map(function (p, i) {
      return '<span class="hero-line" style="--i:' + i + '">' + p + '</span>';
    }).join('');
  }

  function reveal(variant) {
    if (window.__heroSplitDone) return;
    window.__heroSplitDone = true;

    var resolved = variant === 'test' ? 'test' : 'control';
    headline.setAttribute('data-ab-variant', resolved);
    headline.innerHTML = resolveHeadlineHtml(resolved);
    splitHeadline(headline);
    headline.classList.add('is-split');
    sub.classList.add('is-split');
    requestAnimationFrame(function () {
      var lines = document.querySelectorAll(
        '.hero-headline .hero-line, .hero-sub .hero-line'
      );
      lines.forEach(function (l) { l.classList.add('is-in'); });
    });
  }

  function start() {
    var settled = false;
    function finish(variant) {
      if (settled) return;
      settled = true;
      reveal(variant);
    }

    if (!window.posthog || typeof posthog.onFeatureFlags !== 'function') {
      finish('control');
      return;
    }

    // Evaluate immediately if flags already loaded; otherwise wait.
    try {
      var current = posthog.getFeatureFlag(FLAG_KEY);
      if (current === 'control' || current === 'test') {
        finish(current);
        return;
      }
    } catch (_) { /* fall through */ }

    posthog.onFeatureFlags(function () {
      var v = 'control';
      try {
        v = posthog.getFeatureFlag(FLAG_KEY) || 'control';
      } catch (_) { /* keep control */ }
      finish(v);
    });

    setTimeout(function () { finish('control'); }, FLAG_TIMEOUT_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();

/* Hero counter — hours of audio transcribed */
(function () {
  var el = document.getElementById('heroCounter');
  if (!el) return;

  var raw = el.getAttribute('data-hours') || el.textContent;
  var hours = parseFloat(String(raw).replace(/,/g, ''), 10);
  if (!isFinite(hours) || hours <= 0) return;
  hours = Math.round(hours);
  el.textContent = hours.toLocaleString('en-US');
})();

/* Scroll reveal — reuse DS .reveal / .is-visible pattern.
   Elements inside the hero (logo-belt) are handled by a separate
   observer with a stricter trigger so they only fade in after a
   real scroll, never at page load even if partially in view. */
(function () {
const heroReveals = document.querySelectorAll('.hero-section .reveal');
const heroSkip = new Set(heroReveals);
const revealEls = Array.from(document.querySelectorAll('.reveal')).filter(el => !heroSkip.has(el));
function markVisible(el) {
  if (el && !el.classList.contains('is-visible')) {
    el.classList.add('is-visible');
  }
}
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      markVisible(e.target);
      revealObs.unobserve(e.target);
    }
  });
}, { threshold: 0.01, rootMargin: '120px 0px 120px 0px' });
revealEls.forEach(el => revealObs.observe(el));

function sweepVisibleReveals() {
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  revealEls.forEach(el => {
    if (el.classList.contains('is-visible')) return;
    const rect = el.getBoundingClientRect();
    if (rect.top <= vh + 120) {
      markVisible(el);
      try { revealObs.unobserve(el); } catch (_) { /* ignore */ }
    }
  });
}
sweepVisibleReveals();
window.addEventListener('scroll', sweepVisibleReveals, { passive: true });
window.addEventListener('hashchange', sweepVisibleReveals);

/* Hero reveals — desktop: wait for a small scroll so the fade feels tied
   to scrolling (not first paint). Mobile: show as soon as in view; on narrow
   viewports the band is often already visible at scrollY=0, and the old
   global scrollY check + IO meant is-visible could never be applied. */
if (heroReveals.length) {
  const mqlDesktop = window.matchMedia('(min-width: 769px)');
  function needsScrollNudge() {
    return mqlDesktop.matches;
  }
  const heroRevealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      if (needsScrollNudge() && window.scrollY < 40) return;
      e.target.classList.add('is-visible');
      heroRevealObs.unobserve(e.target);
    });
  }, { threshold: 0.4, rootMargin: '0px 0px -15% 0px' });
  let heroRevealScrollRaf = 0;
  function tryDesktopHeroRevealsAfterScroll() {
    if (heroRevealScrollRaf) return;
    heroRevealScrollRaf = requestAnimationFrame(function () {
      heroRevealScrollRaf = 0;
      if (!needsScrollNudge() || window.scrollY < 40) return;
      const vh = window.innerHeight;
      heroReveals.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) {
          el.classList.add('is-visible');
          try { heroRevealObs.unobserve(el); } catch (_) { /* already unobserved */ }
        }
      });
    });
  }
  heroReveals.forEach((el) => heroRevealObs.observe(el));
  window.addEventListener('scroll', tryDesktopHeroRevealsAfterScroll, { passive: true });
  tryDesktopHeroRevealsAfterScroll();
}
})();
/* ── Hero ambiance — mutable state read by canvas render ── */
window._heroAmb = {
  hR: 140, hG: 40, hB: 255,
  tR: 140, tG: 40, tB: 255,
  dotSpeed: 1, tDotSpeed: 1,
  angleOff: Math.PI / 4, tAngleOff: Math.PI / 4,
  dotAccum: 0, lastT: Date.now() / 1000
};

/* Stats Tabs — indicator + hero ambiance */
(function () {
  var root = document.getElementById('statsTabs');
  if (!root) return;

  var nav       = root.querySelector('.stats-tabs__nav');
  var tabs      = root.querySelectorAll('.stats-tabs__tab');
  var indicator = root.querySelector('.stats-tabs__indicator');
  var amb       = window._heroAmb;
  var MOODS = [
    { r: 140, g: 40,  b: 255, dotSpeed: 1,   angleOff: Math.PI / 4 },
    { r: 255, g: 120, b: 20,  dotSpeed: 2.5, angleOff: Math.PI / 4 + 0.35 },
    { r: 20,  g: 140, b: 255, dotSpeed: 2.0, angleOff: Math.PI / 4 + 0.7 }
  ];

  function activate(idx) {
    tabs.forEach(function (t, i) { t.classList.toggle('is-active', i === idx); });
    schedulePositionIndicator(idx);
    applyMood(idx);
  }

  function applyMood(idx) {
    var m = MOODS[idx];
    if (!m) return;
    amb.tR = m.r; amb.tG = m.g; amb.tB = m.b;
    amb.tDotSpeed = m.dotSpeed;
    amb.tAngleOff = m.angleOff;
  }

  function positionIndicator(idx) {
    var tab = tabs[idx];
    if (!tab || !indicator) return;
    var navRect = nav.getBoundingClientRect();
    var tabRect = tab.getBoundingClientRect();
    indicator.style.width     = tabRect.width + 'px';
    indicator.style.transform = 'translateX(' + (tabRect.left - navRect.left) + 'px)';
  }

  var indicatorRaf = 0;
  function schedulePositionIndicator(idx) {
    if (indicatorRaf) cancelAnimationFrame(indicatorRaf);
    indicatorRaf = requestAnimationFrame(function () {
      indicatorRaf = 0;
      positionIndicator(idx);
    });
  }

  /* --- Auto-rotate driven by canvas spin step --- */
  var current = 0;
  var paused = false;

  function restartReveal() {
    tabs.forEach(function (tab) {
      var reveal = tab.querySelector('.stats-tabs__value-reveal');
      if (!reveal) return;
      reveal.classList.remove('is-paused');
      reveal.style.animation = 'none';
      requestAnimationFrame(function () {
        reveal.style.animation = '';
      });
    });
  }

  function pauseReveal() {
    tabs.forEach(function (tab) {
      var reveal = tab.querySelector('.stats-tabs__value-reveal');
      if (reveal) reveal.classList.add('is-paused');
    });
  }

  window._onSpinStep = function () {
    if (paused) return;
    current = (current + 1) % tabs.length;
    activate(current);
    restartReveal();
  };

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      current = i;
      activate(i);
      restartReveal();
    });
    tab.addEventListener('mouseenter', function () { schedulePositionIndicator(i); });
  });

  nav.addEventListener('mouseenter', function () {
    paused = true;
    pauseReveal();
  });
  nav.addEventListener('mouseleave', function () {
    paused = false;
    var a = root.querySelector('.stats-tabs__tab.is-active');
    if (a) schedulePositionIndicator(parseInt(a.dataset.tab));
    restartReveal();
  });

  schedulePositionIndicator(0);
  activate(0);
  restartReveal();
})();

/* Hero canvas — defer until fonts + idle so LCP (headline) paints first */
(function () {
  function loadHeroCanvas() {
    if (window.__heroCanvasLoaded) return;
    window.__heroCanvasLoaded = true;
    var s = document.createElement('script');
    s.src = '/js/hero-canvas.js';
    s.async = true;
    document.body.appendChild(s);
  }

  function scheduleHeroCanvas() {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(loadHeroCanvas, { timeout: 3000 });
    } else {
      setTimeout(loadHeroCanvas, 200);
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleHeroCanvas).catch(scheduleHeroCanvas);
  } else if (document.readyState === 'complete') {
    scheduleHeroCanvas();
  } else {
    window.addEventListener('load', scheduleHeroCanvas, { once: true });
  }
})();
