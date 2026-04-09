import { Link } from "wouter";
import { Zap } from "lucide-react";

export default function TermsPage() {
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
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-muted-foreground mb-10">Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700">
          <section>
            <h2 className="text-xl font-bold text-gray-900">1. Agreement to Terms</h2>
            <p>By accessing or using Digital Rubix ("the Service"), you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">2. Description of Service</h2>
            <p>Digital Rubix provides an MCP (Model Context Protocol) server that connects advertising platforms (Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads) to AI assistants. The Service enables users to manage advertising campaigns through natural language interfaces.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">3. Accounts and Registration</h2>
            <p>You must create an account to use the Service. You are responsible for:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Maintaining the security of your account credentials and API keys</li>
              <li>All activity that occurs under your account</li>
              <li>Notifying us immediately of any unauthorized access</li>
            </ul>
            <p>You must be at least 18 years old to use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">4. Subscriptions and Billing</h2>
            <p>The Service is offered on a subscription basis with monthly tool call limits:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Free:</strong> 15 tool calls/month at no cost</li>
              <li><strong>Plus:</strong> 150 tool calls/month at $49/month</li>
              <li><strong>Pro:</strong> 600 tool calls/month at $99/month</li>
              <li><strong>Max:</strong> 3,000 tool calls/month at $199/month</li>
            </ul>
            <p>Subscriptions are billed monthly. Tool calls reset on the 1st of each month. Unused calls do not roll over. We reserve the right to change pricing with 30 days' notice.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">5. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Use the Service to violate any applicable laws or regulations</li>
              <li>Violate the terms of service of any connected ad platform</li>
              <li>Attempt to reverse engineer or circumvent the Service's API limits</li>
              <li>Share your API keys with unauthorized parties</li>
              <li>Use the Service to create misleading or fraudulent advertisements</li>
              <li>Use automated scripts to artificially inflate tool call counts</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">6. Ad Platform Compliance</h2>
            <p>You are solely responsible for ensuring that your use of the Service complies with the terms of service, advertising policies, and applicable laws of all connected ad platforms (Google, Meta, LinkedIn, TikTok). Digital Rubix is not responsible for policy violations or account suspensions on those platforms.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">7. Intellectual Property</h2>
            <p>The Service, including its code, design, and documentation, is owned by Digital Rubix and protected by intellectual property laws. You retain all rights to your advertising data.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">8. Disclaimers</h2>
            <p>The Service is provided "as is" without warranties of any kind. We do not guarantee:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Uninterrupted or error-free service</li>
              <li>Accuracy of data retrieved from ad platforms</li>
              <li>Specific advertising results or campaign performance improvements</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">9. Limitation of Liability</h2>
            <p>To the maximum extent permitted by law, Digital Rubix shall not be liable for any indirect, incidental, special, or consequential damages, including lost profits or data resulting from use of the Service or any actions taken on ad platforms via the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">10. Cancellation and Termination</h2>
            <p>You may cancel your subscription at any time from the Settings page. Access continues until the end of the billing period. We reserve the right to terminate accounts that violate these Terms.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">11. Changes to Terms</h2>
            <p>We may modify these Terms with 30 days' notice for material changes. Continued use of the Service after changes constitutes acceptance of the new Terms.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900">12. Contact</h2>
            <p>For questions about these Terms, please contact us through the dashboard.</p>
          </section>
        </div>
      </div>

      <footer className="border-t py-8 text-center text-muted-foreground text-sm">
        <div className="flex items-center justify-center gap-6 mb-4">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          <Link href="/docs" className="hover:text-foreground">Docs</Link>
        </div>
        <p>© {new Date().getFullYear()} Digital Rubix. All rights reserved.</p>
      </footer>
    </div>
  );
}
