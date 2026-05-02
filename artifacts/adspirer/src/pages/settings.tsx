import { useState } from "react";
import { useAuth } from "@/context/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Zap, User, Shield, CreditCard, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const PLAN_LABELS: Record<string, { label: string; calls: number; color: string }> = {
  free: { label: "Free", calls: 15, color: "bg-slate-100 text-slate-600" },
  plus: { label: "Plus", calls: 150, color: "bg-blue-100 text-blue-700" },
  pro:  { label: "Pro",  calls: 600, color: "bg-purple-100 text-purple-700" },
  max:  { label: "Max",  calls: 3000, color: "bg-amber-100 text-amber-700" },
};

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [showPwCurrent, setShowPwCurrent] = useState(false);
  const [showPwNew, setShowPwNew] = useState(false);

  const updateProfileMutation = useMutation({
    mutationFn: (name: string) =>
      fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name }),
      }).then((r) => r.json()),
    onSuccess: (result) => {
      if (result.error) {
        toast({ title: result.error, variant: "destructive" });
      } else {
        queryClient.invalidateQueries({ queryKey: ["me"] });
        queryClient.invalidateQueries({ queryKey: ["auth-user"] });
        toast({ title: "Profile updated" });
        setEditingName(false);
      }
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      fetch("/api/auth/change-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      }).then((r) => r.json()),
    onSuccess: (result) => {
      if (result.error) {
        toast({ title: result.error, variant: "destructive" });
      } else {
        toast({ title: "Password changed successfully" });
        setShowPasswordForm(false);
        setPwCurrent(""); setPwNew(""); setPwConfirm("");
      }
    },
    onError: () => toast({ title: "Failed to change password", variant: "destructive" }),
  });

  const handleChangePassword = () => {
    if (pwNew !== pwConfirm) { toast({ title: "New passwords don't match", variant: "destructive" }); return; }
    if (pwNew.length < 8) { toast({ title: "Password must be at least 8 characters", variant: "destructive" }); return; }
    changePasswordMutation.mutate({ currentPassword: pwCurrent, newPassword: pwNew });
  };

  const plan = data?.user?.plan ?? user?.plan ?? "free";
  const planInfo = PLAN_LABELS[plan] ?? PLAN_LABELS.free;
  const usage = data?.usage ?? { used: 0, limit: planInfo.calls };
  const usagePercent = Math.min(100, (usage.used / usage.limit) * 100);
  const displayName = data?.user?.name ?? user?.name ?? "";
  const email = data?.user?.email ?? user?.email ?? "";
  const initials = (displayName || email || "U").charAt(0).toUpperCase();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and preferences.</p>
      </div>

      <Card>
        <CardHeader className="flex-row items-center gap-2 pb-4">
          <User className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-2xl shadow-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-lg leading-tight">{displayName || "No name set"}</p>
              <p className="text-muted-foreground text-sm truncate">{email}</p>
              <Badge className={cn("mt-1.5 text-xs", planInfo.color)}>{planInfo.label} Plan</Badge>
            </div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="display-name">Display Name</Label>
              {editingName ? (
                <div className="flex gap-2">
                  <Input
                    id="display-name"
                    value={nameValue}
                    onChange={(e) => setNameValue(e.target.value)}
                    placeholder="Your name"
                    className="max-w-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") updateProfileMutation.mutate(nameValue);
                      if (e.key === "Escape") setEditingName(false);
                    }}
                    autoFocus
                  />
                  <Button
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => updateProfileMutation.mutate(nameValue)}
                    disabled={updateProfileMutation.isPending || !nameValue.trim()}
                  >
                    {updateProfileMutation.isPending ? "Saving…" : "Save"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingName(false)}>Cancel</Button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">{displayName || "Not set"}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => { setNameValue(displayName); setEditingName(true); }}
                  >
                    Edit
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label>Email Address</Label>
              <p className="text-sm text-muted-foreground">{email}</p>
              <p className="text-xs text-muted-foreground">Email cannot be changed. Contact support if needed.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-2 pb-4">
          <CreditCard className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-base">Subscription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold">{planInfo.label} Plan</p>
                <Badge className={cn("text-xs", planInfo.color)}>{planInfo.calls.toLocaleString()} calls/mo</Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                {usage.used} of {usage.limit} tool calls used this month
              </p>
            </div>
            {plan !== "max" && (
              <Link href="/billing" className="flex-shrink-0">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 w-full sm:w-auto">
                  <Zap className="w-3.5 h-3.5" /> Upgrade
                </Button>
              </Link>
            )}
          </div>
          <div className="space-y-1">
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all", usagePercent > 80 ? "bg-amber-500" : "bg-blue-600")}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            {usagePercent > 80 && (
              <p className="text-amber-600 text-xs">Running low — <Link href="/billing" className="underline">upgrade now</Link></p>
            )}
          </div>
          <div className="border-t pt-3">
            <p className="text-xs text-muted-foreground">
              View full billing details and plan comparison on the{" "}
              <Link href="/billing" className="text-blue-600 hover:underline">Billing page</Link>.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-2 pb-4">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-base">Security</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Password</p>
                <p className="text-xs text-muted-foreground">Change your account password</p>
              </div>
              <Button size="sm" variant="outline" className="text-xs" onClick={() => { setShowPasswordForm((v) => !v); setPwCurrent(""); setPwNew(""); setPwConfirm(""); }}>
                {showPasswordForm ? "Cancel" : "Change Password"}
              </Button>
            </div>
            {showPasswordForm && (
              <div className="space-y-3 pt-1 border-t">
                <div className="space-y-1.5">
                  <Label className="text-xs">Current password</Label>
                  <div className="relative">
                    <Input
                      type={showPwCurrent ? "text" : "password"}
                      value={pwCurrent}
                      onChange={(e) => setPwCurrent(e.target.value)}
                      placeholder="Your current password"
                      className="pr-9 text-sm"
                    />
                    <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPwCurrent((v) => !v)}>
                      {showPwCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">New password</Label>
                  <div className="relative">
                    <Input
                      type={showPwNew ? "text" : "password"}
                      value={pwNew}
                      onChange={(e) => setPwNew(e.target.value)}
                      placeholder="At least 8 characters"
                      className="pr-9 text-sm"
                    />
                    <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPwNew((v) => !v)}>
                      {showPwNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Confirm new password</Label>
                  <Input
                    type="password"
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    placeholder="Repeat new password"
                    className="text-sm"
                    onKeyDown={(e) => { if (e.key === "Enter") handleChangePassword(); }}
                  />
                </div>
                <Button size="sm" className="w-full" onClick={handleChangePassword} disabled={changePasswordMutation.isPending || !pwCurrent || !pwNew || !pwConfirm}>
                  {changePasswordMutation.isPending ? "Updating…" : "Update Password"}
                </Button>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between pt-2 border-t">
            <div>
              <p className="font-medium text-sm flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                Session Active
              </p>
              <p className="text-xs text-muted-foreground">Signed in as {email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-muted-foreground text-sm">
            Permanently delete your account and remove all connected ad platforms, API keys, and data. This cannot be undone.
          </p>
          {!confirmDelete ? (
            <Button variant="outline" size="sm" className="border-destructive text-destructive hover:bg-destructive/10" onClick={() => setConfirmDelete(true)}>
              Delete Account
            </Button>
          ) : (
            <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-destructive">Are you absolutely sure?</p>
              <p className="text-xs text-muted-foreground">This will permanently delete your account and all associated data.</p>
              <div className="flex gap-2">
                <Button variant="destructive" size="sm" disabled>Confirm Delete</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Cancel</Button>
              </div>
              <p className="text-xs text-muted-foreground">Contact support@digitalrubix.com to complete account deletion.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
