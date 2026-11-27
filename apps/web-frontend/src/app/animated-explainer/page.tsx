"use client";

import React, { useEffect } from "react";
import "@/styles/index.css";
import Navbar from "@/features/landing/navbar/Navbar";
import CinematicScrollExplainer from "@/features/landing/how-it-works/CinematicScrollExplainer";
import Footer from "@/features/landing/footer/Footer";

export default function AnimatedExplainerPage() {
  useEffect(() => {
    document.body.classList.add("homepage-v3");
    return () => {
      document.body.classList.remove("homepage-v3");
    };
  }, []);

  return (
    <div className="homepage-v3 min-h-screen bg-black text-white flex flex-col">
      <Navbar />
      <main className="flex-1">
        <CinematicScrollExplainer />
      </main>
      <Footer />
    </div>
  );
}
