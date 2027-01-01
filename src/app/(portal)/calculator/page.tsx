"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, Building2, Landmark, type LucideIcon } from "lucide-react";

import { DebtRecalibrationCalculator } from "@/components/calculators/debt-recalibration-calculator";
import { RealEstateCalculator } from "@/components/calculators/real-estate-calculator";
import { ValueAlgoCalculator } from "@/components/calculators/value-algo-calculator";

type CalculatorTabId = "real-estate" | "debt" | "value-algo";

interface CalculatorTabDef {
  id: CalculatorTabId;
  label: string;
  description: string;
  icon: LucideIcon;
}

const CALCULATOR_TABS: readonly CalculatorTabDef[] = [
  {
    id: "real-estate",
    label: "Mumbai Real Estate",
    description: "Pre-EMI drag & leveraged XIRR",
    icon: Building2,
  },
  {
    id: "debt",
    label: "Debt Recalibrations",
    description: "After-tax prepayment waterfall",
    icon: Landmark,
  },
  {
    id: "value-algo",
    label: "Value Algo",
    description: "Trigger automation & kill-switch",
    icon: Activity,
  },
] as const;

function parseTabParam(raw: string | null): CalculatorTabId {
  if (raw === "debt" || raw === "value-algo" || raw === "real-estate") {
    return raw;
  }
  return "real-estate";
}

function CalculatorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseTabParam(searchParams.get("tab"));
  const tabRefs = React.useRef<Record<CalculatorTabId, HTMLButtonElement | null>>({
    "real-estate": null,
    debt: null,
    "value-algo": null,
  });

  const selectTab = React.useCallback(
    (tabId: CalculatorTabId) => {
      router.replace(`/calculator?tab=${tabId}`, { scroll: false });
    },
    [router]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = CALCULATOR_TABS.findIndex((t) => t.id === activeTab);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % CALCULATOR_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + CALCULATOR_TABS.length) % CALCULATOR_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = CALCULATOR_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = CALCULATOR_TABS[nextIndex];
      selectTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Advisory Tools &amp; Decision Engines
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Calculator</h1>
        <p className="text-sm text-muted-foreground">
          Run Mumbai real estate cash-flow modeling, debt recalibration waterfalls, and
          value-triggered algo workflows in one workspace.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-border overflow-x-auto">
        <div
          role="tablist"
          aria-label="Calculator tools"
          onKeyDown={handleKeyDown}
          className="flex min-w-max items-center gap-1"
        >
          {CALCULATOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`calculator-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`calculator-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                className={`group relative flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-t-md ${
                  isActive
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                <Icon
                  className={`size-4 shrink-0 transition-colors ${
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Panel */}
      <div
        id={`calculator-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`calculator-tab-${activeTab}`}
        tabIndex={0}
        className="focus-visible:outline-none"
      >
        {activeTab === "real-estate" && <RealEstateCalculator />}
        {activeTab === "debt" && <DebtRecalibrationCalculator />}
        {activeTab === "value-algo" && <ValueAlgoCalculator />}
      </div>
    </div>
  );
}

export default function CalculatorPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading Calculator...
        </div>
      }
    >
      <CalculatorContent />
    </React.Suspense>
  );
}
