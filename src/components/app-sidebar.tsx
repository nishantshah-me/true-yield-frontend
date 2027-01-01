"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Briefcase,
  Calculator,
  Coins,
  Compass,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  LogOut,
  PieChart,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
} from "lucide-react";

import { useBlueprint } from "@/components/blueprint-provider";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import type { UserInfo } from "@/lib/api";

export const PORTAL_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "Core" },
  { href: "/stocks", label: "Stocks", icon: TrendingUp, module: "Mod 1" },
  { href: "/mutual-funds", label: "Mutual Funds", icon: PieChart, module: "MF" },
  { href: "/bonds", label: "Bonds", icon: Landmark, module: "Debt" },
  { href: "/cash", label: "Cash", icon: Banknote, module: "Liquid" },
  { href: "/gold", label: "Gold Assets", icon: Coins, module: "Mod 6" },
  { href: "/portfolio", label: "Portfolio & Policy", icon: Briefcase, module: "Mod 3" },
  { href: "/calculator", label: "Calculator", icon: Calculator, module: "Tools" },
  { href: "/settings", label: "Config & Benchmark", icon: Settings, module: "Config" },
  { href: "/others", label: "Others", icon: FolderKanban, module: "PPF/NPS" },
] as const;

interface AppSidebarProps {
  user: UserInfo;
  onProvisionClick: () => void;
  onLogout: () => void;
}

export function AppSidebar({ user, onProvisionClick, onLogout }: AppSidebarProps) {
  const pathname = usePathname();
  const { enabled: blueprintOn, toggle: toggleBlueprint } = useBlueprint();
  const { setOpenMobile } = useSidebar();

  const initials = React.useMemo(() => {
    return user.full_name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }, [user.full_name]);

  return (
    <Sidebar collapsible="icon" className="no-print">
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="TrueYield OS">
              <Link href="/" onClick={() => setOpenMobile(false)}>
                <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Compass className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-bold tracking-tight">TrueYield OS</span>
                  <span className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                    Private Advisory Portal
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Advisory Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {PORTAL_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href === "/stocks" &&
                    (pathname.startsWith("/stocks/") || pathname.startsWith("/value-investing"))) ||
                  (item.href === "/calculator" &&
                    (pathname.startsWith("/calculator/") ||
                      pathname === "/real-estate" ||
                      pathname === "/debt" ||
                      pathname === "/algo-trading"));
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className="pr-14 group-data-[collapsible=icon]:pr-2"
                    >
                      <Link href={item.href} onClick={() => setOpenMobile(false)}>
                        <Icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    <SidebarMenuBadge
                      className={`font-mono text-[10px] ${
                        active ? "text-sidebar-primary-foreground/80" : "text-muted-foreground"
                      }`}
                    >
                      {item.module}
                    </SidebarMenuBadge>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <div className="flex items-center gap-2.5 rounded-lg bg-secondary/70 p-2 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
            title={user.full_name}
          >
            {initials || "TY"}
          </div>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate font-semibold text-foreground">{user.full_name}</p>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <Badge variant="outline" className="px-1.5 py-0 text-[10px] uppercase">
                {user.role}
              </Badge>
              {user.client_profile && (
                <span className="truncate font-mono text-[10px] text-muted-foreground">
                  {user.client_profile.client_code}
                </span>
              )}
            </div>
          </div>
        </div>

        <SidebarMenu>
          {user.role === "advisor" && (
            <SidebarMenuItem>
              <SidebarMenuButton
                variant="outline"
                tooltip="Provision Client Offline"
                onClick={onProvisionClick}
              >
                <UserPlus />
                <span>Provision Client Offline</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={blueprintOn}
              tooltip="Toggle Blueprint Mode"
              onClick={toggleBlueprint}
            >
              <SlidersHorizontal />
              <span>Blueprint</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Sign out" onClick={onLogout}>
              <LogOut />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail className="no-print" />
    </Sidebar>
  );
}
