import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, Target, Zap, Shield, ChevronRight, CreditCard } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/30">
      <header className="py-6 px-8 flex items-center justify-between border-b border-border/40 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center font-bold text-primary-foreground shadow-lg shadow-primary/20">
            A
          </div>
          <span className="font-bold text-xl tracking-tight">Adspirer</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#features" className="hover:text-foreground transition-colors">Features</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/sign-in">
            <Button variant="ghost" className="text-foreground hover:bg-secondary">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="shadow-lg shadow-primary/20">Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-24 px-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
          <div className="max-w-5xl mx-auto text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/50 border border-border text-sm text-muted-foreground mb-8">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>The command center for Amazon advertisers</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
              Precision control for <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">
                Amazon performance.
              </span>
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Stop drowning in spreadsheets. Adspirer gives performance marketers, agencies, and brands the authoritative, data-dense terminal they need to optimize ad spend at scale.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/sign-up">
                <Button size="lg" className="h-14 px-8 text-lg shadow-xl shadow-primary/20 group">
                  Start Optimizing Now
                  <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button variant="outline" size="lg" className="h-14 px-8 text-lg border-border hover:bg-secondary">
                  View Live Demo
                </Button>
              </Link>
            </div>
          </div>
          
          {/* Abstract Dashboard Visual */}
          <div className="max-w-6xl mx-auto mt-20 relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-blue-500 rounded-xl blur opacity-20" />
            <div className="relative rounded-xl border border-border bg-card/80 backdrop-blur-sm p-4 shadow-2xl">
              <div className="flex items-center gap-2 mb-4 px-2 border-b border-border/50 pb-4">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="grid grid-cols-3 gap-4 mb-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-lg bg-secondary/50 border border-border/50 p-4 flex flex-col justify-between">
                    <div className="w-20 h-3 bg-muted rounded" />
                    <div className="w-32 h-6 bg-foreground/10 rounded" />
                  </div>
                ))}
              </div>
              <div className="h-64 rounded-lg bg-secondary/50 border border-border/50" />
            </div>
          </div>
        </section>

        {/* Value Props */}
        <section id="features" className="py-24 px-8 border-t border-border/40 bg-secondary/20">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Built for those who live in the data</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Every pixel earns its place. High information density meets crystal clear hierarchy.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="p-8 rounded-2xl bg-card border border-border">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-6">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">Dense & Fast</h3>
                <p className="text-muted-foreground leading-relaxed">
                  No wasted space. See all your crucial metrics—ACOS, ROAS, CPC—in a single, tightly packed view that loads instantly.
                </p>
              </div>
              <div className="p-8 rounded-2xl bg-card border border-border">
                <div className="w-12 h-12 bg-amber-500/10 rounded-lg flex items-center justify-center mb-6">
                  <Target className="w-6 h-6 text-amber-500" />
                </div>
                <h3 className="text-xl font-bold mb-3">Precision Targeting</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Manage keywords, match types, and bids with surgical precision across thousands of ad groups simultaneously.
                </p>
              </div>
              <div className="p-8 rounded-2xl bg-card border border-border">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-lg flex items-center justify-center mb-6">
                  <Shield className="w-6 h-6 text-emerald-500" />
                </div>
                <h3 className="text-xl font-bold mb-3">Budget Protection</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Set firm alerts and thresholds. Never overspend again with real-time budget utilization tracking and proactive pausing.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Teaser */}
        <section id="pricing" className="py-24 px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">Simple, scalable pricing</h2>
            <p className="text-muted-foreground text-lg mb-12">Stop paying a percentage of your ad spend. We charge a flat platform fee.</p>
            
            <div className="p-8 rounded-2xl bg-card border border-border relative overflow-hidden text-left max-w-lg mx-auto">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <CreditCard className="w-32 h-32 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Professional</h3>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-5xl font-extrabold">$299</span>
                <span className="text-muted-foreground">/mo</span>
              </div>
              <ul className="space-y-4 mb-8 text-muted-foreground">
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-primary" /> Unlimited Amazon Ads accounts</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-primary" /> Up to $1M in monthly managed spend</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-primary" /> Real-time dashboard & reporting</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-primary" /> Advanced keyword management</li>
              </ul>
              <Link href="/sign-up">
                <Button className="w-full h-12 text-lg">Start Free Trial</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 border-t border-border/40 text-center text-muted-foreground text-sm">
        <p>© {new Date().getFullYear()} Adspirer. All rights reserved.</p>
      </footer>
    </div>
  );
}
