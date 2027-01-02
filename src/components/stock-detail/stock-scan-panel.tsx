"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ListChecks,
  Plus,
  ScanSearch,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api, type EquityThesisData, type StockChecklistQuestion } from "@/lib/api";

const CATEGORIES = [
  "Business & Moat",
  "Financials & Capital",
  "Balance Sheet",
  "Management & Governance",
  "Filings & Guidance",
  "Valuation & Risks",
];

interface StockScanPanelProps {
  stock: EquityThesisData;
  scanning: boolean;
  onRunScan: () => void;
}

export function StockScanPanel({ stock, scanning, onRunScan }: StockScanPanelProps) {
  const [questions, setQuestions] = React.useState<StockChecklistQuestion[]>([]);
  const [showManager, setShowManager] = React.useState(false);
  const [newCategory, setNewCategory] = React.useState(CATEGORIES[0]);
  const [newQuestion, setNewQuestion] = React.useState("");
  const [savingQuestion, setSavingQuestion] = React.useState(false);

  const loadChecklist = React.useCallback(async () => {
    try {
      const list = await api.listChecklistQuestions();
      setQuestions(list);
    } catch {
      // Non-fatal on initial mount
    }
  }, []);

  React.useEffect(() => {
    void loadChecklist();
  }, [loadChecklist]);

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    setSavingQuestion(true);
    try {
      const created = await api.createChecklistQuestion({
        category: newCategory,
        question: newQuestion.trim(),
      });
      setQuestions((prev) => [...prev, created]);
      setNewQuestion("");
      toast.success("Checklist question added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add question");
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleToggleActive = async (q: StockChecklistQuestion) => {
    try {
      const updated = await api.updateChecklistQuestion(q.id, { is_active: !q.is_active });
      setQuestions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update question");
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    try {
      await api.deleteChecklistQuestion(id);
      setQuestions((prev) => prev.filter((item) => item.id !== id));
      toast.success("Checklist question removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove question");
    }
  };

  const scanResults = stock.scan_results ?? [];
  const passCount = scanResults.filter((r) => r.verdict === "Pass").length;
  const watchCount = scanResults.filter((r) => r.verdict === "Watch").length;
  const flagCount = scanResults.filter((r) => r.verdict === "Flag").length;
  const activeQuestionsCount = questions.filter((q) => q.is_active).length;

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
              AI Stock Analysis Scan &amp; Advisor Checklist
            </CardTitle>
            <CardDescription>
              Runs AI analysis on {stock.ticker} across your{" "}
              {activeQuestionsCount || scanResults.length} advisor checklist questions using
              financials, DCF, audits, and uploaded Annual Reports / filings.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowManager((prev) => !prev)}
            >
              <ListChecks className="size-3.5" />
              {showManager ? "Hide Checklist" : `Manage Checklist (${questions.length})`}
            </Button>
            <Button type="button" size="sm" onClick={onRunScan} disabled={scanning}>
              <ScanSearch className="size-3.5" />
              {scanning ? "Scanning..." : scanResults.length > 0 ? "Re-run Scan" : "Scan Stock"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Advisor Checklist Manager */}
        {showManager && (
          <div className="rounded-xl border bg-muted/25 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold">
                Advisor Stock Analysis Checklist Questions
              </p>
              <span className="text-[11px] text-muted-foreground">
                Active questions are answered whenever you click Scan
              </span>
            </div>

            <div className="space-y-2">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-xs"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={q.is_active}
                      onChange={() => void handleToggleActive(q)}
                      className="size-3.5 accent-primary shrink-0"
                    />
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {q.category}
                    </Badge>
                    <span
                      className={`truncate ${q.is_active ? "text-foreground" : "text-muted-foreground line-through"}`}
                      title={q.question}
                    >
                      {q.question}
                    </span>
                  </label>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-7 shrink-0"
                    onClick={() => void handleDeleteQuestion(q.id)}
                    aria-label="Delete checklist question"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddQuestion} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="sm:col-span-3 h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <Input
                className="sm:col-span-7 h-8 text-xs"
                placeholder="Add a question for AI to answer on any stock (e.g., What is the working capital cycle?)"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                required
              />
              <Button type="submit" size="sm" className="sm:col-span-2 h-8" disabled={savingQuestion}>
                <Plus className="size-3.5" />
                Add
              </Button>
            </form>
          </div>
        )}

        {/* Scan Results */}
        {scanResults.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed bg-muted/20 py-8 text-center">
            <ScanSearch className="size-6 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-xs font-semibold">No AI Scan run for {stock.ticker} yet</p>
              <p className="text-[11px] text-muted-foreground max-w-md">
                Click <strong>Scan Stock</strong> to evaluate {stock.company_name} against your
                advisor checklist and uploaded company filings.
              </p>
            </div>
            <Button type="button" size="sm" onClick={onRunScan} disabled={scanning}>
              <ScanSearch className="size-3.5" />
              {scanning ? "Scanning..." : "Run AI Checklist Scan"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-emerald-700 text-white text-[10px]">
                  {passCount} Pass
                </Badge>
                <Badge
                  variant="outline"
                  className="border-amber-500/60 text-amber-700 dark:text-amber-300 text-[10px]"
                >
                  {watchCount} Watch
                </Badge>
                {flagCount > 0 && (
                  <Badge variant="destructive" className="text-[10px]">
                    {flagCount} Flag
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-muted-foreground">
                Last scanned:{" "}
                {new Date(scanResults[0].scanned_at).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {scanResults.map((sr) => (
                <div
                  key={sr.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    sr.verdict === "Pass"
                      ? "border-emerald-700/25 bg-emerald-50/30 dark:bg-emerald-950/15"
                      : sr.verdict === "Flag"
                        ? "border-[#c35b3f]/35 bg-[#c35b3f]/5"
                        : "border-amber-500/30 bg-amber-50/20 dark:bg-amber-950/10"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <Badge variant="outline" className="text-[10px]">
                        {sr.category}
                      </Badge>
                      <p className="text-xs font-semibold leading-snug">{sr.question}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {sr.verdict === "Pass" ? (
                        <CheckCircle2 className="size-4 text-emerald-700" />
                      ) : sr.verdict === "Flag" ? (
                        <XCircle className="size-4 text-[#c35b3f]" />
                      ) : (
                        <AlertCircle className="size-4 text-amber-600" />
                      )}
                      <span className="font-mono text-[11px] font-bold">
                        {sr.verdict} ({Math.round(sr.confidence_pct)}%)
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{sr.answer}</p>

                  {sr.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <span className="text-[10px] text-muted-foreground">Sources:</span>
                      {sr.sources.map((src, i) => (
                        <Badge key={i} variant="secondary" className="text-[9px] font-normal">
                          {src}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
