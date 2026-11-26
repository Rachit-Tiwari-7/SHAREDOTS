"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, Cpu, Server, Terminal, Shield } from "lucide-react";

interface GalaxyFindModalProps {
  isOpen: boolean;
  onClose: () => void;
  graphData: any;
  onSelectNode: (node: any) => void;
}

export function GalaxyFindModal({
  isOpen,
  onClose,
  graphData,
  onSelectNode,
}: GalaxyFindModalProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "f" || e.key === "F" || e.key === "/") && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) {
        if (!isOpen) return;
        e.preventDefault();
        onClose();
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Index searchable items: topPrograms, classes, weaknesses
  const searchIndex = useMemo(() => {
    const items: Array<{
      category: "Node" | "Cluster" | "Kernel";
      id: string;
      name: string;
      sub: string;
      raw: any;
    }> = [];

    // 1. Programs / Nodes
    if (Array.isArray(graphData?.topPrograms)) {
      graphData.topPrograms.forEach((p: any) => {
        items.push({
          category: "Node",
          id: p.name,
          name: p.name,
          sub: `${p.count || 0} tasks · ${Math.round(p.bounty || 0).toLocaleString()} GFLOPS compute`,
          raw: p,
        });
      });
    }

    // 2. Clusters / Classes
    if (Array.isArray(graphData?.classes)) {
      graphData.classes.forEach((c: any) => {
        items.push({
          category: "Cluster",
          id: c.id,
          name: c.name,
          sub: `${c.count || 0} task partitions`,
          raw: c,
        });

        // 3. Weaknesses / Kernels
        if (Array.isArray(c.weaknesses)) {
          c.weaknesses.forEach((w: any) => {
            items.push({
              category: "Kernel",
              id: `${c.id}-${w.name}`,
              name: w.name,
              sub: `Kernel in ${c.name} · ${w.count || 0} partitions`,
              raw: { ...w, cls: c },
            });
          });
        }
      });
    }

    return items;
  }, [graphData]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return searchIndex.slice(0, 16);
    return searchIndex
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [query, searchIndex]);

  if (!isOpen) return null;

  const handleSelect = (item: (typeof results)[0]) => {
    onSelectNode(item.raw);
    onClose();
  };

  return (
    <div
      className="NjK3Oq_backdrop fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-label="Find in Mesh"
      onClick={onClose}
    >
      <div
        className="NjK3Oq_box w-full max-w-xl rounded-2xl bg-[#121316] border border-[#27272A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="NjK3Oq_bar flex items-center gap-3 px-4 py-3.5 border-b border-[#27272A] bg-[#18191E]">
          <Search className="h-5 w-5 text-[#B9F046] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent text-sm text-white placeholder-neutral-500 focus:outline-none"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search machines, compute clusters, kernels, or partition IDs..."
          />
          <button
            type="button"
            className="NjK3Oq_esc px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-neutral-800 text-neutral-400 border border-neutral-700 hover:text-white"
            onClick={onClose}
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="NjK3Oq_list max-h-[380px] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500 font-mono">
              No matching machines or compute clusters found for &quot;{query}&quot;
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={`${item.category}-${item.id}-${idx}`}
                type="button"
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition group ${
                  selectedIndex === idx
                    ? "bg-[#1E2026] border border-[#3E424F]"
                    : "hover:bg-[#18191E] border border-transparent"
                }`}
                onClick={() => handleSelect(item)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#27272A] flex items-center justify-center shrink-0 text-[#B9F046]">
                    {item.category === "Node" ? (
                      <Server className="h-4 w-4" />
                    ) : item.category === "Cluster" ? (
                      <Cpu className="h-4 w-4" />
                    ) : (
                      <Terminal className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate group-hover:text-[#B9F046] transition">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-neutral-400 font-mono truncate">
                      {item.sub}
                    </div>
                  </div>
                </div>

                <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 border border-neutral-700">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-[#27272A] bg-[#0E0F12] text-[11px] text-neutral-500 font-mono">
          <span>Navigate with mouse or arrow keys</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
}
