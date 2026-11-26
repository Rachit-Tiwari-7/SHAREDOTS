'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CODE_SNIPPETS } from '@/data/landingData';

export default function ApiSection() {
  const [activeLang, setActiveLang] = useState<string>('python');
  const [copied, setCopied] = useState(false);

  const activeSnippet = CODE_SNIPPETS.find(s => s.language === activeLang) || CODE_SNIPPETS[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeSnippet.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="developer-api" className="w-full py-24 bg-black text-white px-4 border-t border-white/[0.06]">
      <div className="max-w-[1180px] mx-auto">
        <div className="flex flex-col items-center text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#22c55e]/10 border border-[#22c55e]/20 text-[#4ade80] text-[12px] font-mono uppercase mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            Developer Velocity
          </div>
          <h2 className="text-[36px] sm:text-[48px] font-bold tracking-tight text-white mb-4">
            Built for distributed workloads, by systems engineers
          </h2>
          <p className="text-[17px] text-[#a3a3a3] max-w-[640px] leading-relaxed">
            Orchestrate Python @remote functions, TypeScript jobs, and WASM modules across your mesh with binary MsgPack transport and SHA-256 artifact integrity.
          </p>
        </div>

        {/* Code Switcher Card */}
        <div className="w-full bg-[#0d0d0e] border border-white/10 rounded-[24px] overflow-hidden shadow-2xl">
          {/* Code Bar Header */}
          <div className="flex flex-wrap items-center justify-between border-b border-white/[0.08] px-6 py-3 bg-black/40">
            {/* Language Tabs */}
            <div className="flex items-center gap-2">
              {CODE_SNIPPETS.map((snippet) => {
                const isActive = snippet.language === activeLang;
                return (
                  <button
                    key={snippet.language}
                    onClick={() => setActiveLang(snippet.language)}
                    className={`px-3 py-1.5 rounded-lg text-[13px] font-mono transition-all ${
                      isActive
                        ? 'bg-white/10 text-white font-medium shadow-sm'
                        : 'text-neutral-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {snippet.label}
                  </button>
                );
              })}
            </div>

            {/* Filename & Copy Button */}
            <div className="flex items-center gap-4 mt-2 sm:mt-0">
              <span className="text-[12px] font-mono text-neutral-500">
                {activeSnippet.filename}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[12px] font-mono text-neutral-300 hover:text-white transition-all"
              >
                {copied ? (
                  <>
                    <svg className="w-3.5 h-3.5 text-[#22c55e]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Code Block Content */}
          <div className="p-6 overflow-x-auto bg-[#070709]">
            <pre className="font-mono text-[14px] leading-relaxed text-[#c4b5fd]">
              <code>{activeSnippet.code}</code>
            </pre>
          </div>

          {/* Card Footer CTAs */}
          <div className="px-6 py-4 bg-black/60 border-t border-white/[0.06] flex items-center justify-between">
            <span className="text-[13px] text-neutral-400">
              Explore runnable examples for Python, WASM &amp; OCI
            </span>
            <Link
              href="#hiwSection"
              className="text-[13px] font-medium text-[#947afc] hover:text-white transition-colors"
            >
              See how it works →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

