"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-primary">
          <Lock className="size-3" />
          Private Advisory Portal
        </div>
        <DialogTitle>Offline-Provisioned Client Sign-In</DialogTitle>
        <DialogDescription>
          TrueYield OS has no public registration or self-signup flow. Accounts are provisioned
          directly by your advisor after an offline portfolio onboarding session.
        </DialogDescription>
      </DialogHeader>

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

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <ShieldCheck className="size-4" />
            {submitting ? "Signing in..." : "Enter Client Portal"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
