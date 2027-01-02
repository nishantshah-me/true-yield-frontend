"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Lock, ShieldCheck, SlidersHorizontal } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { useBlueprint } from "@/components/blueprint-provider";
import { ClientSignInModal } from "@/components/client-signin-modal";
import { FDLitmusEngine } from "@/components/fd-litmus-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function PublicLandingPage() {
  const { user } = useAuth();
  const { enabled: blueprintOn, toggle: toggleBlueprint } = useBlueprint();
  const [signInOpen, setSignInOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky top navbar */}
      <header className="sticky top-0 z-30 border-b border-primary/15 bg-card/85 backdrop-blur-md no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm">
              <Compass className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-foreground">
                  TrueYield OS
                </span>
                <Badge variant="secondary" className="hidden border border-primary/20 text-[10px] sm:inline-flex">
                  Master v3.0
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground leading-none">
                True Net Yield Operating System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={blueprintOn ? "default" : "outline"}
              size="sm"
              onClick={toggleBlueprint}
              title="Toggle Wireframe Blueprint Mode"
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden sm:inline">Blueprint</span>
            </Button>
            {user ? (
              <Button asChild size="sm">
                <Link href="/dashboard">
                  Open Client Portal
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => setSignInOpen(true)}>
                <Lock className="size-3.5" />
                Client Sign-In
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {/* PublicLandingHero */}
        <section
          data-blueprint="<PublicLandingHero/>"
          className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-teal-50/60 to-sky-50/80 p-6 shadow-sm sm:p-8 dark:border-emerald-800/50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-sky-950/40"
        >
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="size-3.5" />
              Tier 1 — Public Access · No Sign-Up Required
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Does that financial pitch actually beat a Bank FD?
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Agents and relationship managers pitch endowment policies, ULIPs, and structured plans
              using misleading absolute maturity figures. Enter any cash-flow schedule below to run
              an exact <span className="font-semibold text-foreground">Newton-Raphson XIRR</span>{" "}
              audit against a compounding Bank FD on identical dates.
            </p>
          </div>
        </section>

        {/* Public FD Litmus Test Engine */}
        <FDLitmusEngine />

        {/* Two-tier Operating Model Footer Card */}
        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-primary/15 bg-gradient-to-r from-emerald-50/60 via-card to-sky-50/60 p-6 md:grid-cols-2 dark:from-emerald-950/20 dark:via-card dark:to-sky-950/20">
          <div className="space-y-2">
            <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              Tier 1 · Open Public Utility
            </Badge>
            <h2 className="text-lg font-semibold">FD Litmus Test &amp; Loan Audit</h2>
            <p className="text-sm text-muted-foreground">
              Free, unauthenticated verification of insurance policies, ULIPs, guaranteed-income
              plans, and consumer loans using exact post-cost, post-tax compounding math.
            </p>
          </div>
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-blue-200/70 bg-card/90 p-4 shadow-xs dark:border-blue-800/40">
            <div className="space-y-1">
              <Badge variant="secondary" className="bg-blue-500/10 text-blue-700 dark:text-blue-300">Tier 2 · Offline Private Advisory</Badge>
              <h2 className="text-base font-semibold">Gated Client Wealth Portal</h2>
              <p className="text-xs text-muted-foreground">
                No self-serve SaaS signup. After an offline advisory review, clients receive
                private access to Value Investing DCF Dossiers, Mumbai Real Estate Pre-EMI
                Modeling, Portfolio 5-Star Audits, Debt Waterfalls, and Value-Triggered Algos.
              </p>
            </div>
            <div>
              {user ? (
                <Button asChild size="sm">
                  <Link href="/dashboard">
                    Go to Dashboard
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={() => setSignInOpen(true)}>
                  <Lock className="size-3.5" />
                  Sign In with Provisioned Account
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      <ClientSignInModal open={signInOpen} onOpenChange={setSignInOpen} />
    </div>
  );
}
