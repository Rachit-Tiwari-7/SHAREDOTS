"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import "@/styles/index.css";
import SmoothScroll from "@/features/landing/SmoothScroll";
import Navbar from "@/features/landing/navbar/Navbar";
import Footer from "@/features/landing/footer/Footer";
import { SectionWavyCanvas } from "@/features/landing/download/RemoteDotsAIHowItWorks";
import RemoteDotsAnimatedExplainer from "@/features/landing/how-it-works/RemoteDotsAnimatedExplainer";
import ConnectivitySection from "@/features/landing/how-it-works/ConnectivitySection";
import FeaturesSection from "@/features/landing/how-it-works/FeaturesSection";
import AgentToolsSection from "@/features/landing/how-it-works/AgentToolsSection";
import ModelProvidersSection from "@/features/landing/how-it-works/ModelProvidersSection";
import SkillsSection from "@/features/landing/how-it-works/SkillsSection";
import SecuritySection from "@/features/landing/how-it-works/SecuritySection";
import UseCasesSection from "@/features/landing/how-it-works/UseCasesSection";

export default function HowItWorksPage() {
  useEffect(() => {
    document.body.classList.add("homepage-v3");
    return () => {
      document.body.classList.remove("homepage-v3");
    };
  }, []);

  return (
    <div
      className="homepage-v3 min-h-screen bg-black text-white flex flex-col"
      style={{ fontFamily: "'Times New Roman', Times, serif" }}
    >
      <SmoothScroll />
      <Navbar />

      <main className="relative flex-1 overflow-x-clip pt-28 pb-20">
        <SectionWavyCanvas fixed />

        {/* Back breadcrumb & Launch CTA */}
        <div className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-10 mb-2 flex items-center justify-between gap-4">
          <Link
            href="/#remote-ai-how-it-works"
            className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-[#C4B5FD] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/#download"
            className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/45 bg-[#6D28D9]/30 px-4 py-1.5 text-xs font-medium text-[#DDD6FE] hover:bg-[#7C3AED]/45 hover:text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Pro Free (Launch Offer)</span>
          </Link>
        </div>

        <RemoteDotsAnimatedExplainer />
        <ConnectivitySection />
        <FeaturesSection />
        <AgentToolsSection />
        <ModelProvidersSection />
        <SkillsSection />
        <SecuritySection />
        <UseCasesSection />

        {/* Bottom Download CTA */}
        <section className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-10 pt-8">
          <div className="rounded-2xl border border-[#8B5CF6]/45 bg-[#030305] p-8 md:p-10 text-center">
            <h2 className="text-2xl md:text-4xl font-medium text-white mb-3">
              Try RemoteDots AI Free During Launch
            </h2>
            <p className="text-sm md:text-base text-white/65 max-w-xl mx-auto mb-6">
              Download either Standard Remote-Dots or the Pro AI Launch Edition
              for Windows and Android.
            </p>
            <Link
              href="/#download"
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] hover:bg-[#7C3AED] border border-[#A78BFA]/45 px-6 py-3 text-sm font-medium text-white transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Go to Downloads</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
