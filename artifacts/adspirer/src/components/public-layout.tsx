import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Zap, ChevronDown, Menu, X, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/context/auth";

const DOCS_LINKS = [
  { label: "Introduction", href: "/docs" },
  { label: "Google Ads Setup", href: "/docs/google-ads" },
  { label: "Meta Ads Setup", href: "/docs/meta-ads" },
  { label: "LinkedIn Ads Setup", href: "/docs/linkedin-ads" },
  { label: "TikTok Ads Setup", href: "/docs/tiktok-ads" },
  { label: "Claude Integration", href: "/docs/claude" },
  { label: "Claude Code (CLI)", href: "/docs/claude-code" },
  { label: "ChatGPT Integration", href: "/docs/chatgpt" },
  { label: "Cursor Integration", href: "/docs/cursor" },
  { label: "Gemini CLI", href: "/docs/gemini" },
  { label: "Windsurf", href: "/setup" },
  { label: "VS Code (Copilot)", href: "/setup" },
  { label: "Cline", href: "/setup" },
  { label: "Zed", href: "/setup" },
];

const PRICING_LINKS = [
  { label: "View All Plans", href: "/pricing" },
  { label: "Free — $0/mo", href: "/pricing" },
  { label: "Plus — $49/mo", href: "/pricing" },
  { label: "Pro — $99/mo", href: "/pricing" },
  { label: "Max — $199/mo", href: "/pricing" },
];

function NavDropdown({ label, items }: { label: string; items: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 transition-colors py-2">
        {label} <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
          {items.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicNav() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, loading } = useAuth();
  const isLoggedIn = !loading && !!user;

  return (
    <>
      <nav className="border-b px-4 sm:px-6 py-3 flex items-center justify-between max-w-7xl mx-auto sticky top-0 bg-white/95 backdrop-blur z-40 w-full">
        <Link href={isLoggedIn ? "/dashboard" : "/"} className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-sm leading-tight block">Digital Rubix</span>
            <span className="text-xs text-gray-500 leading-tight block">Ads Campaigns</span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          <NavDropdown label="Pricing" items={PRICING_LINKS} />
          <NavDropdown label="Docs" items={DOCS_LINKS} />
          <Link href="/about" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">About</Link>
          {isLoggedIn ? (
            <Link href="/dashboard">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
                <LayoutDashboard className="w-3.5 h-3.5" />
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/sign-in">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/sign-up">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">Start Free Trial</Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-2 rounded-md hover:bg-gray-100 transition-colors"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="md:hidden border-b bg-white px-4 sm:px-6 py-4 space-y-3 z-30 relative max-h-[calc(100vh-4rem)] overflow-y-auto">
          <Link href="/pricing" className="block text-sm font-medium py-1" onClick={() => setMobileMenuOpen(false)}>Pricing</Link>
          <Link href="/docs" className="block text-sm font-medium py-1" onClick={() => setMobileMenuOpen(false)}>Documentation</Link>
          <div className="pl-3 space-y-1">
            <Link href="/docs/google-ads" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Google Ads</Link>
            <Link href="/docs/meta-ads" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Meta Ads</Link>
            <Link href="/docs/linkedin-ads" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ LinkedIn Ads</Link>
            <Link href="/docs/tiktok-ads" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ TikTok Ads</Link>
            <Link href="/docs/claude" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Claude</Link>
            <Link href="/docs/chatgpt" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ ChatGPT</Link>
            <Link href="/docs/cursor" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Cursor</Link>
            <Link href="/docs/gemini" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Gemini CLI</Link>
            <Link href="/setup" className="block text-sm text-gray-500 py-0.5" onClick={() => setMobileMenuOpen(false)}>→ Windsurf, VS Code, Cline, Zed</Link>
          </div>
          <Link href="/about" className="block text-sm font-medium py-1" onClick={() => setMobileMenuOpen(false)}>About</Link>
          <div className="flex gap-3 pt-2">
            {isLoggedIn ? (
              <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/sign-in" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="flex-1">Sign In</Button>
                </Link>
                <Link href="/sign-up" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 sm:gap-8 mb-10 sm:mb-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="font-bold text-white text-sm leading-tight block">Digital Rubix</span>
                <span className="text-xs text-gray-500 leading-tight block">Ads Campaigns</span>
              </div>
            </div>
            <p className="text-sm text-gray-500 leading-relaxed">
              The interface for AI-driven advertising. Connect, command, and scale your campaigns with natural language.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Product</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/" className="hover:text-white transition-colors">How it Works</Link></li>
              <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
              <li><Link href="/docs" className="hover:text-white transition-colors">Documentation</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Ad Platforms</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/docs/google-ads" className="hover:text-white transition-colors">Google Ads</Link></li>
              <li><Link href="/docs/meta-ads" className="hover:text-white transition-colors">Meta Ads</Link></li>
              <li><Link href="/docs/linkedin-ads" className="hover:text-white transition-colors">LinkedIn Ads</Link></li>
              <li><Link href="/docs/tiktok-ads" className="hover:text-white transition-colors">TikTok Ads</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-4">AI Clients</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/docs/chatgpt" className="hover:text-white transition-colors">ChatGPT</Link></li>
              <li><Link href="/docs/claude" className="hover:text-white transition-colors">Claude</Link></li>
              <li><Link href="/docs/claude-code" className="hover:text-white transition-colors">Claude Code</Link></li>
              <li><Link href="/docs/cursor" className="hover:text-white transition-colors">Cursor</Link></li>
              <li><Link href="/docs/gemini" className="hover:text-white transition-colors">Gemini CLI</Link></li>
              <li><Link href="/setup" className="hover:text-white transition-colors">Windsurf</Link></li>
              <li><Link href="/setup" className="hover:text-white transition-colors">VS Code (Copilot)</Link></li>
              <li><Link href="/setup" className="hover:text-white transition-colors">Cline</Link></li>
              <li><Link href="/setup" className="hover:text-white transition-colors">Zed</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Resources</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/docs" className="hover:text-white transition-colors">Guides</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-600">© {new Date().getFullYear()} Digital Rubix. All rights reserved.</p>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/docs" className="hover:text-white transition-colors">Docs</Link>
            <Link href="/sign-up" className="hover:text-white transition-colors">Sign Up</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
