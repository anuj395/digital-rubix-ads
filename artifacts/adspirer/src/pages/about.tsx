import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Zap, ArrowRight, Shield, Zap as ZapIcon, Globe, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b px-6 py-4 flex items-center justify-between max-w-7xl mx-auto sticky top-0 bg-white/95 backdrop-blur z-40">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-sm leading-tight block">Digital Rubix</span>
            <span className="text-xs text-muted-foreground">Ads Campaigns</span>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/sign-in"><Button variant="ghost" size="sm">Sign In</Button></Link>
          <Link href="/sign-up"><Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">Get Started</Button></Link>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-4 py-1.5 text-sm text-blue-600 mb-6">
            <Users className="w-3.5 h-3.5" />
            About Digital Rubix
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-6">The future of ad management is conversational.</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            We built Digital Rubix because we believe managing advertising campaigns shouldn't require switching between four different dashboards and an army of analysts.
          </p>
        </div>

        <div className="prose prose-gray max-w-none mb-16">
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mt-0 mb-4">Our mission</h2>
            <p className="text-gray-700 text-lg">
              To make sophisticated ad campaign management accessible to every business — not just those with big teams and bigger budgets. By connecting your advertising platforms to AI agents, we turn complex, multi-platform management into simple conversations.
            </p>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-6">The problem we solve</h2>
          <p className="text-gray-700 mb-4">
            Modern advertisers are expected to manage campaigns across Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads simultaneously — each with its own interface, reporting dashboard, and quirks. The context-switching alone costs hours per week. Adding analysts or agencies costs thousands per month.
          </p>
          <p className="text-gray-700 mb-4">
            AI assistants like Claude and ChatGPT are becoming incredibly capable at reasoning about data and executing multi-step tasks — but they have no native connection to advertising platforms.
          </p>
          <p className="text-gray-700 mb-10">
            Digital Rubix is that connection. We implement the <strong>Model Context Protocol (MCP)</strong>, an open standard that lets AI assistants securely call external tools. We expose your ad platforms as MCP tools that any compatible AI can use.
          </p>

          <h2 className="text-2xl font-bold text-gray-900 mb-6">How we think about security</h2>
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {[
              { icon: Shield, title: "OAuth only", desc: "We connect to your ad accounts exclusively through official OAuth flows. We never ask for or store your passwords." },
              { icon: ZapIcon, title: "Minimal permissions", desc: "We request only the permissions you authorize. You can grant read-only access if you prefer not to give write access." },
              { icon: Globe, title: "Token encryption", desc: "All access tokens are encrypted at rest. They're decrypted only when making API calls on your behalf." },
              { icon: Users, title: "You stay in control", desc: "Revoke access at any time from your dashboard or directly from the ad platform. No lock-in." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white border border-gray-200 rounded-xl p-5">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center mb-3">
                  <Icon className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-blue-600 rounded-2xl p-10 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Ready to try it?</h2>
          <p className="text-blue-100 mb-6">Start with 15 free tool calls per month. No credit card required.</p>
          <Link href="/sign-up">
            <Button className="bg-white text-blue-600 hover:bg-blue-50 px-8">
              Get started free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      <footer className="border-t py-8 text-center text-muted-foreground text-sm">
        <div className="flex items-center justify-center gap-6">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <Link href="/docs" className="hover:text-foreground transition-colors">Docs</Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
        </div>
        <p className="mt-4">© {new Date().getFullYear()} Digital Rubix. All rights reserved.</p>
      </footer>
    </div>
  );
}
