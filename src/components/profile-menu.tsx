"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, Save, ShieldCheck, UserCog, Users } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileMenu({ onLogout }: { onLogout: () => Promise<void> }) {
  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const [profileOpen, setProfileOpen] = React.useState(false);
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [profileForm, setProfileForm] = React.useState({
    full_name: "",
    email: "",
    phone: "",
    city: "",
  });

  const [passwordForm, setPasswordForm] = React.useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  if (!user) return null;

  const initials = getInitials(user.full_name) || "TY";

  const openProfileSheet = () => {
    setProfileForm({
      full_name: user.full_name,
      email: user.email,
      phone: user.client_profile?.phone ?? "",
      city: user.client_profile?.city ?? "",
    });
    setProfileOpen(true);
  };

  const openPasswordSheet = () => {
    setPasswordForm({
      current_password: "",
      new_password: "",
      confirm_password: "",
    });
    setPasswordOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.full_name.trim() || !profileForm.email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    setSavingProfile(true);
    try {
      await api.updateMe({
        full_name: profileForm.full_name.trim(),
        email: profileForm.email.trim(),
        ...(user.client_profile
          ? {
              phone: profileForm.phone.trim(),
              city: profileForm.city.trim(),
            }
          : {}),
      });
      await refreshUser();
      toast.success("Profile updated");
      setProfileOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new_password.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await api.resetPassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      toast.success("Password updated successfully");
      setPasswordOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8 rounded-full font-semibold text-xs"
            aria-label="Open profile menu"
            title={`${user.full_name} (${user.role})`}
          >
            {initials}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold leading-none truncate">{user.full_name}</p>
                <Badge variant="outline" className="px-1.5 py-0 text-[10px] uppercase shrink-0">
                  {user.role}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={openProfileSheet}>
            <UserCog className="size-4" />
            <span>Edit Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={openPasswordSheet}>
            <KeyRound className="size-4" />
            <span>Reset Password</span>
          </DropdownMenuItem>
          {user.role === "advisor" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => router.push("/clients")}>
                <Users className="size-4" />
                <span>Clients</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/advisors")}>
                <ShieldCheck className="size-4" />
                <span>Advisors</span>
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              void onLogout();
            }}
          >
            <LogOut className="size-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Profile Sheet */}
      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Edit Profile</SheetTitle>
            <SheetDescription>Update your account name, email, and contact details.</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="prof-name">Full Name</Label>
              <Input
                id="prof-name"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prof-email">Email</Label>
              <Input
                id="prof-email"
                type="email"
                required
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>
            {user.client_profile && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="prof-phone">Phone</Label>
                  <Input
                    id="prof-phone"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="prof-city">City</Label>
                  <Input
                    id="prof-city"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  />
                </div>
              </div>
            )}
            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setProfileOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProfile}>
                <Save className="size-4" />
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Reset Password Sheet */}
      <Sheet open={passwordOpen} onOpenChange={setPasswordOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto p-6 gap-0 sm:max-w-md">
          <SheetHeader className="p-0 pb-4 pr-6">
            <SheetTitle>Reset Password</SheetTitle>
            <SheetDescription>
              Verify your current password and set a new password (minimum 8 characters).
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="pwd-current">Current Password</Label>
              <Input
                id="pwd-current"
                type="password"
                required
                value={passwordForm.current_password}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, current_password: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pwd-new">New Password</Label>
              <Input
                id="pwd-new"
                type="password"
                minLength={8}
                required
                value={passwordForm.new_password}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, new_password: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pwd-confirm">Confirm New Password</Label>
              <Input
                id="pwd-confirm"
                type="password"
                minLength={8}
                required
                value={passwordForm.confirm_password}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirm_password: e.target.value })
                }
              />
            </div>
            <SheetFooter className="mt-6 flex-row justify-end gap-2 p-0">
              <Button type="button" variant="ghost" onClick={() => setPasswordOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPassword}>
                <KeyRound className="size-4" />
                {savingPassword ? "Updating..." : "Update Password"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
