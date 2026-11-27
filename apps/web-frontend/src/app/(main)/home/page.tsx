import React from "react";
import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import EnableMfa from "@/features/account/components/EnableMfa";
import Sessions from "@/features/account/components/Sessions";
import { APP_ROUTES } from "@/lib/routes";

const Home = () => {
  return (
    <div>
      <div className="flex max-w-3xl flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mx-auto w-full md:max-w-5xl px-6 py-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] leading-[34px] tracking-[-0.416px] text-[#000509e3] font-extrabold">
            Setup security and sessions
          </h1>
          <p className="text-sm text-[#0007149f] font-normal">
            Follow the steps to secure your Sharedots account or launch your control plane.
          </p>
        </div>

        <Link
          href={APP_ROUTES.dashboard}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#000509] hover:bg-black/90 text-white text-sm font-semibold px-4 py-2.5 shadow-sm transition-colors shrink-0"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="relative max-w-3xl py-0 mx-auto w-full px-6 md:max-w-5xl">
        <div className="steps-gradient absolute top-0 h-[700px] w-px" />

        <div className="flex flex-col gap-5">
          <div className="relative pl-6 transition duration-200 ease-in-out">
            <div className="bg-white absolute -left-[9.5px] top-7 z-10 block h-5 w-5 rounded-full">
              <div className="ml-1 mt-1 h-3 w-3 rounded-full border-2 transition duration-200 ease-in-out border-primary" />
            </div>
            <div>
              <EnableMfa />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="relative pl-6 transition duration-200 ease-in-out">
            <div className="bg-white absolute -left-[9.5px] top-7 z-10 block h-5 w-5 rounded-full">
              <div className="ml-1 mt-1 h-3 w-3 rounded-full border-2 transition duration-200 ease-in-out border-primary" />
            </div>
            <div>
              <Sessions />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
