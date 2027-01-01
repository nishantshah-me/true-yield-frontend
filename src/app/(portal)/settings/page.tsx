"use client";

import * as React from "react";
import { CheckCircle2, Save, Settings, Target } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

const BENCHMARK_PRESETS = [12, 14, 15, 18, 20, 25];

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [clientCode, setClientCode] = React.useState("");
  const [benchmarkPct, setBenchmarkPct] = React.useState(15);
  const [taxBracketPct, setTaxBracketPct] = React.useState(30);
  const [surplusCash, setSurplusCash] = React.useState(1500000);
  const [riskProfile, setRiskProfile] = React.useState("Balanced Growth");
  const [advisorNotes, setAdvisorNotes] = React.useState("");

  React.useEffect(() => {
    api
      .getClientConfig()
      .then((cfg) => {
        setClientCode(cfg.client_code);
        setBenchmarkPct(cfg.equity_hurdle_pct);
        setTaxBracketPct(cfg.tax_bracket_pct);
        setSurplusCash(cfg.surplus_cash);
        setRiskProfile(cfg.risk_profile);
        setAdvisorNotes(cfg.advisor_notes ?? "");
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load config"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateClientConfig({
        equity_hurdle_pct: Number(benchmarkPct),
        tax_bracket_pct: Number(taxBracketPct),
        surplus_cash: Number(surplusCash),
        risk_profile: riskProfile,
        advisor_notes: advisorNotes,
      });
      setBenchmarkPct(updated.equity_hurdle_pct);
      setTaxBracketPct(updated.tax_bracket_pct);
      setSurplusCash(updated.surplus_cash);
      setRiskProfile(updated.risk_profile);
      setAdvisorNotes(updated.advisor_notes ?? "");
      await refreshUser();
      toast.success(`Saved portal config — Benchmark set to ${updated.equity_hurdle_pct}%`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save config");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Loading portal config...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Portal Configuration {clientCode ? `· ${clientCode}` : ""}
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Config &amp; Benchmark</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Set your target annual return benchmark. All internal pass/fail checks across ROI Command,
          Portfolio &amp; Policy, and Real Estate compare net XIRR against this target.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <Card className="border-2 border-primary/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="size-4 text-primary" />
                  Internal Benchmark Target (%)
                </CardTitle>
                <CardDescription>
                  Assets with net XIRR at or above this rate are marked <strong>PASS</strong>;
                  assets below are flagged <strong>FAIL</strong>.
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-sm px-2.5 py-1">
                {benchmarkPct}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {BENCHMARK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBenchmarkPct(preset)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    Number(benchmarkPct) === preset
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>

            <div className="max-w-xs space-y-1.5">
              <Label htmlFor="benchmark-input">Custom Benchmark (% p.a.)</Label>
              <Input
                id="benchmark-input"
                type="number"
                step="0.5"
                min={1}
                max={50}
                required
                className="font-mono text-base"
                value={benchmarkPct}
                onChange={(e) => setBenchmarkPct(Number(e.target.value))}
              />
            </div>

            <div className="rounded-lg bg-secondary/60 p-3 text-xs text-muted-foreground flex items-start gap-2">
              <CheckCircle2 className="size-4 text-emerald-700 shrink-0 mt-0.5" />
              <p>
                The public <strong>FD Litmus Test</strong> remains exclusively on the landing page
                for general visitors. Inside this portal, every holding and deal is evaluated
                strictly against your <strong>{benchmarkPct}% benchmark</strong>.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings className="size-4 text-primary" />
              Client Mandate Defaults
            </CardTitle>
            <CardDescription>
              Used across Debt Recalibration, tax-adjusted returns, and advisory reports.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="tax-slab">Tax Slab (%)</Label>
                <Input
                  id="tax-slab"
                  type="number"
                  step="1"
                  min={0}
                  max={45}
                  className="font-mono"
                  value={taxBracketPct}
                  onChange={(e) => setTaxBracketPct(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="surplus-cash">Default Surplus Cash (₹)</Label>
                <Input
                  id="surplus-cash"
                  type="number"
                  step="50000"
                  min={0}
                  className="font-mono"
                  value={surplusCash}
                  onChange={(e) => setSurplusCash(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="risk-profile">Risk Profile</Label>
                <Input
                  id="risk-profile"
                  value={riskProfile}
                  onChange={(e) => setRiskProfile(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="advisor-notes">Mandate / Report Notes</Label>
              <Textarea
                id="advisor-notes"
                rows={3}
                value={advisorNotes}
                onChange={(e) => setAdvisorNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="size-4" />
                {saving ? "Saving..." : "Save Configuration"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
