"use client";

import { ChevronDown } from "lucide-react";
import React, { useState } from "react";

export interface FaqAccordionItem {
  id: string;
  question: string;
  answer: React.ReactNode;
}

interface Props {
  items: FaqAccordionItem[];
}

/** Clean collapsible FAQ accordion — starts collapsed showing titles only, toggles cleanly on click. */
export function FaqAccordion({ items }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="transition-colors">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
              className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                isOpen ? "bg-[#F8FAFC]" : "hover:bg-[#FAFAFC]"
              }`}
            >
              <span className="text-xs font-bold text-[#101828] leading-snug">{item.question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                  isOpen ? "rotate-180 text-[#153026]" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#F1F5F9] bg-[#FAFAFC] px-4 py-3 text-xs leading-relaxed text-[#475467]">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
