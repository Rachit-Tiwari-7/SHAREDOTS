import React from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { APP_ROUTES } from "@/lib/routes";

const Header = () => {
  return (
    <div className="w-full">
      <div className="flex h-[60px] items-center justify-between border-b border-[#00002f26] px-4">
        <div className="flex items-center">
          <SidebarTrigger className="-ml-1" />
        </div>
        <Link
          href={APP_ROUTES.dashboard}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold px-3 py-1.5 transition-colors"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
      </div>
    </div>
  );
};

export default Header;
