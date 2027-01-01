"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ClientSignInModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ClientSignInModal({ open, onOpenChange }: ClientSignInModalProps) {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.full_name}`);
      onOpenChange(false);
      router.push("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
        <SheetHeader className="p-0 pb-4 pr-6">
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-primary">
            <Lock className="size-3" />
            Private Advisory Portal
          </div>
          <SheetTitle>Offline-Provisioned Client Sign-In</SheetTitle>
          <SheetDescription>
            TrueYield OS has no public registration or self-signup flow. Accounts are provisioned
            directly by your advisor after an offline portfolio onboarding session.
          </SheetDescription>
        </SheetHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signin-email">Email Address</Label>
          <Input
            id="signin-email"
            type="email"
            required
            placeholder="name@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signin-password">Password</Label>
          <Input
            id="signin-password"
            type="password"
            required
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="rounded-lg border border-dashed bg-muted/50 p-3 text-xs">
          <div className="mb-2 flex items-center gap-1.5 font-semibold text-foreground">
            <KeyRound className="size-3.5 text-primary" />
            Demo Offline-Provisioned Accounts
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setEmail("rohan.mehta@trueyield.in");
                setPassword("Client@TrueYield2027");
              }}
            >
              Fill Client Demo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setEmail("advisor@trueyield.in");
                setPassword("Advisor@TrueYield2027");
              }}
            >
              Fill Advisor Demo
            </Button>
          </div>
        </div>

        <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <ShieldCheck className="size-4" />
            {submitting ? "Signing in..." : "Enter Client Portal"}
          </Button>
        </SheetFooter>
      </form>
      </SheetContent>
    </Sheet>
  );
}
