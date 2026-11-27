"use client";
import React, { useState } from "react";
import {
  EllipsisIcon,
  Home,
  LayoutDashboard,
  Loader,
  Lock,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroupContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/avatar";
import { DoodleAvatar } from "@/components/DoodleAvatar";
import Logo from "@/components/logo";
import { useAuthContext } from "@/context/auth-provider";
import LogoutDialog from "./_common/LogoutDialog";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/lib/routes";


const Asidebar = () => {


  const { isLoading, user } = useAuthContext();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const { open } = useSidebar();
  const items = [
    {
      title: "Dashboard",
      url: APP_ROUTES.dashboard,
      icon: LayoutDashboard,
    },
    {
      title: "Home",
      url: APP_ROUTES.account,
      icon: Home,
    },
    {
      title: "Sessions",
      url: APP_ROUTES.sessions,
      icon: Lock,
    },
  ];
  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="!pt-0">
          <div className="flex h-[60px] items-center">
            <Logo size="28px" url={APP_ROUTES.account} showText={false} />
            {open && (
              <Link
                href={APP_ROUTES.account}
                className="hidden md:flex ml-2 text-xl tracking-[-0.16px] text-black font-bold mb-0"
              >
                Sharedots
              </Link>
            )}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.url}
                      tooltip={item.title}
                      className="!text-[15px]"
                    >
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              {isLoading ? (
                <Loader
                  size="24px"
                  className="place-self-center self-center animate-spin"
                />
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton
                      size="lg"
                      className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                    >
                      <Avatar className="h-8 w-8 rounded-full overflow-hidden">
                        <DoodleAvatar
                          seed={user?.email || user?.name || "sharedots-user"}
                          alt={user?.name || "Account avatar"}
                          className="h-8 w-8"
                        />
                      </Avatar>
                      <div className="grid flex-1 text-left text-sm leading-tight">
                        <span className="truncate font-semibold">
                          {user?.name}
                        </span>
                        <span className="truncate text-xs">{user?.email}</span>
                      </div>
                      <EllipsisIcon className="ml-auto size-4" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                    side={"bottom"}
                    align="start"
                    sideOffset={4}
                  >

                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setIsOpen(true)}>
                      <LogOut />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <LogoutDialog isOpen={isOpen} setIsOpen={setIsOpen} />
    </>
  );
};

export default Asidebar;
