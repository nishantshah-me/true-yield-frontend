"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import { AppSidebar, PORTAL_NAV_ITEMS } from "@/components/app-sidebar";
import { useAuth } from "@/components/auth-provider";
import { useBlueprint } from "@/components/blueprint-provider";
import { ClientSignInModal } from "@/components/client-signin-modal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { api } from "@/lib/api";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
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

  const isStockDetail = pathname.startsWith("/value-investing");
  const activeItem = isStockDetail
    ? { href: "/value-investing", label: "Stock Detail", module: "Mod 1" }
    : PORTAL_NAV_ITEMS.find((item) => item.href === pathname);

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out cleanly");
    router.push("/");
  };

  const handleProvisionClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.provisionClient(provisionForm);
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
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur-sm no-print">
          <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
            <span className="truncate text-sm font-semibold">
              {activeItem?.label ?? "TrueYield OS"}
            </span>
            {activeItem && (
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                {activeItem.module}
              </span>
            )}
          </div>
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
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </SidebarInset>

      {/* Advisor Offline Client Provisioning Modal */}
      <Dialog open={provisionOpen} onOpenChange={setProvisionOpen}>
        <DialogHeader>
          <DialogTitle>Provision Client Account (Offline Onboarding)</DialogTitle>
          <DialogDescription>
            Create a private Tier-2 portal account for a client after an offline advisory session.
          </DialogDescription>
        </DialogHeader>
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
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setProvisionOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Provisioned Account</Button>
          </DialogFooter>
        </form>
      </Dialog>
    </SidebarProvider>
  );
}
