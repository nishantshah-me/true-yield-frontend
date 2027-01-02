"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import { AlertsBell } from "@/components/alerts-bell";
import { AppSidebar, findActivePortalNav } from "@/components/app-sidebar";
import { useAuth } from "@/components/auth-provider";
import { useBlueprint } from "@/components/blueprint-provider";
import { ClientSignInModal } from "@/components/client-signin-modal";
import { ProfileMenu } from "@/components/profile-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { api } from "@/lib/api";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, activeClientId, refreshClients } = useAuth();
  const { enabled: blueprintOn, toggle: toggleBlueprint } = useBlueprint();
  const pathname = usePathname();
  const router = useRouter();
  const [signInOpen, setSignInOpen] = React.useState(false);
  const [provisionOpen, setProvisionOpen] = React.useState(false);
  const [provisionForm, setProvisionForm] = React.useState({
    full_name: "",
    email: "",
    password: "",
    city: "Mumbai",
    risk_profile: "Balanced Growth",
    tax_bracket_pct: 30,
    fd_benchmark_pct: 7.0,
    equity_hurdle_pct: 15.0,
  });

  const activeNav = findActivePortalNav(pathname);
  const activeItem = activeNav?.item;

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out cleanly");
    router.push("/");
  };

  const handleProvisionClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.provisionClient(provisionForm);
      await refreshClients();
      toast.success(`Provisioned offline client account for ${provisionForm.full_name}`);
      setProvisionOpen(false);
      setProvisionForm({
        full_name: "",
        email: "",
        password: "",
        city: "Mumbai",
        risk_profile: "Balanced Growth",
        tax_bracket_pct: 30,
        fd_benchmark_pct: 7.0,
        equity_hurdle_pct: 15.0,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to provision client");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">Verifying private advisory session...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <Lock className="size-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Gated Client Advisory Portal</h1>
          <p className="text-sm text-muted-foreground">
            This workspace is restricted to offline-onboarded TrueYield OS clients and advisors.
            Sign in with your provisioned credentials or return to the public FD Litmus Test.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button type="button" onClick={() => setSignInOpen(true)}>
              Sign In to Portal
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back to Public FD Litmus Test</Link>
            </Button>
          </div>
        </div>
        <ClientSignInModal open={signInOpen} onOpenChange={setSignInOpen} />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar
        user={user}
        onProvisionClick={() => setProvisionOpen(true)}
        onLogout={handleLogout}
      />

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-primary/15 bg-card/85 px-4 backdrop-blur-md no-print">
          <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink asChild>
                    <Link href="/dashboard">
                      {activeNav?.groupTitle ?? "TrueYield OS"}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {activeNav?.parentLabel && (
                  <>
                    <BreadcrumbSeparator className="hidden md:block" />
                    <BreadcrumbItem className="hidden md:block">
                      <span>{activeNav.parentLabel}</span>
                    </BreadcrumbItem>
                  </>
                )}
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-medium">
                    {activeItem?.label ??
                      (pathname === "/clients"
                        ? "Clients"
                        : pathname === "/advisors"
                          ? "Advisors"
                          : "TrueYield OS")}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            {activeItem && (
              <span className="hidden rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary sm:inline">
                {activeItem.module}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AlertsBell key={`alerts-${activeClientId ?? "self"}`} />
            <ProfileMenu onLogout={handleLogout} />
            <Button
              type="button"
              variant={blueprintOn ? "default" : "outline"}
              size="sm"
              className="h-7 px-2.5 text-xs md:hidden"
              onClick={toggleBlueprint}
              aria-label="Toggle Blueprint Mode"
            >
              <SlidersHorizontal className="size-3.5" />
            </Button>
          </div>
        </header>

        <main key={`main-${activeClientId ?? "self"}`} className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </SidebarInset>

      {/* Advisor Offline Client Provisioning Sheet */}
      <Sheet open={provisionOpen} onOpenChange={setProvisionOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-lg">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Provision Client Account (Offline Onboarding)</SheetTitle>
            <SheetDescription>
              Create a private Tier-2 portal account for a client after an offline advisory session.
            </SheetDescription>
          </SheetHeader>
        <form onSubmit={handleProvisionClient} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                required
                value={provisionForm.full_name}
                onChange={(e) => setProvisionForm({ ...provisionForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email"
                required
                value={provisionForm.email}
                onChange={(e) => setProvisionForm({ ...provisionForm, email: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Initial Password (min 8 chars)</Label>
              <Input
                type="password"
                minLength={8}
                required
                value={provisionForm.password}
                onChange={(e) => setProvisionForm({ ...provisionForm, password: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>City</Label>
              <Input
                value={provisionForm.city}
                onChange={(e) => setProvisionForm({ ...provisionForm, city: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Tax Slab (%)</Label>
              <Input
                type="number"
                value={provisionForm.tax_bracket_pct}
                onChange={(e) =>
                  setProvisionForm({ ...provisionForm, tax_bracket_pct: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Benchmark (%)</Label>
              <Input
                type="number"
                step="0.5"
                min={1}
                max={50}
                value={provisionForm.equity_hurdle_pct}
                onChange={(e) =>
                  setProvisionForm({ ...provisionForm, equity_hurdle_pct: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
            <Button type="button" variant="ghost" onClick={() => setProvisionOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Provisioned Account</Button>
          </SheetFooter>
        </form>
        </SheetContent>
      </Sheet>
    </SidebarProvider>
  );
}
