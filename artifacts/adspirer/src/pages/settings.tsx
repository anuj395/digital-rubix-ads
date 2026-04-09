import { useAuth } from "@/context/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Zap } from "lucide-react";

const PLAN_LABELS: Record<string, string> = {
  free: "Free — 15 calls/month",
  plus: "Plus — 150 calls/month",
  pro: "Pro — 600 calls/month",
  max: "Max — 3,000 calls/month",
};

export default function SettingsPage() {
  const { user } = useAuth();

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and subscription.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xl">
              {(user?.name ?? user?.email ?? "U").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-lg">{user?.name || "—"}</p>
              <p className="text-muted-foreground text-sm">{user?.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Subscription</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{PLAN_LABELS[data?.user?.plan ?? user?.plan ?? "free"] ?? "Free"}</p>
              <p className="text-muted-foreground text-sm">
                {data?.usage?.used ?? 0} of {data?.usage?.limit ?? 15} tool calls used this month
              </p>
            </div>
            <Link href="/pricing">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                <Zap className="w-3 h-3 mr-1" /> Upgrade
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Danger Zone</CardTitle></CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm mb-4">
            Deleting your account will remove all connected ad platforms and API keys permanently.
          </p>
          <Button variant="destructive" size="sm" disabled>
            Delete account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
