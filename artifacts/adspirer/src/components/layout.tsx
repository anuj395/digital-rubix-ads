import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/auth";
import { LayoutDashboard, Zap, Settings, LogOut, Menu, X, ChevronRight, BookOpen, Shield, CreditCard, Link2, Users, DollarSign, Globe, Bell, Activity, Server, Key, MessageSquare, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = [
  { name: "Dashboard",   href: "/dashboard",    icon: LayoutDashboard },
  { name: "Connections", href: "/connections",  icon: Link2 },
  { name: "Agent Skills", href: "/skills",      icon: Brain },
  { name: "Prompts",     href: "/prompts",      icon: MessageSquare },
  { name: "MCP Setup",   href: "/setup",        icon: Zap },
  { name: "Billing",     href: "/billing",      icon: CreditCard },
  { name: "Settings",    href: "/settings",     icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAdmin = user?.isAdmin === true;

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-background flex">
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r flex flex-col transition-transform duration-200",
        sidebarOpen ? "translate-x-0" : "-translate-x-full",
        "lg:translate-x-0"
      )}>
        <div className="flex items-center justify-between h-16 px-4 border-b">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm leading-tight block">Digital Rubix</span>
              <span className="text-xs text-muted-foreground leading-tight block">Ads Campaigns</span>
            </div>
          </Link>
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = location === item.href || location.startsWith(item.href + "/");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {item.name}
                  {active && <ChevronRight className="w-3 h-3 ml-auto" />}
                </Link>
              );
            })}
          </div>

          {isAdmin && (
            <div className="mt-4 pt-4 border-t">
              <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Administration</p>
              {[
                { name: "Overview",         href: "/admin",                        icon: Shield,      badge: "Admin" },
                { name: "Users",            href: "/admin?tab=users",              icon: Users,       badge: null },
                { name: "Payments",         href: "/admin?tab=payments",           icon: DollarSign,  badge: null },
                { name: "Payment Settings", href: "/admin?tab=payment-settings",   icon: CreditCard,  badge: null },
                { name: "Integrations",     href: "/admin?tab=integrations",       icon: Key,         badge: null },
                { name: "Alerts",           href: "/admin?tab=alerts",             icon: Bell,        badge: null },
                { name: "Tool Calls",       href: "/admin?tab=tool-calls",         icon: Activity,    badge: null },
                { name: "MCP Tools",        href: "/admin?tab=mcp-tools",          icon: Server,      badge: null },
                { name: "Campaign Log",     href: "/admin?tab=campaign-log",       icon: Globe,       badge: null },
                { name: "Asset Library",    href: "/admin?tab=asset-library",      icon: BookOpen,    badge: null },
                { name: "Token Expiry",     href: "/admin?tab=token-expiry",       icon: Key,         badge: null },
              ].map((item) => {
                const active = location === item.href || (item.href !== "/admin" && location.startsWith("/admin") && typeof window !== "undefined" && window.location.search === `?tab=${item.href.split("?tab=")[1]}`);
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      active ? "bg-red-500/10 text-red-500" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {item.name}
                    {item.badge && <Badge className="ml-auto text-[10px] px-1.5 py-0 bg-red-500/20 text-red-400 border-red-500/30">{item.badge}</Badge>}
                  </a>
                );
              })}
            </div>
          )}

          <div className="mt-4 pt-4 border-t">
            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Resources</p>
            <Link
              href="/docs"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <BookOpen className="w-4 h-4" />
              Documentation
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t">
          {user && (
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm flex-shrink-0">
                {(user.name ?? user.email).charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{user.name || "—"}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
          )}
          <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={handleSignOut}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        </div>
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen min-w-0">
        <header className="h-16 border-b bg-card/50 backdrop-blur flex items-center px-3 sm:px-4 lg:px-8 gap-2 sm:gap-4">
          <button
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-2 rounded-md hover:bg-muted/50 transition-colors"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0" />
          {isAdmin && (
            <Link href="/admin">
              <Button variant="ghost" size="sm" className="gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2 sm:px-3">
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Admin</span>
              </Button>
            </Link>
          )}
          <Link href="/pricing">
            <Button variant="outline" size="sm" className="px-2 sm:px-3">
              <span className="hidden sm:inline">Upgrade Plan</span>
              <span className="sm:hidden">Upgrade</span>
            </Button>
          </Link>
        </header>
        <main className="flex-1 p-3 sm:p-4 lg:p-8 min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
