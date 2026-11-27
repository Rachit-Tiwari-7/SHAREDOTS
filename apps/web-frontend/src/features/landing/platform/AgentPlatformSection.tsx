'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { APP_ROUTES } from '@/lib/routes';

export default function AgentPlatformSection() {
  const [askInput, setAskInput] = useState('');
  
  const canvas1Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas2Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas4Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas6Ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId: number;

    const setupCanvas = (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return null;
      const parent = canvas.parentElement;
      if (!parent) return null;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth || parent.offsetWidth || 400;
      const h = parent.clientHeight || parent.offsetHeight || 300;
      
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    };

    let c1: { ctx: CanvasRenderingContext2D; w: number; h: number } | null = null;
    let c2: { ctx: CanvasRenderingContext2D; w: number; h: number } | null = null;
    let c4: { ctx: CanvasRenderingContext2D; w: number; h: number } | null = null;
    let c6: { ctx: CanvasRenderingContext2D; w: number; h: number } | null = null;

    const updateSizes = () => {
      c1 = setupCanvas(canvas1Ref.current);
      c2 = setupCanvas(canvas2Ref.current);
      c4 = setupCanvas(canvas4Ref.current);
      c6 = setupCanvas(canvas6Ref.current);
    };

    updateSizes();

    // ResizeObserver on all canvas parents
    const ro = new ResizeObserver(() => {
      updateSizes();
    });

    if (canvas1Ref.current?.parentElement) ro.observe(canvas1Ref.current.parentElement);
    if (canvas2Ref.current?.parentElement) ro.observe(canvas2Ref.current.parentElement);
    if (canvas4Ref.current?.parentElement) ro.observe(canvas4Ref.current.parentElement);
    if (canvas6Ref.current?.parentElement) ro.observe(canvas6Ref.current.parentElement);

    window.addEventListener('resize', updateSizes);

    const render = (time: number) => {
      const t = time * 0.0012;

      // ── Card 1: Multi-ribbon flowing waves ──
      if (c1 && c1.w > 0 && c1.h > 0) {
        const { ctx, w, h } = c1;
        ctx.clearRect(0, 0, w, h);
        
        const waveCount = 7;
        for (let i = 0; i < waveCount; i++) {
          ctx.beginPath();
          const baseOffset = (i - 3) * 11;
          const speed = 0.9 + i * 0.12;
          const alpha = 0.25 + (i === 3 ? 0.65 : 0.22);
          
          const grad = ctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0, 'rgba(148, 122, 252, 0.08)');
          grad.addColorStop(0.35, 'rgba(196, 181, 253, ' + alpha + ')');
          grad.addColorStop(0.7, 'rgba(168, 85, 247, ' + (alpha * 0.85) + ')');
          grad.addColorStop(1, 'rgba(148, 122, 252, 0.08)');
          
          ctx.strokeStyle = grad;
          ctx.lineWidth = i === 3 ? 1.7 : 1.1;

          for (let x = -10; x <= w + 10; x += 5) {
            const normX = x / w;
            const y = h * 0.5 + baseOffset +
              Math.sin(normX * 3.4 - t * speed + i * 0.4) * 32 +
              Math.sin(normX * 6.8 + t * (speed * 0.5) + i * 0.2) * 16 +
              Math.cos(normX * 1.8 - t * 0.7) * 20;
            
            if (x === -10) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // ── Card 2: Sweeping curved trajectory beam + moving tracer dot ──
      if (c2 && c2.w > 0 && c2.h > 0) {
        const { ctx, w, h } = c2;
        ctx.clearRect(0, 0, w, h);

        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, 'rgba(148, 122, 252, 0.25)');
        grad.addColorStop(0.5, 'rgba(196, 181, 253, 0.85)');
        grad.addColorStop(1, 'rgba(168, 85, 247, 0.15)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        const p0 = { x: -20, y: h * 0.12 };
        const p1 = { x: w * 0.35 + Math.sin(t * 1.2) * 16, y: h * 0.45 + Math.cos(t * 0.9) * 12 };
        const p2 = { x: w * 0.65, y: h * 0.72 };
        const p3 = { x: w + 20, y: h * 0.96 };

        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.stroke();

        // Secondary shadow wave
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(148, 122, 252, 0.25)';
        ctx.lineWidth = 1;
        ctx.moveTo(p0.x - 10, p0.y + 14);
        ctx.bezierCurveTo(p1.x - 10, p1.y + 14, p2.x - 10, p2.y + 14, p3.x - 10, p3.y + 14);
        ctx.stroke();

        // Tracer energy particle
        const prog = (t * 0.32) % 1;
        const u = 1 - prog;
        const tx = u*u*u*p0.x + 3*u*u*prog*p1.x + 3*u*prog*prog*p2.x + prog*prog*prog*p3.x;
        const ty = u*u*u*p0.y + 3*u*u*prog*p1.y + 3*u*prog*prog*p2.y + prog*prog*prog*p3.y;

        ctx.beginPath();
        ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#c4b5fd';
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#947afc';
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // ── Card 4: Horizontal connector wave + energy pulse ──
      if (c4 && c4.w > 0 && c4.h > 0) {
        const { ctx, w, h } = c4;
        ctx.clearRect(0, 0, w, h);

        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(148, 122, 252, 0.15)');
        grad.addColorStop(0.5, 'rgba(196, 181, 253, 0.85)');
        grad.addColorStop(1, 'rgba(148, 122, 252, 0.15)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.3;

        ctx.beginPath();
        for (let x = -10; x <= w + 10; x += 4) {
          const normX = x / w;
          const y = h * 0.5 + Math.sin(normX * 4.5 + t * 2.2) * 16 + Math.cos(normX * 2 - t) * 8;
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Second wave
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.lineWidth = 1;
        for (let x = -10; x <= w + 10; x += 4) {
          const normX = x / w;
          const y = h * 0.5 + 8 + Math.sin(normX * 4.5 + t * 2.2 + 0.5) * 14 + Math.cos(normX * 2 - t) * 6;
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // ── Card 6: Panoramic expansive multi-frequency wave ribbons ──
      if (c6 && c6.w > 0 && c6.h > 0) {
        const { ctx, w, h } = c6;
        ctx.clearRect(0, 0, w, h);

        const waveCount = 6;
        for (let i = 0; i < waveCount; i++) {
          ctx.beginPath();
          const baseOffset = (i - 2.5) * 16;
          const speed = 0.75 + i * 0.15;
          const alpha = 0.22 + (i === 2 ? 0.58 : 0.2);

          const grad = ctx.createLinearGradient(0, 0, w, 0);
          grad.addColorStop(0, 'rgba(148, 122, 252, 0.15)');
          grad.addColorStop(0.35, 'rgba(196, 181, 253, ' + alpha + ')');
          grad.addColorStop(0.75, 'rgba(168, 85, 247, ' + (alpha * 0.9) + ')');
          grad.addColorStop(1, 'rgba(148, 122, 252, 0.15)');

          ctx.strokeStyle = grad;
          ctx.lineWidth = i === 2 ? 1.6 : 1.1;

          for (let x = -10; x <= w + 10; x += 6) {
            const normX = x / w;
            const y = h * 0.52 + baseOffset +
              Math.sin(normX * 2.8 - t * speed + i * 0.5) * 48 +
              Math.sin(normX * 5.5 + t * (speed * 0.6)) * 24 +
              Math.cos(normX * 1.6 - t * 0.5) * 32;

            if (x === -10) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSizes);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <section className="platform-section" id="platform" aria-label="Sharedots Distributed Compute Platform">
      <div className="platform-container">
        
        {/* Section Header */}
        <div className="platform-header">
          <div className="platform-title-wrap">
            <span className="platform-accent-bar" aria-hidden="true"></span>
            <div>
              <h2 className="platform-heading">
                One control plane for every node.
                <span className="platform-heading-sub">Compute, telemetry, and remote access in sync.</span>
              </h2>
            </div>
          </div>
          
          <div>
            <Link href={APP_ROUTES.signup} className="platform-cta-btn">
              <span>Get started</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="platform-grid">

          {/* ── CARD 1: CLI, TUI & SDK native (Wide, 2 cols) ── */}
          <div className="platform-card card-span-2">
            
            {/* Animated Canvas Waves */}
            <div className="card-canvas-bg">
              <canvas ref={canvas1Ref} aria-hidden="true" />
            </div>

            {/* Central Interactive Pill UI */}
            <div style={{ margin: 'auto 0', padding: '36px 0', position: 'relative', zIndex: 5 }}>
              <div className="ask-ai-pill">
                <div className="ask-ai-left">
                  <svg className="ask-ai-sparkle" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L14.2 8.3L20.5 10.5L14.2 12.7L12 19L9.8 12.7L3.5 10.5L9.8 8.3L12 2Z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="sharedots run monte_carlo.py --partitions 4"
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                    className="ask-ai-input"
                  />
                </div>
                <button type="button" aria-label="Run command" className="ask-ai-btn">
                  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">CLI, TUI &amp; SDK native</h3>
            </div>
          </div>


          {/* ── CARD 2: Live node telemetry & scheduling (1 col) ── */}
          <div className="platform-card card-span-1">
            
            {/* Animated Canvas Waves */}
            <div className="card-canvas-bg">
              <canvas ref={canvas2Ref} aria-hidden="true" />
            </div>

            {/* Context Pills Stack */}
            <div className="context-pills-wrap">
              <div className="context-pill">
                <div className="pill-dot-ring">
                  <div className="pill-dot"></div>
                </div>
                <div className="pill-bars">
                  <div className="pill-bar-1"></div>
                  <div className="pill-bar-2"></div>
                </div>
              </div>

              <div className="context-pill">
                <div className="pill-dot-ring is-violet">
                  <div className="pill-dot is-violet"></div>
                </div>
                <div className="pill-bars">
                  <div className="pill-bar-1" style={{ width: '92%', background: 'rgba(196,181,253,0.4)' }}></div>
                  <div className="pill-bar-2" style={{ width: '65%', background: 'rgba(196,181,253,0.25)' }}></div>
                </div>
              </div>

              <div className="context-pill">
                <div className="pill-dot-ring">
                  <div className="pill-dot"></div>
                </div>
                <div className="pill-bars">
                  <div className="pill-bar-1" style={{ width: '75%' }}></div>
                  <div className="pill-bar-2" style={{ width: '40%' }}></div>
                </div>
              </div>
            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">Live node telemetry &amp; scheduling</h3>
            </div>
          </div>


          {/* ── CARD 3: Scoped room secrets & guards (1 col) ── */}
          <div className="platform-card card-span-1">
            
            {/* Access Permission Rows */}
            <div className="access-rows-wrap">
              
              {/* Row 1: Worker (Dimmed) */}
              <div className="access-row">
                <div className="access-user">
                  <div className="access-avatar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ width: '64px', height: '8px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px' }}></div>
                    <div style={{ width: '40px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}></div>
                  </div>
                </div>
                <span className="access-badge">
                  <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#737373' }}></span> Worker
                </span>
              </div>

              {/* Row 2: Coordinator (Active Highlight) */}
              <div className="access-row is-admin">
                <div className="access-user">
                  <div className="access-avatar is-admin">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ width: '78px', height: '9px', background: 'rgba(255,255,255,0.4)', borderRadius: '4px' }}></div>
                    <div style={{ width: '48px', height: '6px', background: 'rgba(196,181,253,0.4)', borderRadius: '4px' }}></div>
                  </div>
                </div>
                <span className="access-badge is-admin">
                  <span className="badge-dot-violet"></span> Coordinator
                </span>
              </div>

              {/* Row 3: Observer (Dimmed) */}
              <div className="access-row">
                <div className="access-user">
                  <div className="access-avatar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ width: '56px', height: '8px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px' }}></div>
                    <div style={{ width: '32px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}></div>
                  </div>
                </div>
                <span className="access-badge">
                  <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#737373' }}></span> Observer
                </span>
              </div>

            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">Scoped room secrets &amp; guards</h3>
            </div>
          </div>


          {/* ── CARD 4: Python, WASM & OCI engines (1 col) ── */}
          <div className="platform-card card-span-1">
            
            {/* Animated Canvas Waves */}
            <div className="card-canvas-bg">
              <canvas ref={canvas4Ref} aria-hidden="true" />
            </div>

            {/* Connected Runtime Badges */}
            <div className="systems-icons-wrap">
              
              {/* Python Runtime */}
              <div className="system-badge">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="#ea580c">
                  <path d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z" />
                </svg>
              </div>

              {/* Central Coordinator Cube */}
              <div className="system-badge is-center">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>

              {/* Wasmtime / OCI */}
              <div className="system-badge">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="#a78bfa">
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14.93V14a1 1 0 0 0-2 0v2.93A8 8 0 0 1 4.07 13H7a1 1 0 0 0 0-2H4.07A8 8 0 0 1 11 4.07V7a1 1 0 0 0 2 0V4.07A8 8 0 0 1 19.93 11H17a1 1 0 0 0 0 2h2.93A8 8 0 0 1 13 16.93z" />
                </svg>
              </div>

            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">Python, WASM &amp; OCI engines</h3>
            </div>
          </div>


          {/* ── CARD 5: Parallel sharded execution (1 col) ── */}
          <div className="platform-card card-span-1">
            
            {/* Editor Workspace with Multiplayer Cursors */}
            <div className="ide-window">
              
              {/* Tab Bar */}
              <div className="ide-tabs">
                <span className="ide-tab is-active">
                  <span style={{ display: 'inline-block', width: '4px', height: '4px', borderRadius: '50%', background: '#c4b5fd', marginRight: '4px' }}></span> remote.py
                </span>
                <span style={{ padding: '2px 6px' }}>job.json</span>
                <span style={{ padding: '2px 6px' }}>WASM</span>
                <span style={{ padding: '2px 6px' }}>OCI</span>
              </div>

              {/* Code Body Area with Floating Badges */}
              <div className="ide-code-lines">
                <div className="code-line" style={{ width: '75%' }}></div>
                <div className="code-line" style={{ width: '50%' }}></div>
                <div className="code-line" style={{ width: '65%' }}></div>
                <div className="code-line" style={{ width: '35%' }}></div>

                {/* Floating Cursor 1: Worker 01 (Purple) */}
                <div className="cursor-badge cursor-purple">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="#d8b4fe" style={{ transform: 'rotate(-45deg)' }}>
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                  <span>Worker 01</span>
                </div>

                {/* Floating Cursor 2: Worker 02 (Cyan) */}
                <div className="cursor-badge cursor-cyan">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="#67e8f9" style={{ transform: 'rotate(-45deg)' }}>
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                  <span>Worker 02</span>
                </div>

                {/* Floating Cursor 3: Coordinator (Amber) */}
                <div className="cursor-badge cursor-amber">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="#fde68a" style={{ transform: 'rotate(-45deg)' }}>
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                  <span>Coordinator</span>
                </div>

              </div>
            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">Parallel sharded execution</h3>
            </div>
          </div>


          {/* ── CARD 6: Observe every worker in real time (Full Width) ── */}
          <div className="platform-card card-span-3">
            
            {/* Animated Canvas Waves */}
            <div className="card-canvas-bg">
              <canvas ref={canvas6Ref} aria-hidden="true" />
            </div>

            {/* Central Dashboard / Workspace UI Window */}
            <div style={{ margin: 'auto 0', position: 'relative', zIndex: 5, padding: '24px 0' }}>
              <div className="dash-window">
                
                {/* Dashboard Navigation Bar */}
                <div className="dash-nav">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="dash-dots">
                      <div className="dash-dot dot-red"></div>
                      <div className="dash-dot dot-yellow"></div>
                      <div className="dash-dot dot-green"></div>
                    </div>
                    <span style={{ marginLeft: '8px', fontSize: '12px', fontFamily: 'Geist Mono, monospace', color: '#a3a3a3' }}>
                      mesh / sharedots-coordinator
                    </span>
                  </div>
                  <div className="dash-search-bar">
                    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>Filter workers, rooms, jobs &amp; artifacts...</span>
                  </div>
                </div>

                {/* Dashboard Main Viewport Panels */}
                <div className="dash-panels">
                  
                  {/* Panel 1 */}
                  <div className="dash-panel">
                    <div className="panel-header">
                      <span>Artifact Data Plane</span>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#c4b5fd', boxShadow: '0 0 6px #947afc' }}></span>
                    </div>
                    <div style={{ width: '100%', height: '7px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px', marginTop: '4px' }}></div>
                    <div style={{ width: '70%', height: '7px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}></div>
                  </div>

                  {/* Panel 2 (Active) */}
                  <div className="dash-panel is-active">
                    <div className="panel-header">
                      <span>MsgPack Control</span>
                      <span style={{ fontSize: '9px', fontFamily: 'Geist Mono, monospace', background: 'rgba(148,122,252,0.2)', color: '#c4b5fd', padding: '2px 6px', borderRadius: '4px' }}>
                        &le; 256 KB
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '7px', background: 'rgba(196,181,253,0.35)', borderRadius: '4px', marginTop: '4px' }}></div>
                    <div style={{ width: '55%', height: '7px', background: 'rgba(196,181,253,0.2)', borderRadius: '4px' }}></div>
                  </div>

                  {/* Panel 3 */}
                  <div className="dash-panel">
                    <div className="panel-header">
                      <span>Host Guardrails</span>
                      <span style={{ fontSize: '9px', fontFamily: 'Geist Mono, monospace', color: '#737373' }}>HMAC-SHA256</span>
                    </div>
                    <div style={{ width: '85%', height: '7px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px', marginTop: '4px' }}></div>
                    <div style={{ width: '60%', height: '7px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px' }}></div>
                  </div>

                </div>

              </div>
            </div>

            {/* Bottom Card Title */}
            <div>
              <h3 className="platform-card-title">Observe every worker in real time</h3>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
