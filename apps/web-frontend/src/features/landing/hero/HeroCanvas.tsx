'use client';

import React, { useEffect, useRef } from 'react';

interface HeroCanvasProps {
  currentRgb?: { r: number; g: number; b: number };
}

export default function HeroCanvas({ currentRgb = { r: 140, g: 40, b: 255 } }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rgbRef = useRef(currentRgb);

  useEffect(() => {
    rgbRef.current = currentRgb;
  }, [currentRgb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let angle = 0;
    let curR = 140, curG = 40, curB = 255;

    const render = () => {
      // Lerp colors toward target
      curR += (rgbRef.current.r - curR) * 0.05;
      curG += (rgbRef.current.g - curG) * 0.05;
      curB += (rgbRef.current.b - curB) * 0.05;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.55;

      // Radial background glow
      const bgGrad = ctx.createRadialGradient(cx, cy, 50, cx, cy, Math.max(width, height) * 0.7);
      bgGrad.addColorStop(0, `rgba(${Math.round(curR)}, ${Math.round(curG)}, ${Math.round(curB)}, 0.28)`);
      bgGrad.addColorStop(0.4, `rgba(${Math.round(curR * 0.6)}, ${Math.round(curG * 0.6)}, ${Math.round(curB * 0.6)}, 0.12)`);
      bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw celestial orbital rings
      const radii = [width * 0.35, width * 0.55, width * 0.8];
      radii.forEach((r, i) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 - i * 0.02})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Rotating node points
      angle += 0.003;
      const orbitR = width * 0.35;
      const nx1 = cx + Math.cos(angle) * orbitR;
      const ny1 = cy + Math.sin(angle) * (orbitR * 0.45);

      const nx2 = cx + Math.cos(angle + Math.PI) * (width * 0.55);
      const ny2 = cy + Math.sin(angle + Math.PI) * (width * 0.55 * 0.45);

      // Node 1: EU-west-1
      ctx.beginPath();
      ctx.arc(nx1, ny1, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.shadowBlur = 10;
      ctx.shadowColor = `rgba(${Math.round(curR)}, ${Math.round(curG)}, ${Math.round(curB)}, 0.8)`;

      ctx.font = '11px Geist Mono, monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText('EU-west-1', nx1 + 8, ny1 - 6);

      // Node 2: node_42
      ctx.beginPath();
      ctx.arc(nx2, ny2, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${Math.round(curR)}, ${Math.round(curG)}, ${Math.round(curB)})`;
      ctx.fill();
      ctx.fillText('node_42', nx2 - 24, ny2 + 16);

      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
