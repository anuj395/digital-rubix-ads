import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Check, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

const AI_CLIENTS = [
  {
    id: "claude",
    name: "Claude",
    icon: "🟠",
    transport: "SSE",
    steps: [
      { title: "Open Claude Integrations", desc: 'Go to Claude.ai → click your profile icon → "Settings" → "Integrations" → click "+ Add custom connector" (BETA).' },
      { title: "Enter name and URL", desc: 'Name: Digital Rubix — Ads Campaigns\nURL: paste your MCP SSE URL below.\nLeave OAuth Client ID and Secret empty — Claude handles login automatically.' },
      { title: "Click Add, then Connect", desc: 'Click "Add". Claude will show a "Connect" button next to Digital Rubix. Click it — you\'ll be taken to a Digital Rubix login page.' },
      { title: "Log in with your Digital Rubix account", desc: 'Sign in with your email and password. You\'ll be redirected back to Claude automatically — no API key needed.' },
      { title: "Start using it", desc: 'Claude is now connected. Try: "List my Google Ads campaigns" or "Show performance for the last 7 days".' },
    ],
    configSnippet: null,
    note: "Claude uses secure OAuth login — no API key or header setup required. Just enter the URL and log in.",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    icon: "🖥️",
    transport: "SSE",
    steps: [
      { title: "Run the install command", desc: "In your terminal, run the command below to add Digital Rubix to Claude Code." },
      { title: "Verify installation", desc: 'Run `claude mcp list` to confirm "digital-rubix" appears.' },
      { title: "Start using it", desc: 'In any Claude Code session, ask: "Show me my Meta Ads performance for last week"' },
    ],
    configSnippet: (url: string, key: string) => `claude mcp add digital-rubix --transport sse ${url} --header "Authorization: Bearer ${key}"`,
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    icon: "🟢",
    transport: "SSE",
    steps: [
      { title: "Open ChatGPT settings", desc: 'Go to chatgpt.com → Settings → "Connectors" → "Add custom connector"' },
      { title: "Add your MCP URL", desc: 'Enter the Digital Rubix SSE URL and name it "Digital Rubix".' },
      { title: "Set authentication", desc: 'Select "Bearer token" authentication and paste your Digital Rubix API key.' },
      { title: "Save and start chatting", desc: 'Save the connector. Start a new chat and ask: "List my TikTok campaigns"' },
    ],
    configSnippet: null,
  },
  {
    id: "cursor",
    name: "Cursor",
    icon: "⚡",
    transport: "SSE",
    steps: [
      { title: "Open MCP settings", desc: 'In Cursor, press Cmd+Shift+J → Select "MCP" tab → Click "Add new MCP server"' },
      { title: "Configure the server", desc: 'Name: Digital Rubix, Type: SSE, URL: your Digital Rubix MCP URL' },
      { title: "Add authentication header", desc: 'Add header — Key: Authorization, Value: Bearer YOUR_API_KEY' },
      { title: "Use in Cursor chat", desc: 'Open Cursor chat (Cmd+L) and ask: "What are my top Google Ads campaigns this month?"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      mcpServers: {
        "digital-rubix": {
          url,
          transport: "sse",
          headers: { Authorization: `Bearer ${key}` }
        }
      }
    }, null, 2),
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    icon: "🔷",
    transport: "SSE",
    steps: [
      { title: "Install Gemini CLI", desc: 'Run `npm install -g @google-ai/gemini-cli` if you haven\'t already.' },
      { title: "Add Digital Rubix as MCP server", desc: 'Run the command below to register Digital Rubix.' },
      { title: "Start chatting", desc: 'Run `gemini` and ask: "Show me my LinkedIn Ads analytics"' },
    ],
    configSnippet: (url: string, key: string) => `gemini mcp add digital-rubix --url ${url} --header "Authorization: Bearer ${key}"`,
  },
];

export default function SetupPage() {
  const [selected, setSelected] = useState("claude");
  const [copied, setCopied] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const mcpUrl = `${window.location.protocol}//${window.location.host}/mcp/sse`;
  const apiKey = data?.apiKeys?.[0];
  const displayKey = apiKey ? `${apiKey.keyPrefix}••••••••••••••••` : "YOUR_API_KEY";
  const isKeyAvailable = !!apiKey;

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const client = AI_CLIENTS.find((c) => c.id === selected)!;
  const snippet = client.configSnippet ? client.configSnippet(mcpUrl, isKeyAvailable ? `${apiKey.keyPrefix}...` : "YOUR_API_KEY") : null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">AI Client Setup</h1>
        <p className="text-muted-foreground mt-1">Connect your AI assistant to Digital Rubix's MCP server in minutes.</p>
      </div>

      {!isKeyAvailable && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-start gap-3">
          <div className="text-amber-500 mt-0.5">⚠️</div>
          <div>
            <p className="text-sm font-medium text-amber-500">No API key yet</p>
            <p className="text-sm text-muted-foreground">
              Go to your <a href="/dashboard" className="underline">dashboard</a> and create an API key first — you'll need it to authenticate with the MCP server.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <Card className="md:col-span-1">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Your credentials</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1">MCP Server URL</p>
              <div className="flex items-center gap-2 bg-muted rounded px-2 py-1.5 font-mono text-xs">
                <span className="flex-1 truncate text-primary">{mcpUrl}</span>
                <button onClick={() => copy(mcpUrl, "url")} className="flex-shrink-0">
                  {copied === "url" ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">API Key</p>
              <div className="flex items-center gap-2 bg-muted rounded px-2 py-1.5 font-mono text-xs">
                <span className="flex-1 truncate">{displayKey}</span>
                {!isKeyAvailable && (
                  <a href="/dashboard" className="text-blue-400 text-xs flex-shrink-0">Create →</a>
                )}
              </div>
            </div>
            <div className="pt-1">
              <p className="text-xs text-muted-foreground mb-1">Auth header format</p>
              <div className="bg-muted rounded px-2 py-1.5 font-mono text-xs">
                <div className="text-muted-foreground">Key: <span className="text-foreground">Authorization</span></div>
                <div className="text-muted-foreground">Value: <span className="text-foreground">Bearer YOUR_API_KEY</span></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap gap-2">
              {AI_CLIENTS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors",
                    selected === c.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/50 border-border hover:border-primary/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{c.icon}</span>
                  {c.name}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {(client as any).note && (
              <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-800">
                <span className="text-blue-500 mt-0.5">ℹ️</span>
                <span>{(client as any).note}</span>
              </div>
            )}

            <div className="space-y-3">
              {client.steps.map((step, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-primary">
                    {i + 1}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{step.title}</p>
                    {step.desc.includes("\n") ? (
                      <div className="text-sm text-muted-foreground space-y-0.5">
                        {step.desc.split("\n").map((line: string, j: number) => (
                          <p key={j}>{line}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">{step.desc}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {snippet && (
              <div>
                <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">Command / Config</p>
                <div className="relative bg-muted rounded-lg p-3 font-mono text-xs">
                  <pre className="whitespace-pre-wrap break-all text-foreground">{snippet}</pre>
                  <button
                    onClick={() => copy(snippet, "snippet")}
                    className="absolute top-2 right-2 p-1.5 rounded bg-background border hover:bg-muted"
                  >
                    {copied === "snippet" ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Example prompts to try</CardTitle></CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-2">
            {[
              "\"List my Google Ads campaigns sorted by spend\"",
              "\"Pause all Meta campaigns with CTR below 0.5%\"",
              "\"Show me TikTok performance for the last 30 days\"",
              "\"What is my LinkedIn Ads total spend this month?\"",
              "\"Create a Google Ads campaign named 'Summer Sale'\"",
              "\"Increase the budget on my top performing Meta campaigns by 20%\"",
            ].map((prompt, i) => (
              <div key={i} className="flex items-start gap-2 bg-muted/50 rounded-lg p-3">
                <span className="text-blue-400 text-sm flex-shrink-0">→</span>
                <p className="text-sm text-muted-foreground italic">{prompt}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
