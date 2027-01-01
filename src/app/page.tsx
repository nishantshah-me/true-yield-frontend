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
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Compass className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-foreground">
                  TrueYield OS
                </span>
                <Badge variant="secondary" className="hidden text-[10px] sm:inline-flex">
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
          className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8"
        >
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">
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
        <section className="grid grid-cols-1 gap-4 rounded-2xl border bg-secondary/40 p-6 md:grid-cols-2">
          <div className="space-y-2">
            <Badge variant="outline" className="border-primary/30 text-primary">
              Tier 1 · Open Public Utility
            </Badge>
            <h2 className="text-lg font-semibold">FD Litmus Test &amp; Loan Audit</h2>
            <p className="text-sm text-muted-foreground">
              Free, unauthenticated verification of insurance policies, ULIPs, guaranteed-income
              plans, and consumer loans using exact post-cost, post-tax compounding math.
            </p>
          </div>
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4">
            <div className="space-y-1">
              <Badge variant="secondary">Tier 2 · Offline Private Advisory</Badge>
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
