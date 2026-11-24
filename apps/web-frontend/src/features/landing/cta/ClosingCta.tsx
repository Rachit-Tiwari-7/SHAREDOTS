import React from 'react';
import Link from 'next/link';

export default function ClosingCta() {
  return (
    <section id="contact" className="w-full py-24 bg-black text-white px-4 border-t border-white/[0.06]">
      <div className="max-w-[1180px] mx-auto">
        <div className="relative rounded-[32px] p-10 sm:p-16 bg-gradient-to-br from-[#190b2e] via-[#0d0d12] to-black border border-[#947afc]/30 shadow-[0_30px_100px_rgba(148,122,252,0.15)] overflow-hidden text-center flex flex-col items-center">
          {/* Subtle light beam */}
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-[#947afc]/25 blur-[120px] pointer-events-none" />

          <span className="text-[12px] font-mono uppercase tracking-widest text-[#c4b5fd] mb-4 relative z-10">
            Deploy Browser Agents Now
          </span>
          <h2 className="text-[36px] sm:text-[54px] font-bold tracking-tight text-white mb-6 max-w-[720px] leading-tight relative z-10">
            Ready to turn the live web into your agent&apos;s API?
          </h2>
          <p className="text-[17px] text-[#a3a3a3] max-w-[560px] leading-relaxed mb-10 relative z-10">
            Get 1,000 free autonomous browser sessions every month. No credit card required. Up and running in 5 minutes.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 relative z-10">
            <Link
              href="#hero"
              className="inline-flex items-center justify-center h-[48px] px-[32px] rounded-full bg-white text-black font-semibold text-[15px] hover:bg-neutral-100 hover:scale-105 transition-all shadow-xl"
            >
              Start building for free
            </Link>
            <Link
              href="#features"
              className="inline-flex items-center justify-center h-[48px] px-[26px] rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-medium text-[15px] transition-all"
            >
              Explore feature matrix
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

