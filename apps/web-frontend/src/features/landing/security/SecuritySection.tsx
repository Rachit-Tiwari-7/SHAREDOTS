import React from 'react';
import Link from 'next/link';

const CERTS = [
  {
    title: 'HMAC-SHA256 Signed Messages',
    desc: 'Every room secret signs control-plane frames and task manifests with zero external auth dependency.',
    icon: '/icons/Security/IconShield.svg'
  },
  {
    title: 'Wasmtime Fuel & WASI Sandbox',
    desc: 'WebAssembly workloads execute with deterministic fuel metering, epoch preemption, and capability isolation.',
    icon: '/icons/Security/IconShield.svg'
  },
  {
    title: 'Process Guard & RLIMIT_AS',
    desc: 'Python and OCI tasks run in scrubbed environments with CPU/memory limits and SIGKILL tree cleanup.',
    icon: '/icons/Security/IconShield.svg'
  },
  {
    title: 'SHA-256 Artifact Integrity',
    desc: 'Every chunked upload and download is content-addressed and verified before execution or aggregation.',
    icon: '/icons/Security/IconShield.svg'
  }
];

export default function SecuritySection() {
  return (
    <section className="w-full py-24 bg-black text-white px-4 border-t border-white/[0.06]">
      <div className="max-w-[1180px] mx-auto">
        <div className="flex flex-col items-center text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#22c55e]/10 border border-[#22c55e]/20 text-[#4ade80] text-[12px] font-mono uppercase mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            Trust &amp; Security
          </div>
          <h2 className="text-[36px] sm:text-[48px] font-bold tracking-tight text-white mb-4">
            Zero-trust mesh &amp; host isolation
          </h2>
          <p className="text-[17px] text-[#a3a3a3] max-w-[640px] leading-relaxed">
            Built from the ground up with cryptographic room verification, resource limits, and sandboxed worker execution.
          </p>
        </div>

        {/* Badges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {CERTS.map((cert, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-[#0d0d0e] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                  <img src={cert.icon} alt="" className="w-5 h-5 invert opacity-80" />
                </div>
                <h3 className="text-[16px] font-semibold text-white mb-2">
                  {cert.title}
                </h3>
                <p className="text-[13px] text-[#8e8d91] leading-relaxed">
                  {cert.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <Link
            href="#features"
            className="inline-flex items-center gap-2 text-[14px] font-medium text-[#947afc] hover:text-white transition-colors"
          >
            <span>Explore Sharedots Security Architecture</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

