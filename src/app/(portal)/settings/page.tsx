"use client";

import * as React from "react";
import {
  Bell,
  CheckCircle2,
  KeyRound,
  Mail,
  MessageSquare,
  Save,
  Settings,
  Target,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { AccountsVaultTab } from "@/components/accounts-vault-tab";
import { useAuth } from "@/components/auth-provider";
import { FamilyMembersTab } from "@/components/family-members-tab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

const BENCHMARK_PRESETS = [12, 14, 15, 18, 20, 25];

type SettingsTab = "benchmark" | "mandate" | "notifications" | "accounts" | "family";

const SETTINGS_TABS: {
  id: SettingsTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "benchmark", label: "Benchmark", icon: Target },
  { id: "mandate", label: "Mandate Defaults", icon: Settings },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "accounts", label: "Accounts & Vault", icon: KeyRound },
  { id: "family", label: "Family Members", icon: Users },
];

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("benchmark");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [clientCode, setClientCode] = React.useState("");
  const [benchmarkPct, setBenchmarkPct] = React.useState(15);
  const [taxBracketPct, setTaxBracketPct] = React.useState(30);
  const [surplusCash, setSurplusCash] = React.useState(1500000);
  const [riskProfile, setRiskProfile] = React.useState("Balanced Growth");
  const [notificationPhone, setNotificationPhone] = React.useState("");
  const [notificationEmail, setNotificationEmail] = React.useState("");
  const [smsEnabled, setSmsEnabled] = React.useState(false);
  const [emailEnabled, setEmailEnabled] = React.useState(false);
  const [advisorNotes, setAdvisorNotes] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "benchmark" ||
        tabParam === "mandate" ||
        tabParam === "notifications" ||
        tabParam === "accounts" ||
        tabParam === "family"
      ) {
        setActiveTab(tabParam);
      }
    }
    api
      .getClientConfig()
      .then((cfg) => {
        setClientCode(cfg.client_code);
        setBenchmarkPct(cfg.equity_hurdle_pct);
        setTaxBracketPct(cfg.tax_bracket_pct);
        setSurplusCash(cfg.surplus_cash);
        setRiskProfile(cfg.risk_profile);
        setNotificationPhone(cfg.notification_phone ?? "");
        setNotificationEmail(cfg.notification_email ?? "");
        setSmsEnabled(Boolean(cfg.sms_notifications_enabled));
        setEmailEnabled(Boolean(cfg.email_notifications_enabled));
        setAdvisorNotes(cfg.advisor_notes ?? "");
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load config"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (smsEnabled && !notificationPhone.trim()) {
      setActiveTab("notifications");
      toast.error("Enter a mobile number to enable SMS notifications.");
      return;
    }
    if (emailEnabled && !notificationEmail.trim()) {
      setActiveTab("notifications");
      toast.error("Enter an email address to enable email notifications.");
      return;
    }
    setSaving(true);
    try {
      const updated = await api.updateClientConfig({
        equity_hurdle_pct: Number(benchmarkPct),
        tax_bracket_pct: Number(taxBracketPct),
        surplus_cash: Number(surplusCash),
        risk_profile: riskProfile,
        notification_phone: notificationPhone.trim(),
        notification_email: notificationEmail.trim(),
        sms_notifications_enabled: smsEnabled,
        email_notifications_enabled: emailEnabled,
        advisor_notes: advisorNotes,
      });
      setBenchmarkPct(updated.equity_hurdle_pct);
      setTaxBracketPct(updated.tax_bracket_pct);
      setSurplusCash(updated.surplus_cash);
      setRiskProfile(updated.risk_profile);
      setNotificationPhone(updated.notification_phone ?? "");
      setNotificationEmail(updated.notification_email ?? "");
      setSmsEnabled(Boolean(updated.sms_notifications_enabled));
      setEmailEnabled(Boolean(updated.email_notifications_enabled));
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
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading portal config...
      </div>
    );
  }

  return (
    <div className={activeTab === "accounts" ? "max-w-5xl space-y-6" : "max-w-3xl space-y-6"}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Portal Configuration {clientCode ? `· ${clientCode}` : ""}
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Config &amp; Benchmark</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage your target return benchmark, mandate defaults, alert preferences, and encrypted
          accounts vault.
        </p>
      </div>

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex w-full flex-wrap gap-1 rounded-xl border bg-muted/40 p-1 sm:w-auto"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const hasEnabledChannel = tab.id === "notifications" && (smsEnabled || emailEnabled);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all sm:flex-none ${
                isActive
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span>{tab.label}</span>
              {hasEnabledChannel && (
                <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {activeTab === "accounts" ? (
        <div role="tabpanel">
          <AccountsVaultTab />
        </div>
      ) : activeTab === "family" ? (
        <div role="tabpanel">
          <FamilyMembersTab />
        </div>
      ) : (
      <form onSubmit={handleSave} className="space-y-5">
        {activeTab === "benchmark" && (
          <Card role="tabpanel" className="border-primary/20 shadow-xs">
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
                <Badge variant="outline" className="px-2.5 py-1 font-mono text-sm">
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

              <div className="flex items-start gap-2 rounded-lg bg-secondary/60 p-3 text-xs text-muted-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                <p>
                  The public <strong>FD Litmus Test</strong> remains exclusively on the landing page
                  for general visitors. Inside this portal, every holding and deal is evaluated
                  strictly against your <strong>{benchmarkPct}% benchmark</strong>.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "mandate" && (
          <Card role="tabpanel" className="shadow-xs">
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
                  rows={4}
                  value={advisorNotes}
                  onChange={(e) => setAdvisorNotes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "notifications" && (
          <Card role="tabpanel" className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="size-4 text-primary" />
                Alert &amp; Notification Settings
              </CardTitle>
              <CardDescription>
                Configure where SMS and email notifications should be sent for threshold alerts,
                below-benchmark holdings, and strong-buy signals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5 rounded-lg border bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="sms-notifications-toggle"
                      className="flex items-center gap-2 text-sm font-medium"
                    >
                      <MessageSquare className="size-4 text-muted-foreground" />
                      SMS Notifications
                    </Label>
                    <Switch
                      id="sms-notifications-toggle"
                      checked={smsEnabled}
                      onCheckedChange={setSmsEnabled}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="notification-phone" className="text-xs text-muted-foreground">
                      Mobile Number
                    </Label>
                    <Input
                      id="notification-phone"
                      type="tel"
                      placeholder="+91 98201 44510"
                      className="font-mono"
                      value={notificationPhone}
                      onChange={(e) => setNotificationPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2.5 rounded-lg border bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="email-notifications-toggle"
                      className="flex items-center gap-2 text-sm font-medium"
                    >
                      <Mail className="size-4 text-muted-foreground" />
                      Email Notifications
                    </Label>
                    <Switch
                      id="email-notifications-toggle"
                      checked={emailEnabled}
                      onCheckedChange={setEmailEnabled}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="notification-email" className="text-xs text-muted-foreground">
                      Notification Email
                    </Label>
                    <Input
                      id="notification-email"
                      type="email"
                      placeholder="alerts@domain.com"
                      value={notificationEmail}
                      onChange={(e) => setNotificationEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                Preferences are saved to your profile for automated alert delivery.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3.5 shadow-xs">
          <p className="text-xs text-muted-foreground">
            Changes across all tabs are saved together.
          </p>
          <Button type="submit" disabled={saving}>
            <Save className="size-4" />
            {saving ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </form>
      )}
    </div>
  );
}
