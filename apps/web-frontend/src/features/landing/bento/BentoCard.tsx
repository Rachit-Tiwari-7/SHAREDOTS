'use client';

import React, { useState } from 'react';
import { BentoCardData } from '@/types/landing';

interface BentoCardProps {
  card: BentoCardData;
}

export default function BentoCard({ card }: BentoCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      onClick={() => setIsExpanded(!isExpanded)}
      className={`relative group bg-[#0d0d0e]/90 border border-white/[0.08] hover:border-white/20 rounded-[24px] p-7 transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)] cursor-pointer flex flex-col justify-between overflow-hidden ${
        card.size === 'lg' ? 'md:col-span-2 min-h-[360px]' : 'min-h-[300px]'
      }`}
    >
      {/* Background Subtle Gradient & Glow on Hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      {/* Card Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="w-[42px] h-[42px] rounded-xl bg-neutral-900/90 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:border-[#947afc]/50 transition-all">
            <img src={card.icon} alt="" className="w-5 h-5 invert opacity-80 group-hover:opacity-100" />
          </div>
          <button
            type="button"
            className="w-7 h-7 rounded-full bg-white/5 group-hover:bg-white/10 flex items-center justify-center text-neutral-400 group-hover:text-white transition-all"
            aria-label="Expand feature details"
          >
            <svg className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>
        </div>

        <h3 className="text-[20px] font-semibold text-white tracking-tight mb-2 leading-snug">
          {card.title}
        </h3>
        {card.subtitle && (
          <span className="text-[13px] font-mono text-[#947afc] block mb-3">
            {card.subtitle}
          </span>
        )}
        <p className="text-[14px] text-[#8e8d91] leading-relaxed">
          {card.description}
        </p>
      </div>

      {/* Card Bottom Stat Badge */}
      {card.stat && (
        <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-baseline gap-2">
          <span className="text-[28px] font-bold text-white tracking-tight">
            {card.stat}
          </span>
          <span className="text-[12px] font-mono uppercase text-[#727272]">
            {card.statLabel}
          </span>
        </div>
      )}
    </div>
  );
}
