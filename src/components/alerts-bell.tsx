"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api, type DashboardSummary } from "@/lib/api";

export const ALERTS_REFRESH_EVENT = "trueyield:alerts-refresh";

export function notifyAlertsRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ALERTS_REFRESH_EVENT));
  }
}

export function AlertsBell() {
  const [open, setOpen] = React.useState(false);
  const [alerts, setAlerts] = React.useState<DashboardSummary["alerts"]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadAlerts = React.useCallback(async () => {
    try {
      const summary = await api.getDashboardSummary();
      setAlerts(summary.alerts ?? []);
    } catch {
      // Keep previous alerts silently on transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAlerts();
    const handleRefresh = () => {
      void loadAlerts();
    };
    window.addEventListener(ALERTS_REFRESH_EVENT, handleRefresh);
    return () => window.removeEventListener(ALERTS_REFRESH_EVENT, handleRefresh);
  }, [loadAlerts]);

  const criticalCount = alerts.filter((a) => a.severity === "critical").length;
  const totalCount = alerts.length;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => {
          setOpen(true);
          void loadAlerts();
        }}
        className="relative size-9 cursor-pointer"
        aria-label={
          totalCount > 0 ? `Actionable alerts (${totalCount})` : "Actionable alerts (none)"
        }
      >
        <Bell className="size-4" />
        {!loading && totalCount > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold leading-none text-white shadow-xs ${
              criticalCount > 0 ? "bg-destructive" : "bg-primary"
            }`}
          >
            {totalCount > 99 ? "99+" : totalCount}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
          <SheetHeader className="p-0 pb-4 pr-6 border-b">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-muted-foreground" />
              <SheetTitle>Actionable Alerts</SheetTitle>
              <Badge
                variant={criticalCount > 0 ? "destructive" : "outline"}
                className="font-mono text-[10px] tabular-nums"
              >
                {totalCount} {totalCount === 1 ? "alert" : "alerts"}
              </Badge>
            </div>
            <SheetDescription>
              Threshold flags across XIRR, fees, high-cost debt &amp; buy signals
            </SheetDescription>
          </SheetHeader>

          <div className="mt-4 space-y-2.5">
            {loading ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Checking advisory alerts...
              </div>
            ) : alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <CheckCircle2 className="size-8 text-emerald-600" />
                <p className="text-sm font-medium text-foreground">All clear</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Every holding meets your benchmark floor with no urgent debt or fee flags.
                </p>
              </div>
            ) : (
              alerts.map((alert, idx) => {
                const isCritical = alert.severity === "critical";
                const isWarning = alert.severity === "warning";
                return (
                  <Link
                    key={`${alert.category}-${idx}`}
                    href={alert.href}
                    onClick={() => setOpen(false)}
                    className="group block rounded-lg border bg-card p-3 transition-colors hover:border-border hover:bg-muted/40"
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md ${
                          isCritical
                            ? "bg-destructive/12 text-destructive"
                            : isWarning
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {isCritical || isWarning ? (
                          <AlertTriangle className="size-3.5" />
                        ) : (
                          <Sparkles className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {alert.category}
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <p className="text-xs font-semibold leading-snug text-foreground">
                          {alert.title}
                        </p>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          {alert.detail}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
