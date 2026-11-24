/**
 * Explicit marketing conversion events for PostHog + GTM dataLayer.
 * Complements (does not replace) existing GTM tags such as gated_content_request / sign_up_click.
 */
(function () {
  if (window.__gladiaConversionTracking) return;
  window.__gladiaConversionTracking = true;

  var SIGNUP_HOST = 'app.gladia.io';
  var SIGNUP_PATH = '/signup';

  function pageContext() {
    var meta = document.querySelector('meta[name="gladia-page"]');
    return {
      page_path: window.location.pathname,
      page_url: window.location.href,
      page_title: document.title,
      gladia_page: meta ? meta.getAttribute('content') || '' : ''
    };
  }

  function pushDataLayer(eventName, props) {
    try {
      window.dataLayer = window.dataLayer || [];
      var payload = { event: eventName };
      if (props) {
        Object.keys(props).forEach(function (key) {
          if (props[key] !== undefined && props[key] !== null && props[key] !== '') {
            payload[key] = props[key];
          }
        });
      }
      window.dataLayer.push(payload);
    } catch (err) {}
  }

  function capturePostHog(eventName, props) {
    try {
      if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture(eventName, props || {});
      }
    } catch (err) {}
  }

  /**
   * @param {string} eventName PostHog event name
   * @param {object} [props]
   * @param {{ gtmEvent?: string }} [opts] optional alternate dataLayer event name
   */
  function track(eventName, props, opts) {
    var payload = Object.assign({}, pageContext(), props || {});
    capturePostHog(eventName, payload);
    pushDataLayer((opts && opts.gtmEvent) || eventName, payload);
  }

  window.gladiaTrack = track;

  function isSignupHref(href) {
    if (!href) return false;
    try {
      var url = new URL(href, window.location.origin);
      return url.hostname === SIGNUP_HOST && url.pathname.indexOf(SIGNUP_PATH) === 0;
    } catch (err) {
      return /app\.gladia\.io\/signup/i.test(String(href));
    }
  }

  function ctaLabel(el) {
    if (!el) return '';
    var attr = el.getAttribute('data-ph-cta');
    if (attr) return attr;
    if (el.classList.contains('nb-cta-signup')) return 'navbar-signup';
    if (el.classList.contains('nb-callout')) return 'navbar-callout-signup';
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 80) : 'signup';
  }

  document.addEventListener(
    'click',
    function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var link = target.closest('a[href]');
      if (!link) return;
      var href = link.getAttribute('href') || '';
      if (!isSignupHref(href)) return;

      track(
        'signup_cta_click',
        {
          cta_label: ctaLabel(link),
          cta_href: href,
          cta_location: link.className || ''
        },
        { gtmEvent: 'sign_up_click' }
      );
    },
    true
  );
})();
