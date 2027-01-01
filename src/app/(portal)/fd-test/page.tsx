"use client";

import * as React from "react";
import { FileCheck2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { FDLitmusEngine } from "@/components/fd-litmus-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, type FDAuditFinding } from "@/lib/api";
import { formatINR, formatPct } from "@/lib/finance-math";

export default function PortalFDTestPage() {
  const [findings, setFindings] = React.useState<FDAuditFinding[]>([]);

  const loadFindings = React.useCallback(async () => {
    try {
      const list = await api.listFindings();
      setFindings(list);
    } catch {
      // handled silently
    }
  }, []);

  React.useEffect(() => {
    void loadFindings();
  }, [loadFindings]);

  const toggleReport = async (f: FDAuditFinding) => {
    try {
      await api.updateFinding(f.id, { include_in_report: !f.include_in_report });
      void loadFindings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const removeFinding = async (id: number) => {
    try {
      await api.deleteFinding(id);
      toast.success("Finding removed");
      void loadFindings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Module 0 · Scoped to Active Client File
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Client Pitch Audit (FD Litmus Test)</h1>
        <p className="text-sm text-muted-foreground">
          Evaluate any incoming bank pitch, policy, or loan and attach findings directly to the
          client&apos;s printable Advisory Report.
        </p>
      </div>

      <FDLitmusEngine portalMode onFindingSaved={loadFindings} />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCheck2 className="size-4 text-primary" />
            Saved Findings in Client File ({findings.length})
          </CardTitle>
          <CardDescription>
            Toggle which findings are included when exporting the PDF Client Advisory Report.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product / Pitch</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">XIRR</TableHead>
                <TableHead className="text-right">FD Rate</TableHead>
                <TableHead className="text-right">Wealth Gap</TableHead>
                <TableHead>Verdict</TableHead>
                <TableHead className="text-center">In Report</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-xs tabular-nums">
              {findings.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-sans">
                    <p className="font-semibold">{f.product_name}</p>
                    {f.advisor_note && (
                      <p className="text-[11px] text-muted-foreground">{f.advisor_note}</p>
                    )}
                  </TableCell>
                  <TableCell className="uppercase text-[11px]">{f.mode}</TableCell>
                  <TableCell className="text-right font-semibold">{formatPct(f.product_xirr_pct)}</TableCell>
                  <TableCell className="text-right">{formatPct(f.effective_fd_rate_pct)}</TableCell>
                  <TableCell
                    className={`text-right font-semibold ${
                      f.wealth_gap_vs_fd >= 0 ? "text-emerald-700" : "text-[#c35b3f]"
                    }`}
                  >
                    {formatINR(f.wealth_gap_vs_fd, true)}
                  </TableCell>
                  <TableCell className="font-sans">
                    <Badge variant={f.passed ? "outline" : "destructive"} className="text-[10px]">
                      {f.verdict}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={f.include_in_report}
                      onCheckedChange={() => toggleReport(f)}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeFinding(f.id)}
                    >
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {findings.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-muted-foreground font-sans">
                    No findings saved yet. Use the button above to attach an audit.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
