// Webflow footer injection — DISABLED for code-footer cutover.
// Code footer (components/footer.html) is the production footer.
// Add ?wf-nav=1 to force-enable Webflow footer for emergency parity testing only.

(function () {
  const isTestMode = new URLSearchParams(window.location.search).get('wf-nav') === '1';
  if (!isTestMode) return;

  const isProduction = window.location.hostname === 'gladia.io' || window.location.hostname === 'www.gladia.io';
  if (!isProduction && !isTestMode) return;

  let dompurifyPromise;

  function ensureDOMPurify() {
    if (typeof DOMPurify !== 'undefined') return Promise.resolve();
    if (!dompurifyPromise) {
      dompurifyPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/js/vendor/dompurify.min.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('DOMPurify failed to load'));
        document.head.appendChild(script);
      });
    }
    return dompurifyPromise;
  }

  // Hide the built-in footer immediately — don't wait for fetch
  function hideBuiltinFooter() {
    const footer = document.querySelector('footer.footer');
    if (footer) footer.style.display = 'none';
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hideBuiltinFooter);
  } else {
    hideBuiltinFooter();
  }

  async function loadWebflowFooter() {
    try {
      await ensureDOMPurify();
      console.log('[webflow-footer] fetching /api/gladia-footer...');
      const res = await fetch('/api/gladia-footer');
      if (!res.ok) { console.warn('[webflow-footer] API error:', res.status); return; }
      const { html, css = '', error } = await res.json();
      if (error) { console.warn('[webflow-footer] API returned error:', error); return; }
      if (!html) { console.warn('[webflow-footer] No HTML returned'); return; }
      console.log('[webflow-footer] footer HTML received, css:', css.length, 'chars');

      // Shadow DOM host — block element, full-width, appended after built-in footer
      const host = document.createElement('div');
      host.id = 'wf-footer-host';
      host.style.cssText = 'display:block;width:100%;';

      // Insert right after the built-in footer (or at end of body)
      const builtinFooter = document.querySelector('footer.footer');
      if (builtinFooter && builtinFooter.parentNode) {
        builtinFooter.parentNode.insertBefore(host, builtinFooter.nextSibling);
      } else {
        document.body.appendChild(host);
      }

      const shadow = host.attachShadow({ mode: 'open' });

      // All CSS inlined — fully isolated from the page design system
      // :root → :host: shadow DOM has no document root, CSS vars must be scoped to :host
      const shadowCss = css.replace(/:root\b/g, ':host');
      // Security: sanitize Webflow HTML with DOMPurify before injection
      const safeHtml = DOMPurify.sanitize(html, { FORCE_BODY: true, ADD_ATTR: ['style', 'class', 'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'loading'] });
      // Use DOMParser instead of innerHTML to avoid shadow root XSS (Snyk CWE-79)
      const styleEl = document.createElement('style');
      styleEl.textContent = shadowCss;
      shadow.appendChild(styleEl);
      const parser = new DOMParser();
      const doc = parser.parseFromString(safeHtml, 'text/html');
      const frag = document.createDocumentFragment();
      Array.from(doc.body.childNodes).forEach(n => frag.appendChild(document.importNode(n, true)));
      shadow.appendChild(frag);
      console.log('[webflow-footer] Shadow DOM injected');
    } catch (e) {
      console.warn('[webflow-footer] Failed to load:', e.message);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadWebflowFooter);
  } else {
    loadWebflowFooter();
  }
})();
