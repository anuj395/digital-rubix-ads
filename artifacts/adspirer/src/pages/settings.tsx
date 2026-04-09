import { useUser } from "@clerk/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ExternalLink, Zap } from "lucide-react";

const PLAN_LABELS: Record<string, string> = {
  free: "Free — 15 calls/month",
  plus: "Plus — 150 calls/month",
  pro: "Pro — 600 calls/month",
  max: "Max — 3,000 calls/month",
};

export default function SettingsPage() {
  const { user } = useUser();

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me").then((r) => r.json()),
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
            {user?.imageUrl && <img src={user.imageUrl} alt="" className="w-14 h-14 rounded-full" />}
            <div>
              <p className="font-medium text-lg">{user?.fullName}</p>
              <p className="text-muted-foreground text-sm">{user?.primaryEmailAddress?.emailAddress}</p>
            </div>
          </div>
          <a href="https://accounts.clerk.dev/user" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              Manage account <ExternalLink className="w-3 h-3 ml-2" />
            </Button>
          </a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Subscription</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{PLAN_LABELS[data?.user?.plan ?? "free"] ?? "Free"}</p>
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
