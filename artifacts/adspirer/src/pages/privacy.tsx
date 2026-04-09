import { Link } from "wouter";
import { Zap } from "lucide-react";

export default function PrivacyPage() {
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
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">← Back to home</Link>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-10">Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700">
          <section>
            <h2 className="text-xl font-bold text-gray-900">1. Introduction</h2>
            <p>Digital Rubix ("we", "our", "us") operates an AI-powered advertising management platform. This Privacy Policy explains how we collect, use, and protect your information when you use our service at digitalrubix.com.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">2. Information We Collect</h2>
            <h3 className="font-semibold text-gray-800">Account Information</h3>
            <p>When you create an account, we collect your email address and name (via our authentication provider, Clerk). We do not store passwords directly.</p>
            <h3 className="font-semibold text-gray-800">Ad Platform Credentials</h3>
            <p>When you connect an ad platform (Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads), we store OAuth access tokens and refresh tokens. We never receive or store your ad platform passwords. These tokens are encrypted at rest.</p>
            <h3 className="font-semibold text-gray-800">Usage Data</h3>
            <p>We collect information about your tool call usage (which tools were called, timestamps, success/failure status) for billing and analytics purposes. We do not store the content of your ad campaign data beyond what is needed to process requests.</p>
            <h3 className="font-semibold text-gray-800">API Keys</h3>
            <p>We generate and store API keys that you use to authenticate with our MCP server. Keys are hashed and cannot be recovered — only the prefix is stored in plaintext.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">3. How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-1">
              <li>To provide and operate the Digital Rubix service</li>
              <li>To authenticate API requests and enforce rate limits</li>
              <li>To calculate and bill your subscription usage</li>
              <li>To send important service notifications (billing, security alerts)</li>
              <li>To improve and debug the service</li>
            </ul>
            <p>We do not sell your personal information or ad campaign data to third parties.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">4. Data Sharing</h2>
            <p>We share your data only with:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Clerk</strong> — Authentication provider (user accounts)</li>
              <li><strong>Stripe</strong> — Payment processor (billing information)</li>
              <li><strong>Ad platforms</strong> — Google, Meta, LinkedIn, TikTok (only to fulfill your requests)</li>
              <li><strong>Law enforcement</strong> — When required by law</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">5. Data Security</h2>
            <p>We take security seriously:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>OAuth tokens are encrypted at rest using AES-256 encryption</li>
              <li>All data is transmitted over HTTPS/TLS</li>
              <li>API keys are hashed using SHA-256 before storage</li>
              <li>We conduct regular security reviews</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">6. Your Rights</h2>
            <p>You have the right to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate data</li>
              <li>Delete your account and associated data</li>
              <li>Disconnect any ad platform at any time</li>
              <li>Export your usage history</li>
            </ul>
            <p>To exercise these rights, contact us or use the account deletion option in Settings.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">7. Cookies</h2>
            <p>We use only essential cookies for authentication and session management. We do not use advertising or tracking cookies.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">8. Data Retention</h2>
            <p>We retain your data for as long as your account is active. If you delete your account, we delete your personal data within 30 days. Tool call logs are retained for 12 months for billing and audit purposes.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">9. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We'll notify you of significant changes via email or a notice in the dashboard.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">10. Contact</h2>
            <p>If you have questions about this Privacy Policy, please contact us through the dashboard support channel.</p>
          </section>
        </div>
      </div>

      <footer className="border-t py-8 text-center text-muted-foreground text-sm">
        <div className="flex items-center justify-center gap-6 mb-4">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
          <Link href="/docs" className="hover:text-foreground">Docs</Link>
        </div>
        <p>© {new Date().getFullYear()} Digital Rubix. All rights reserved.</p>
      </footer>
    </div>
  );
}
