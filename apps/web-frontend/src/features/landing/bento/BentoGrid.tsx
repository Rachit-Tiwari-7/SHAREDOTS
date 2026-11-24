'use client';

import React from 'react';

const bentoHtml = `<section class="white-section">

    <!-- Differentiation Grid -->
    <div id="features" class="features-section reveal">
      <div class="section-header">
        <div class="tag-label">
          <span class="tag-indicator"></span>
          <span class="tag-text">Product</span>
        </div>
        <h2 class="section-heading">Why teams build on SLAB</h2>
        <p class="section-subtitle">Accurate, multimodal browser automation with self-learning intelligence.<br>Designed for developer velocity, with enterprise execution reliability in mind.</p>
      </div>
      <div class="wg-grid">
        <div class="wg-row">
          <div class="wg-card wg-card--languages wg-card--sm" data-bento-detail="languages">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Typography/IconTranslate.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Built for the live web, not just static HTML</span>
            </h3>
            <p class="wg-card__sub">
              Real-world websites rarely stay static. Your browser agent needs to handle SPA hydration, shadow DOMs, infinite scrolling, and dynamic state without breaking.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--accuracy wg-card--lg" data-bento-detail="accuracy">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconApiAggregate.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Reliability that compounds</span>
            </h3>
            <p class="wg-card__sub">
              Web execution is the foundation for everything downstream. Your research bots, CRM syncs, and automated booking workflows are only as reliable as this first layer.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
        <div class="wg-row">
          <div class="wg-card wg-card--audio wg-card--lg" data-bento-detail="audio-intelligence">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/People/IconBrain.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Self-learning trajectory loops</span>
            </h3>
            <p class="wg-card__sub">
              Every workflow execution carries useful signals. Automatically recover from unexpected popups, cache optimal navigation paths, and self-heal selectors without manual script updates.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--infra wg-card--sm" data-bento-detail="infrastructure">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Security/IconShieldCheck.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Enterprise-grade browser infrastructure</span>
            </h3>
            <p class="wg-card__sub">
              The best browser infrastructure is the one your team never has to think about. No capacity planning or manual proxy management, just reliable scale and anti-fingerprint execution.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
        <div class="wg-row wg-row--full">
          <div class="wg-card wg-card--integrations wg-card--full" data-bento-detail="integrations">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconApiConnection.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Ship in hours, not weeks</span>
            </h3>
            <p class="wg-card__sub">
              SLAB plugs into the tech stack your team already runs. Native Python and TypeScript SDKs mean less middleware and fewer moving parts to audit.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
        </div>
      </div>
    </div>

    <!-- Comparison -->
    <div class="comparison-section reveal">
      <div class="comparison-header">
        <div class="tag-label">
          <span class="tag-indicator"></span>
          <span class="tag-text">Comparison</span>
        </div>
        <h2 class="comparison-heading">See the difference, at a glance</h2>
        <p class="comparison-subtitle">Compare SLAB across key capabilities that actually matter in production.</p>
      </div>
      <div class="comparison-table-container" role="region" aria-label="Product comparison by feature and provider">
        <div class="comparison-gladia-focus">
          <div class="comparison-table-clip">
          <div class="comparison-table">
            <div class="table-row header">
              <div class="table-cell feature-col" role="columnheader" aria-label="Feature">
                <span class="header-text header-text--duo"><span class="ht-desktop">Feature</span><span class="ht-mob" aria-hidden="true"><img class="ct-feature-ico" src="/icons/Layout/IconLayoutColumn.svg" width="16" height="16" alt="" role="presentation" decoding="async" loading="lazy"></span></span>
              </div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" role="columnheader" aria-label="SLAB">
                <span class="header-text header-text--duo accent"><span class="ht-desktop">SLAB</span><span class="ht-mob" aria-hidden="true">SLAB</span></span>
              </div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" role="columnheader" aria-label="Hardcoded Scripts">
                <span class="header-text header-text--duo"><span class="ht-desktop">Hardcoded Scripts</span><span class="ht-mob" aria-hidden="true">Scripts</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Static Scrapers">
                <span class="header-text header-text--duo"><span class="ht-desktop">Static Scrapers</span><span class="ht-mob" aria-hidden="true">Scrapers</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Legacy RPA">
                <span class="header-text header-text--duo"><span class="ht-desktop">Legacy RPA</span><span class="ht-mob" aria-hidden="true">RPA</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Manual Tasks">
                <span class="header-text header-text--duo"><span class="ht-desktop">Manual Tasks</span><span class="ht-mob" aria-hidden="true">Manual</span></span>
              </div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Multi-step goal reasoning</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Visual + DOM perception</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Dynamic SPA &amp; React support</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="40%"><span class="ct-val-duo"><span class="ct-desktop">40%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">40%</span></span></span></div>
              <div class="table-cell" title="0%"><span class="ct-val-duo"><span class="ct-desktop">0%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">0%</span></span></span></div>
              <div class="table-cell" title="50%"><span class="ct-val-duo"><span class="ct-desktop">50%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">50%</span></span></span></div>
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Self-healing DOM selectors</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Trajectory memory cache</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Add-on ($)"><span class="ct-val-duo"><span class="ct-desktop">Add-on ($)</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--money" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Complex checkout &amp; booking</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="Brittle"><span class="ct-val-duo"><span class="ct-desktop">Brittle</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Limited"><span class="ct-val-duo"><span class="ct-desktop">Limited</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell" title="Manual hours"><span class="ct-val-duo"><span class="ct-desktop">Manual</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Anti-bot fingerprint masking</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Natural language goal input</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Execution replay &amp; live trace</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="Logs only"><span class="ct-val-duo"><span class="ct-desktop">Logs only</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Heavy VM"><span class="ct-val-duo"><span class="ct-desktop">Heavy VM</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Enterprise security &amp; isolation</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell cell-sm" title="SOC 2 Type II, GDPR, HIPAA, ISO 27001"><span class="ct-val-duo"><span class="ct-desktop">SOC 2 Type II, GDPR, HIPAA</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--shield" aria-hidden="true"></span></span></span></div>
              <div class="comparison-m-others" role="presentation">
                <div class="table-cell cell-sm" title="Self-managed"><span class="ct-val-duo"><span class="ct-desktop">Self-managed</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="No guarantees"><span class="ct-val-duo"><span class="ct-desktop">None</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--x" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="SOC 2"><span class="ct-val-duo"><span class="ct-desktop">SOC 2</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Manual audit"><span class="ct-val-duo"><span class="ct-desktop">Manual audit</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
              </div>
            </div>
            </div>
          </div>
          <div class="comparison-table-fade"></div>
        </div>
        </div>
        <button class="comparison-expand-btn" onclick="var c=this.closest('.comparison-table-container');c.classList.toggle('is-expanded');this.setAttribute('aria-expanded',c.classList.contains('is-expanded'))" aria-expanded="false" aria-label="Show all features">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 7.5l5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </button>
        <div class="comparison-benchmark-cta">
          <a href="#get-started" class="btn btn-primary btn-md comparison-benchmark-btn">
            <span class="btn-text-wrapper"><span class="btn-text">See our benchmarks&nbsp;›</span><span class="btn-text-clone">See our benchmarks&nbsp;›</span></span>
          </a>
        </div>
      </div>
    </div>

    <!-- CTA Strip -->
    <div class="cta-strip reveal" id="demo">
      <div class="cta-strip-text">
        <div class="cta-strip-sub">Ready to build with SLAB?</div>
        <div class="cta-strip-title">Start with 5,000 free execution credits. No expiry.</div>
      </div>
      <div class="cta-strip-buttons">
        <a href="#get-started" class="btn btn-primary btn-lg cta-strip-btn-accent">
          <span class="btn-text-wrapper"><span class="btn-text">Start building</span><span class="btn-text-clone">Start building</span></span>
        </a>
        <a href="#demo" class="btn btn-secondary btn-lg cta-strip-btn-outline">
          <span class="btn-text-wrapper"><span class="btn-text">Talk to sales</span><span class="btn-text-clone">Talk to sales</span></span>
        </a>
      </div>
    </div>
  </section>`;

export default function BentoGrid() {
  return (
    <div dangerouslySetInnerHTML={{ __html: bentoHtml }} />
  );
}
