'use client';

import React from 'react';
import { APP_ROUTES } from '@/lib/routes';

const bentoHtml = `<section class="white-section">

    <!-- Differentiation Grid -->
    <div id="features" class="features-section reveal">
      <div class="section-header">
        <div class="tag-label">
          <span class="tag-indicator"></span>
          <span class="tag-text">Platform</span>
        </div>
        <h2 class="section-heading">Why teams build on Sharedots</h2>
        <p class="section-subtitle">Turn heterogeneous machines into a fault-tolerant compute mesh.<br>Built with Rust, TypeScript, and Python for low-latency orchestration and zero-hassle scaling.</p>
      </div>
      <div class="wg-grid">
        <div class="wg-row">
          <div class="wg-card wg-card--languages wg-card--sm" data-bento-detail="languages">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Typography/IconTranslate.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Multi-runtime execution out of the box</span>
            </h3>
            <p class="wg-card__sub">
              Run Python/NumPy closures via cloudpickle, fuel-metered Wasmtime WASI modules, or OCI containers across Windows, Linux, and macOS workers.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--accuracy wg-card--lg" data-bento-detail="accuracy">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Code/IconApiAggregate.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Fault tolerance that recovers automatically</span>
            </h3>
            <p class="wg-card__sub">
              15-second heartbeat watchdogs, atomic resource reservations, and automatic task re-queuing on worker SIGKILL keep distributed batches running even when nodes drop.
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
              <span>Chunked artifact plane &amp; SHA-256 cache</span>
            </h3>
            <p class="wg-card__sub">
              Large tensors and datasets stream over chunked HTTP with Range resume instead of clogging WebSockets. Content-addressed LRU disk caching makes repeated runs instant.
            </p>
            <button type="button" class="wg-expand" aria-label="Expand"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M9.5 2H14v4.5M6.5 14H2v-4.5M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>
          </div>
          <div class="wg-card wg-card--infra wg-card--sm" data-bento-detail="infrastructure">
            <h3 class="wg-card__title">
              <span class="wg-title-chip" aria-hidden="true">
                <img src="/icons/Security/IconShieldCheck.svg" alt="" role="presentation" decoding="async" loading="lazy">
              </span>
              <span>Strict host resource guards</span>
            </h3>
            <p class="wg-card__sub">
              Contribute idle compute safely on shared workstations. Enforce --cpu-limit, --memory-limit, and --cache-max-mb with scrubbed subprocess environments.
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
              <span>One mesh, from CLI to 60fps Remote-Dots</span>
            </h3>
            <p class="wg-card__sub">
              Orchestrate jobs via the Python @remote or TypeScript SDK, inspect live topology in the Ink TUI or Next.js Dashboard, and control hosts remotely with Remote-Dots.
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
        <p class="comparison-subtitle">Compare Sharedots across key capabilities for distributed compute and remote mesh workflows.</p>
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
              <div class="table-cell" role="columnheader" aria-label="Sharedots">
                <span class="header-text header-text--duo accent"><span class="ht-desktop">Sharedots</span><span class="ht-mob" aria-hidden="true">Sharedots</span></span>
              </div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" role="columnheader" aria-label="Manual SSH">
                <span class="header-text header-text--duo"><span class="ht-desktop">Manual SSH</span><span class="ht-mob" aria-hidden="true">SSH</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Cloud VMs">
                <span class="header-text header-text--duo"><span class="ht-desktop">Cloud VMs</span><span class="ht-mob" aria-hidden="true">Cloud</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Legacy Queues">
                <span class="header-text header-text--duo"><span class="ht-desktop">Legacy Queues</span><span class="ht-mob" aria-hidden="true">Queues</span></span>
              </div>
              <div class="table-cell" role="columnheader" aria-label="Single Host">
                <span class="header-text header-text--duo"><span class="ht-desktop">Single Host</span><span class="ht-mob" aria-hidden="true">Local</span></span>
              </div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">1-command QR &amp; invite join</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Rust daemon + resource guards</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Python @remote + WASM + OCI</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="40%"><span class="ct-val-duo"><span class="ct-desktop">40%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">40%</span></span></span></div>
              <div class="table-cell" title="50%"><span class="ct-val-duo"><span class="ct-desktop">50%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">50%</span></span></span></div>
              <div class="table-cell" title="30%"><span class="ct-val-duo"><span class="ct-desktop">30%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">30%</span></span></span></div>
              <div class="table-cell" title="100%"><span class="ct-val-duo"><span class="ct-desktop">100%</span><span class="ct-mob" aria-hidden="true"><span class="ct-mob-nums">100%</span></span></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Binary MsgPack WebSocket plane</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">SHA-256 LRU artifact cache</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Paid storage ($)"><span class="ct-val-duo"><span class="ct-desktop">Paid ($)</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--money" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Automatic SIGKILL task recovery</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell" title="Included (bundled)"><span class="ct-val-duo"><span class="ct-desktop">Included</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="Manual"><span class="ct-val-duo"><span class="ct-desktop">Manual</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell" title="Limited"><span class="ct-val-duo"><span class="ct-desktop">Limited</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">60fps P2P Remote-Dots access</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Ink TUI + Live Web Dashboard</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Row-block .npy matrix merging</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell"><span class="cell-icon cell-icon-check ct-ico-ds ct-ico-ds--check" role="img" aria-label="Yes"></span></div>
                          <div class="comparison-m-others" role="presentation">
              <div class="table-cell" title="DIY scripts"><span class="ct-val-duo"><span class="ct-desktop">DIY scripts</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
              <div class="table-cell"><span class="cell-icon cell-icon-x ct-ico-ds ct-ico-ds--x" role="img" aria-label="No"></span></div>
                        </div>
</div>
            </div>
            <div class="table-row">
              <div class="table-cell feature-col"><span class="feature-name">Zero-trust signing &amp; isolation</span></div>
            <div class="comparison-m-vendors" role="presentation">
              <div class="table-cell cell-sm" title="HMAC-SHA256, WASI, RLIMIT_AS"><span class="ct-val-duo"><span class="ct-desktop">HMAC-SHA256, WASI, RLIMIT</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--shield" aria-hidden="true"></span></span></span></div>
              <div class="comparison-m-others" role="presentation">
                <div class="table-cell cell-sm" title="Self-managed"><span class="ct-val-duo"><span class="ct-desktop">Self-managed</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Cloud IAM"><span class="ct-val-duo"><span class="ct-desktop">Cloud IAM</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--check" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Unconfined"><span class="ct-val-duo"><span class="ct-desktop">Unconfined</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--x" aria-hidden="true"></span></span></span></div>
                <div class="table-cell cell-sm" title="Host OS"><span class="ct-val-duo"><span class="ct-desktop">Host OS</span><span class="ct-mob" aria-hidden="true"><span class="ct-ico ct-ico-ds ct-ico-ds--warn" aria-hidden="true"></span></span></span></div>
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
          <a href="#download" class="btn btn-primary btn-md comparison-benchmark-btn">
            <span class="btn-text-wrapper"><span class="btn-text">Download Remote-Dots&nbsp;›</span><span class="btn-text-clone">Download Remote-Dots&nbsp;›</span></span>
          </a>
        </div>
      </div>
    </div>

    <!-- CTA Strip -->
    <div class="cta-strip reveal" id="demo">
      <div class="cta-strip-text">
        <div class="cta-strip-sub">Ready to pool compute with Sharedots?</div>
        <div class="cta-strip-title">Spin up a Coordinator, join your nodes, and run your first job in 60 seconds.</div>
      </div>
      <div class="cta-strip-buttons">
        <a href="${APP_ROUTES.signup}" class="btn btn-primary btn-lg cta-strip-btn-accent">
          <span class="btn-text-wrapper"><span class="btn-text">Start building</span><span class="btn-text-clone">Start building</span></span>
        </a>
        <a href="${APP_ROUTES.dashboard}" class="btn btn-secondary btn-lg cta-strip-btn-outline">
          <span class="btn-text-wrapper"><span class="btn-text">Open Dashboard</span><span class="btn-text-clone">Open Dashboard</span></span>
        </a>
      </div>
    </div>
  </section>`;

export default function BentoGrid() {
  return (
    <div dangerouslySetInnerHTML={{ __html: bentoHtml }} />
  );
}
