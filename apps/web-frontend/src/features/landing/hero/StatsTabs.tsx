'use client';

import React, { useEffect, useState } from 'react';
import { STATS_TABS } from '@/data/landingData';
import { StatItem } from '@/types/landing';

interface StatsTabsProps {
  activeTab: number;
  onTabChange: (index: number) => void;
}

export default function StatsTabs({ activeTab, onTabChange }: StatsTabsProps) {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      onTabChange((activeTab + 1) % STATS_TABS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [activeTab, isPaused, onTabChange]);

  return (
    <div
      className="stats-tabs w-full max-w-[880px] mx-auto mt-12 mb-8 bg-black/40 border border-white/10 rounded-2xl p-2 backdrop-blur-xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 relative">
        {STATS_TABS.map((tab, idx) => {
          const isActive = idx === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(idx)}
              className={`flex flex-col text-left p-4 rounded-xl transition-all duration-300 relative overflow-hidden ${
                isActive
                  ? 'bg-white/[0.08] border border-white/20 shadow-lg'
                  : 'hover:bg-white/[0.03] border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="text-[12px] font-mono uppercase tracking-wider text-[#a3a3a3]">
                  {tab.label}
                </span>
                <span
                  className="w-2 h-2 rounded-full transition-all duration-300"
                  style={{ backgroundColor: isActive ? tab.color : '#333' }}
                />
              </div>
              <div className="text-[28px] font-bold text-white tracking-tight leading-none mb-1">
                {tab.value}
              </div>
              <p className="text-[12px] text-[#8e8d91] line-clamp-1">
                {tab.sub}
              </p>

              {/* Progress animation line when active */}
              {isActive && (
                <div
                  className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent animate-pulse"
                  style={{ width: '100%' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
