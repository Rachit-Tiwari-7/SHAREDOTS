import React from 'react';

const LOGOS = [
  { name: 'Attention', src: '/logos/testimonials/Clients/photos/matthias-wickenburg.png' },
  { name: 'Aircall', src: '/logos/testimonials/Clients/photos/farid-issabhai.png' },
  { name: 'Recall.ai', src: '/logos/testimonials/Clients/photos/amanda-zhu.png' },
  { name: 'VEED.IO', src: '/logos/testimonials/Clients/photos/robin-lambert.png' },
  { name: 'Daily', src: '/logos/testimonials/Clients/photos/kwin-kramer.png' },
  { name: 'Mojo', src: '/logos/testimonials/Clients/photos/jean-patry.png' }
];

export default function LogoBelt() {
  return (
    <div className="w-full max-w-[1100px] mx-auto py-10 border-t border-white/[0.06] flex flex-col items-center">
      <span className="text-[12px] font-mono uppercase tracking-[0.18em] text-[#727272] mb-6">
        Built on battle-tested <strong className="text-neutral-300 font-semibold">open-source</strong> foundations
      </span>
      <div className="flex flex-wrap items-center justify-center gap-8 md:gap-14 opacity-70 hover:opacity-100 transition-opacity">
        <span className="text-[18px] font-semibold tracking-wider text-neutral-400 font-mono">RUST + TOKIO</span>
        <span className="text-[18px] font-bold tracking-tight text-white font-sans">Wasmtime<span className="text-[#947afc]">.WASI</span></span>
        <span className="text-[18px] font-black tracking-widest text-neutral-300">PYTHON</span>
        <span className="text-[18px] font-semibold tracking-tight text-neutral-400 font-sans">TypeScript</span>
        <span className="text-[18px] font-mono tracking-tight text-neutral-300 font-medium">SQLite</span>
        <span className="text-[18px] font-semibold tracking-wide text-neutral-400">MsgPack</span>
      </div>
    </div>
  );
}
