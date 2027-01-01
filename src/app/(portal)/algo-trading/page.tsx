"use client";

import * as React from "react";
import { OctagonAlert, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { api, type AlgoResponse, type AlgoStrategy } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

const TYPE_LABELS: Record<AlgoStrategy["strategy_type"], string> = {
  MOS_ACCUMULATION: "Margin-of-Safety Accumulation",
  COVERED_CALL: "Covered Call Yield Enhancement",
  CASH_SECURED_PUT: "Cash-Secured Put Writing",
};

export default function AlgoTradingPage() {
  const [data, setData] = React.useState<AlgoResponse | null>(null);
  const [toggling, setToggling] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const res = await api.listAlgoStrategies();
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load algo strategies");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleToggleStrategy = async (s: AlgoStrategy) => {
    const next = s.status === "LIVE" ? "PAUSED" : "LIVE";
    try {
      await api.updateAlgoStrategy(s.id, { status: next });
      toast.success(`${s.ticker} workflow ${next === "LIVE" ? "armed LIVE" : "PAUSED"}`);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to update strategy");
    }
  };

  const handleOrderMode = async (s: AlgoStrategy, mode: "GTT" | "TWAP") => {
    try {
      await api.updateAlgoStrategy(s.id, { order_mode: mode });
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mode update failed");
    }
  };

  const handleKillSwitch = async () => {
    if (!data) return;
    setToggling(true);
    const nextState = !data.kill_switch_active;
    try {
      await api.toggleKillSwitch(
        nextState,
        nextState
          ? "Emergency Master Kill-Switch engaged by advisor"
          : "Master Kill-Switch disarmed — ready for selective re-arming"
      );
      toast[nextState ? "error" : "success"](
        nextState
          ? "MASTER KILL-SWITCH ENGAGED — All strategies halted"
          : "Master Kill-Switch disarmed"
      );
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kill-switch error");
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Module 5 · Discipline Automation (Not Day Trading)
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Value-Triggered Algorithmic Execution</h1>
          <p className="text-sm text-muted-foreground">
            Connects Module 1 intrinsic price thresholds directly to broker GTT/TWAP execution
            workflows with a global emergency Master Kill-Switch.
          </p>
        </div>

        {/* Global Master Kill-Switch */}
        <Button
          type="button"
          size="lg"
          variant={data?.kill_switch_active ? "outline" : "destructive"}
          disabled={toggling || !data}
          onClick={handleKillSwitch}
          className="font-bold tracking-wide"
        >
          {data?.kill_switch_active ? (
            <>
              <ShieldCheck className="size-5 text-emerald-700" />
              Disarm Master Kill-Switch
            </>
          ) : (
            <>
              <OctagonAlert className="size-5" />
              Engage Master Kill-Switch
            </>
          )}
        </Button>
      </div>

      {data?.kill_switch_active && (
        <div className="rounded-xl border-2 border-[#c35b3f] bg-[#c35b3f]/10 p-4 flex items-center gap-3 text-sm font-semibold text-[#c35b3f]">
          <OctagonAlert className="size-5 shrink-0" />
          <div>
            GLOBAL MASTER KILL-SWITCH IS ACTIVE — All GTT/TWAP execution triggers are forcefully
            halted. ({data.last_toggled_reason})
          </div>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Active Live Workflows</p>
              <p className="font-mono text-2xl font-bold tabular-nums">
                {data.live_count} / {data.strategies.length}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Capital Governed</p>
              <p className="font-mono text-2xl font-bold tabular-nums">
                {formatINR(data.total_allocated_capital, true)}
              </p>
            </CardContent>
          </Card>
          <Card className="py-4">
            <CardContent className="space-y-1">
              <p className="text-xs text-muted-foreground">Safety State</p>
              <p
                className={`text-lg font-bold ${
                  data.kill_switch_active ? "text-[#c35b3f]" : "text-emerald-700"
                }`}
              >
                {data.kill_switch_active ? "HALTED (Kill-Switch ON)" : "ARMED (Normal)"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AlgoExecutionCards */}
      <div data-blueprint="<AlgoExecutionCards/>" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {data?.strategies.map((s) => (
          <Card
            key={s.id}
            className={`border-2 transition-colors ${
              s.status === "LIVE" ? "border-emerald-700/40" : "border-border"
            }`}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {TYPE_LABELS[s.strategy_type]}
                </Badge>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase ${
                      s.status === "LIVE" ? "text-emerald-700" : "text-muted-foreground"
                    }`}
                  >
                    {s.status}
                  </span>
                  <Switch
                    checked={s.status === "LIVE"}
                    disabled={data.kill_switch_active}
                    onCheckedChange={() => handleToggleStrategy(s)}
                  />
                </div>
              </div>
              <CardTitle className="mt-1 text-base">{s.ticker}</CardTitle>
              <CardDescription className="text-xs">{s.broker}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
              <div className="rounded-lg bg-secondary/50 p-2.5 flex items-start gap-2">
                <Zap className="size-3.5 text-[#ca9b4b] mt-0.5 shrink-0" />
                <span className="leading-relaxed">{s.trigger_rule}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                <div className="rounded border p-2">
                  <span className="font-sans text-[10px] text-muted-foreground">CMP / IV₀</span>
                  <p className="font-bold">
                    {formatINR(s.current_price)} / {formatINR(s.intrinsic_value)}
                  </p>
                </div>
                <div className="rounded border p-2">
                  <span className="font-sans text-[10px] text-muted-foreground">Trigger Strike</span>
                  <p className="font-bold text-primary">{formatINR(s.trigger_price)}</p>
                </div>
                <div className="rounded border p-2">
                  <span className="font-sans text-[10px] text-muted-foreground">Margin of Safety</span>
                  <p
                    className={`font-bold ${
                      s.margin_of_safety_pct >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                    }`}
                  >
                    {formatPct(s.margin_of_safety_pct, 1, true)}
                  </p>
                </div>
                <div className="rounded border p-2">
                  <span className="font-sans text-[10px] text-muted-foreground">Capital</span>
                  <p className="font-bold">{formatINR(s.allocated_capital, true)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-muted-foreground">Order Execution Mode</span>
                <div className="inline-flex rounded border bg-muted p-0.5">
                  {(["GTT", "TWAP"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleOrderMode(s, m)}
                      className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-mono font-semibold ${
                        s.order_mode === m
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {s.estimated_yield_bps > 0 && (
                <p className="text-[11px] text-emerald-700 font-medium">
                  Est. annualized option yield boost: +{(s.estimated_yield_bps / 100).toFixed(2)}%
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">{s.notes}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
