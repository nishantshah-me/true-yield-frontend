"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Briefcase,
  Building2,
  Calculator,
  Car,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Coins,
  Compass,
  CreditCard,
  Database,
  FolderKanban,
  Gem,
  Home,
  Landmark,
  Layers,
  LayoutDashboard,
  LogOut,
  Percent,
  PieChart,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { useBlueprint } from "@/components/blueprint-provider";
import { SearchForm } from "@/components/search-form";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import type { UserInfo } from "@/lib/api";

export interface PortalNavSubItem {
  href: string;
  label: string;
  icon: LucideIcon;
  module: string;
}

export interface PortalNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  module: string;
  subItems?: PortalNavSubItem[];
}

export interface PortalNavGroup {
  title: string;
  items: PortalNavItem[];
}

export const PORTAL_NAV_GROUPS: PortalNavGroup[] = [
  {
    title: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "Core" },
    ],
  },
  {
    title: "Assets & Holdings",
    items: [
      { href: "/stocks", label: "Stocks", icon: TrendingUp, module: "Mod 1" },
      { href: "/mutual-funds", label: "Mutual Funds", icon: PieChart, module: "MF" },
      { href: "/bonds", label: "Bonds", icon: Landmark, module: "Debt" },
      { href: "/cash", label: "Cash", icon: Banknote, module: "Liquid" },
      { href: "/gold", label: "Gold Assets", icon: Coins, module: "Mod 6" },
      { href: "/properties", label: "Properties", icon: Building2, module: "Mod 7" },
      { href: "/vehicles", label: "Vehicles", icon: Car, module: "Mod 8" },
      { href: "/portfolio", label: "Portfolio & Policy", icon: Briefcase, module: "Mod 3" },
    ],
  },
  {
    title: "Liabilities",
    items: [
      { href: "/liabilities/home-loan", label: "Home Loan", icon: Home, module: "Loan" },
      {
        href: "/liabilities/credit-card",
        label: "Credit Card",
        icon: CreditCard,
        module: "Card",
      },
      {
        href: "/liabilities/car-loan",
        label: "Loan",
        icon: ReceiptText,
        module: "3",
        subItems: [
          { href: "/liabilities/car-loan", label: "Car", icon: Car, module: "Auto" },
          { href: "/liabilities/personal-loan", label: "Personal", icon: User, module: "Loan" },
          { href: "/liabilities/gold-loan", label: "Gold", icon: Gem, module: "Loan" },
        ],
      },
    ],
  },
  {
    title: "Tools & Config",
    items: [
      { href: "/calculator", label: "Calculator", icon: Calculator, module: "Tools" },
      { href: "/emi-calculator", label: "EMI Calculator", icon: Percent, module: "EMI" },
      { href: "/settings", label: "Config & Benchmark", icon: Settings, module: "Config" },
    ],
  },
  {
    title: "Others",
    items: [
      { href: "/others", label: "Others", icon: FolderKanban, module: "PPF/NPS" },
      { href: "/stocks-master", label: "Stocks Master", icon: Database, module: "Master" },
      { href: "/sector-master", label: "Sector Master", icon: Layers, module: "Master" },
    ],
  },
];

const GROUP_ICON_COLORS: Record<string, string> = {
  Overview: "text-emerald-600 dark:text-emerald-400",
  "Assets & Holdings": "text-teal-600 dark:text-teal-400",
  Liabilities: "text-rose-600 dark:text-rose-400",
  "Tools & Config": "text-indigo-600 dark:text-indigo-400",
  Others: "text-amber-600 dark:text-amber-400",
};

export const PORTAL_NAV_ITEMS: PortalNavItem[] = PORTAL_NAV_GROUPS.flatMap((group) => group.items);

export function isNavItemActive(href: string, pathname: string): boolean {
  return (
    pathname === href ||
    (href === "/stocks" &&
      (pathname.startsWith("/stocks/") || pathname.startsWith("/value-investing"))) ||
    (href === "/calculator" &&
      (pathname.startsWith("/calculator/") ||
        pathname === "/real-estate" ||
        pathname === "/debt" ||
        pathname === "/algo-trading"))
  );
}

export function findActivePortalNav(pathname: string): {
  groupTitle: string;
  parentLabel?: string;
  item: { href: string; label: string; module: string };
} | null {
  if (pathname.startsWith("/value-investing")) {
    return {
      groupTitle: "Assets & Holdings",
      item: { href: "/value-investing", label: "Stock Detail", module: "Mod 1" },
    };
  }
  for (const group of PORTAL_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.subItems) {
        const sub = item.subItems.find((s) => pathname === s.href);
        if (sub) {
          return {
            groupTitle: group.title,
            parentLabel: item.label,
            item: { href: sub.href, label: sub.label, module: sub.module },
          };
        }
      } else if (isNavItemActive(item.href, pathname)) {
        return {
          groupTitle: group.title,
          item: { href: item.href, label: item.label, module: item.module },
        };
      }
    }
  }
  return null;
}

interface AppSidebarProps {
  user: UserInfo;
  onProvisionClick: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AppSidebar({ user, onProvisionClick, onLogout }: AppSidebarProps) {
  const pathname = usePathname();
  const { clients, activeClientId, activeClient, setActiveClientId } = useAuth();
  const { enabled: blueprintOn, toggle: toggleBlueprint } = useBlueprint();
  const { isMobile, setOpenMobile } = useSidebar();
  const [searchQuery, setSearchQuery] = React.useState("");

  const initials = React.useMemo(() => getInitials(user.full_name), [user.full_name]);

  const filteredGroups = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return PORTAL_NAV_GROUPS;
    return PORTAL_NAV_GROUPS.map((group) => {
      const groupMatches = group.title.toLowerCase().includes(q);
      const items = group.items
        .map((item) => {
          const itemMatches =
            groupMatches ||
            item.label.toLowerCase().includes(q) ||
            item.module.toLowerCase().includes(q);
          if (item.subItems) {
            const matchedSubs = item.subItems.filter(
              (sub) =>
                itemMatches ||
                sub.label.toLowerCase().includes(q) ||
                sub.module.toLowerCase().includes(q)
            );
            if (matchedSubs.length === 0) return null;
            return { ...item, subItems: matchedSubs };
          }
          return itemMatches ? item : null;
        })
        .filter((x): x is PortalNavItem => x !== null);
      return { ...group, items };
    }).filter((group) => group.items.length > 0);
  }, [searchQuery]);

  return (
    <Sidebar collapsible="icon" className="no-print">
      <SidebarHeader className="gap-2 border-b border-sidebar-border pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            {user.role === "advisor" ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    tooltip={activeClient ? `Client: ${activeClient.full_name}` : "Switch Client"}
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  >
                    <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-xs">
                      <Compass className="size-4" />
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-bold tracking-tight">TrueYield OS</span>
                      <span className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                        {activeClient ? activeClient.full_name : "Private Advisory Portal"}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-lg"
                  align="start"
                  side={isMobile ? "bottom" : "right"}
                  sideOffset={4}
                >
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Clients
                  </DropdownMenuLabel>
                  {clients.length === 0 ? (
                    <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                      No clients provisioned yet
                    </DropdownMenuItem>
                  ) : (
                    clients.map((client) => {
                      const isSelected = client.id === activeClientId;
                      return (
                        <DropdownMenuItem
                          key={client.id}
                          onSelect={() => {
                            if (client.id !== activeClientId) {
                              setActiveClientId(client.id);
                              toast.success(`Switched to ${client.full_name}`);
                            }
                            setOpenMobile(false);
                          }}
                          className="gap-2 p-2"
                        >
                          <div className="flex size-6 shrink-0 items-center justify-center rounded-sm border bg-muted text-[10px] font-semibold">
                            {getInitials(client.full_name) || "CL"}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{client.full_name}</div>
                            <div className="truncate font-mono text-[10px] text-muted-foreground">
                              {client.client_code} · {client.city}
                            </div>
                          </div>
                          {isSelected && <Check className="ml-auto size-4 shrink-0 text-primary" />}
                        </DropdownMenuItem>
                      );
                    })
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => {
                      setOpenMobile(false);
                      onProvisionClick();
                    }}
                    className="gap-2 p-2"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                      <UserPlus className="size-3.5" />
                    </div>
                    <div className="font-medium text-muted-foreground">
                      Provision Client Offline
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <SidebarMenuButton size="lg" asChild tooltip="TrueYield OS">
                <Link href="/dashboard" onClick={() => setOpenMobile(false)}>
                  <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-xs">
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
            )}
          </SidebarMenuItem>
        </SidebarMenu>
        <SearchForm query={searchQuery} onQueryChange={setSearchQuery} />
      </SidebarHeader>

      <SidebarContent className="gap-0">
        {filteredGroups.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            No matching sections for &ldquo;{searchQuery}&rdquo;
          </div>
        ) : (
          filteredGroups.map((group) => (
            <Collapsible
              key={group.title}
              title={group.title}
              defaultOpen
              className="group/collapsible"
            >
              <SidebarGroup className="py-1.5">
                <SidebarGroupLabel
                  asChild
                  className="group/label text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-xs font-semibold uppercase tracking-wider"
                >
                  <CollapsibleTrigger>
                    {group.title}
                    <ChevronRight className="ml-auto size-3.5 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                  </CollapsibleTrigger>
                </SidebarGroupLabel>
                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        if (item.subItems && item.subItems.length > 0) {
                          const hasActiveSub = item.subItems.some((sub) => pathname === sub.href);
                          return (
                            <Collapsible
                              key={item.label}
                              defaultOpen
                              className="group/subcollapsible"
                            >
                              <SidebarMenuItem>
                                <CollapsibleTrigger asChild>
                                  <SidebarMenuButton
                                    isActive={hasActiveSub}
                                    tooltip={item.label}
                                  >
                                    <Icon className={hasActiveSub ? undefined : GROUP_ICON_COLORS[group.title]} />
                                    <span>{item.label}</span>
                                    <ChevronRight className="ml-auto size-3.5 transition-transform group-data-[state=open]/subcollapsible:rotate-90" />
                                  </SidebarMenuButton>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                  <SidebarMenuSub>
                                    {item.subItems.map((sub) => {
                                      const SubIcon = sub.icon;
                                      const subActive = pathname === sub.href;
                                      return (
                                        <SidebarMenuSubItem key={sub.href}>
                                          <SidebarMenuSubButton asChild isActive={subActive}>
                                            <Link
                                              href={sub.href}
                                              onClick={() => setOpenMobile(false)}
                                            >
                                              <SubIcon />
                                              <span>{sub.label}</span>
                                            </Link>
                                          </SidebarMenuSubButton>
                                        </SidebarMenuSubItem>
                                      );
                                    })}
                                  </SidebarMenuSub>
                                </CollapsibleContent>
                              </SidebarMenuItem>
                            </Collapsible>
                          );
                        }

                        const active = isNavItemActive(item.href, pathname);
                        return (
                          <SidebarMenuItem key={item.href}>
                            <SidebarMenuButton
                              asChild
                              isActive={active}
                              tooltip={item.label}
                              className="pr-14 group-data-[collapsible=icon]:pr-2"
                            >
                              <Link href={item.href} onClick={() => setOpenMobile(false)}>
                                <Icon className={active ? undefined : GROUP_ICON_COLORS[group.title]} />
                                <span>{item.label}</span>
                              </Link>
                            </SidebarMenuButton>
                            <SidebarMenuBadge
                              className={`font-mono text-[10px] ${
                                active
                                  ? "text-sidebar-primary-foreground/80"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {item.module}
                            </SidebarMenuBadge>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          ))
        )}
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/20 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-sky-500/10 p-2 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-emerald-600 to-teal-600 font-semibold text-white shadow-xs"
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
