'use client';

import React from 'react';
import Link from 'next/link';
import { MegaPanelData } from '@/types/landing';

interface MegaMenuProps {
  activeMenu: string;
  data?: MegaPanelData;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
}

export default function MegaMenu({ activeMenu, data, onMouseEnter, onMouseLeave, onClose }: MegaMenuProps) {
  if (!data) return null;

  return (
    <div
      className="mega-menu absolute top-[76px] left-0 right-0 mx-auto w-full max-w-[1240px] bg-[#0c0c0e]/95 border border-[#1f1f1f] rounded-[24px] shadow-[0_32px_100px_rgba(0,0,0,0.85)] backdrop-blur-[40px] overflow-hidden z-40 transition-all duration-300 animate-in fade-in slide-in-from-top-2"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="grid grid-cols-1 lg:grid-cols-4 min-h-[340px]">
        {/* Nav Link Columns */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6 p-8 bg-black/40">
          {data.sections.map((sec, idx) => (
            <div key={idx} className="flex flex-col gap-3">
              <h4 className="text-[11px] font-mono tracking-[0.14em] uppercase text-[#947afc] px-3 mb-1">
                {sec.title}
              </h4>
              <div className="flex flex-col gap-1">
                {sec.items.map((item, itemIdx) => (
                  <Link
                    key={itemIdx}
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-start gap-3.5 p-3 rounded-xl hover:bg-white/[0.04] border border-transparent hover:border-white/[0.06] transition-all duration-150"
                  >
                    <div className="w-[36px] h-[36px] rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0 group-hover:border-[#947afc]/50 group-hover:bg-[#947afc]/10 group-hover:scale-105 transition-all">
                      <img src={item.icon} alt="" className="w-4 h-4 invert opacity-70 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-medium text-white/90 group-hover:text-white transition-colors">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-[#947afc]/20 text-[#c4b5fd] border border-[#947afc]/30">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#8e8d91] group-hover:text-neutral-300 leading-snug line-clamp-2 mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Featured Spotlight Card */}
        <div className="p-8 bg-gradient-to-br from-[#190b2e]/60 via-black to-black border-t lg:border-t-0 lg:border-l border-[#1f1f1f] flex flex-col justify-between">
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#947afc] font-semibold">
              {data.spotlight.tag}
            </span>
            <h3 className="text-[18px] font-medium text-white leading-tight">
              {data.spotlight.title}
            </h3>
            <p className="text-[13px] text-[#8e8d91] leading-relaxed">
              {data.spotlight.desc}
            </p>
          </div>
          <Link
            href={data.spotlight.href}
            onClick={onClose}
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#c4b5fd] hover:text-white hover:gap-3 transition-all mt-6"
          >
            <span>{data.spotlight.cta}</span>
          </Link>
        </div>
      </div>

      {/* Footer Notice Bar */}
      {data.footerNotice && (
        <div className="border-t border-[#1f1f1f] px-8 py-3.5 bg-black/60 flex items-center justify-between">
          <div className="flex items-center gap-3 text-[13px] text-neutral-300">
            <span className="px-2 py-0.5 rounded-full bg-[#947afc]/20 text-[#c4b5fd] text-[10px] font-mono uppercase">
              {data.footerNotice.tag}
            </span>
            <span>{data.footerNotice.text}</span>
          </div>
          <Link
            href={data.footerNotice.href}
            onClick={onClose}
            className="text-[13px] text-[#c4b5fd] hover:text-white font-medium shrink-0 ml-4"
          >
            Explore →
          </Link>
        </div>
      )}
    </div>
  );
}
