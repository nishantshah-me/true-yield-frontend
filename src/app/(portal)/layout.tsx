"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Briefcase,
  Building2,
  Calculator,
  Compass,
  Landmark,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { useBlueprint } from "@/components/blueprint-provider";
import { ClientSignInModal } from "@/components/client-signin-modal";
import { Badge } from "@/components/ui/badge";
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
import { api } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/dashboard", label: "ROI Command", icon: LayoutDashboard, module: "Core" },
  { href: "/fd-test", label: "Client Pitch Audit", icon: Calculator, module: "Mod 0" },
  { href: "/value-investing", label: "Value Investing", icon: TrendingUp, module: "Mod 1" },
  { href: "/real-estate", label: "Mumbai Real Estate", icon: Building2, module: "Mod 2" },
  { href: "/portfolio", label: "Portfolio & Policy", icon: Briefcase, module: "Mod 3" },
  { href: "/debt", label: "Debt Recalibration", icon: Landmark, module: "Mod 4" },
  { href: "/algo-trading", label: "Value Algo Execution", icon: Activity, module: "Mod 5" },
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { enabled: blueprintOn, toggle: toggleBlueprint } = useBlueprint();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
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
    equity_hurdle_pct: 14.0,
  });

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
        equity_hurdle_pct: 14.0,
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
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex no-print">
        <div className="flex items-center gap-2.5 border-b px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="size-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight">TrueYield OS</span>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Private Advisory Portal
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-foreground/80 hover:bg-accent hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4" />
                  {item.label}
                </span>
                <span
                  className={`text-[10px] font-mono ${
                    active ? "text-white/75" : "text-muted-foreground"
                  }`}
                >
                  {item.module}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-3 space-y-2">
          <div className="rounded-lg bg-secondary/70 p-2.5 text-xs">
            <p className="font-semibold text-foreground truncate">{user.full_name}</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <Badge variant="outline" className="text-[10px] uppercase">
                {user.role}
              </Badge>
              {user.client_profile && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  {user.client_profile.client_code}
                </span>
              )}
            </div>
          </div>

          {user.role === "advisor" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={() => setProvisionOpen(true)}
            >
              <UserPlus className="size-3.5" />
              Provision Client Offline
            </Button>
          )}
          <div className="flex gap-1.5">
            <Button
              type="button"
              variant={blueprintOn ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={toggleBlueprint}
            >
              <SlidersHorizontal className="size-3.5" />
              Blueprint
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleLogout} title="Sign out">
              <LogOut className="size-3.5" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-64 bg-card p-4 shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold">TrueYield OS</span>
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="size-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      active ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                    }`}
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="size-3.5" /> Sign Out
            </Button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-background/95 px-4 py-2.5 backdrop-blur-sm lg:hidden no-print">
          <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <span className="text-sm font-bold">TrueYield OS</span>
          <Button type="button" variant={blueprintOn ? "default" : "outline"} size="sm" onClick={toggleBlueprint}>
            <SlidersHorizontal className="size-3.5" />
          </Button>
        </header>
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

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
          <div className="grid grid-cols-3 gap-3">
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
              <Label>FD Floor (%)</Label>
              <Input
                type="number"
                step="0.1"
                value={provisionForm.fd_benchmark_pct}
                onChange={(e) =>
                  setProvisionForm({ ...provisionForm, fd_benchmark_pct: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Equity Hurdle (%)</Label>
              <Input
                type="number"
                step="0.1"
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
    </div>
  );
}
