'use client';

import React from 'react';
import Link from 'next/link';
import { MEGA_MENUS } from '@/data/navigation';
import { APP_ROUTES } from '@/lib/routes';

interface MobileMenuProps {
  onClose: () => void;
}

export default function MobileMenu({ onClose }: MobileMenuProps) {
  return (
    <div className="fixed inset-0 top-[88px] bg-black/95 z-40 p-6 overflow-y-auto border-t border-neutral-800 lg:hidden animate-in fade-in slide-in-from-top-4">
      <div className="flex flex-col gap-6 max-w-md mx-auto">
        <div className="flex flex-col gap-2">
          {Object.entries(MEGA_MENUS).map(([key, section]) => (
            <div key={key} className="border-b border-neutral-800/80 pb-4">
              <span className="text-[12px] font-mono uppercase tracking-wider text-[#947afc] block mb-2">
                {section.label}
              </span>
              <div className="grid grid-cols-1 gap-2">
                {section.sections.flatMap(s => s.items).slice(0, 4).map((item, idx) => (
                  <Link
                    key={idx}
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 text-neutral-300 hover:text-white"
                  >
                    <img src={item.icon} alt="" className="w-4 h-4 invert opacity-70" />
                    <span className="text-[14px] font-medium">{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <Link
            href="#download"
            onClick={onClose}
            className="text-[15px] font-medium text-white py-3 border-b border-neutral-800"
          >
            Remote-Dots
          </Link>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <Link
            href={APP_ROUTES.login}
            onClick={onClose}
            className="w-full text-center py-3 bg-[#252525] border border-white/10 rounded-xl text-[15px] font-medium text-white hover:bg-[#333]"
          >
            Log in
          </Link>
          <Link
            href={APP_ROUTES.signup}
            onClick={onClose}
            className="w-full text-center py-3 bg-white text-black font-semibold rounded-xl text-[15px] hover:bg-neutral-100"
          >
            Sign up free
          </Link>
        </div>
      </div>
    </div>
  );
}
