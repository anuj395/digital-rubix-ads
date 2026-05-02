import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Brain, CheckCircle, Info, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface Skill {
  id: number;
  name: string;
  description: string | null;
  content: string;
  category: string;
  isActive: boolean;
  createdAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  general: "All Platforms",
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  linkedin_ads: "LinkedIn Ads",
  tiktok_ads: "TikTok Ads",
};

const CATEGORY_COLORS: Record<string, string> = {
  general: "bg-slate-100 text-slate-700",
  google_ads: "bg-blue-100 text-blue-700",
  meta_ads: "bg-indigo-100 text-indigo-700",
  linkedin_ads: "bg-sky-100 text-sky-700",
  tiktok_ads: "bg-pink-100 text-pink-700",
};

const DEFAULT_SKILLS = [
  {
    id: "d1",
    name: "Account Context First",
    description: "Always understand account state before creating anything",
    content: "Call meta_get_account_info or google_list_campaigns first to understand the account context before creating anything.",
    category: "general",
  },
  {
    id: "d2",
    name: "Confirm Before Creating",
    description: "Confirm budget, location, objective and assets before execution",
    content: "Never create a campaign without confirming: budget, target location, objective, and at least one creative asset or landing page URL.",
    category: "general",
  },
  {
    id: "d3",
    name: "Currency Confirmation",
    description: "Always confirm currency before budget entry",
    content: "For budget inputs, always confirm currency using the account currency returned by the info tools.",
    category: "general",
  },
  {
    id: "d4",
    name: "Google Search Campaign Flow",
    description: "Correct step-by-step order for Google Search campaigns",
    content: "Google Search Campaign Flow: keyword_suggestions → create_search_campaign → set_location_targeting → create_ad_group → add_keywords → create_rsa.",
    category: "google_ads",
  },
  {
    id: "d5",
    name: "Meta Campaign Flow",
    description: "Correct step-by-step order for Meta campaigns",
    content: "Meta Campaign Flow: get_account_info → create_campaign → upload_asset → create_ad_set → create_ad_creative → create_ad.",
    category: "meta_ads",
  },
  {
    id: "d6",
    name: "Indian Real Estate Defaults",
    description: "Geo, currency and objective defaults for Indian real estate clients",
    content: "For Indian real estate clients: default geo to the specific city (not all of India), default currency to INR, default objective to LEAD_GENERATION.",
    category: "general",
  },
  {
    id: "d7",
    name: "Google Bidding Strategy",
    description: "Use MAXIMIZE_CLICKS for new accounts without conversion history",
    content: "For new accounts or accounts without conversion history, always default to MAXIMIZE_CLICKS. Only use MAXIMIZE_CONVERSIONS or TARGET_CPA when the user explicitly requests it or the account already has conversion tracking.",
    category: "google_ads",
  },
  {
    id: "d8",
    name: "Load Custom Skills",
    description: "Always load user skills at the start of every session",
    content: "At the start of every session, call get_user_skills to load user's custom rules and preferences before doing anything else.",
    category: "general",
  },
];

function SkillForm({
  initial,
  onSave,
  onCancel,
  loading,
}: {
  initial?: Partial<Skill>;
  onSave: (data: { name: string; description: string; content: string; category: string }) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [category, setCategory] = useState(initial?.category ?? "general");

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Skill Name</label>
        <Input
          placeholder="e.g. Real Estate Budget Defaults"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium">One-line Summary <span className="text-muted-foreground font-normal">(optional)</span></label>
        <Input
          placeholder="e.g. Sets default budget and bidding for real estate clients"
          value={description}
          onChange={e => setDescription(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Instructions for the AI</label>
        <Textarea
          placeholder={`e.g. Always set daily budget to ₹1,500 for real estate clients. Use MAXIMIZE_CLICKS bidding. Campaign name format: BRAND_[ProjectName]_Search. Always target the specific city, never all of India.`}
          value={content}
          onChange={e => setContent(e.target.value)}
          rows={5}
          className="resize-none"
        />
        <p className="text-xs text-muted-foreground">Write exactly what you want the AI to remember and follow. Be specific — the more detail, the better.</p>
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Platform</label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
              <SelectItem key={val} value={val}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={loading}>Cancel</Button>
        <Button
          onClick={() => onSave({ name, description, content, category })}
          disabled={loading || !name.trim() || !content.trim()}
        >
          {loading ? "Saving…" : "Save Skill"}
        </Button>
      </DialogFooter>
    </div>
  );
}

export default function SkillsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editSkill, setEditSkill] = useState<Skill | null>(null);
  const [deleteSkill, setDeleteSkill] = useState<Skill | null>(null);

  const apiFetch = async (url: string, options?: RequestInit) => {
    const res = await fetch(url, { credentials: "include", ...options });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error ?? "Request failed");
    }
    return res.json();
  };

  const { data, isLoading } = useQuery<{ skills: Skill[] }>({
    queryKey: ["skills"],
    queryFn: () => apiFetch("/api/skills"),
  });
  const skills = data?.skills ?? [];

  const createMutation = useMutation({
    mutationFn: (body: object) => apiFetch("/api/skills", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      setCreateOpen(false);
      toast({ title: "Skill saved", description: "Your AI agent will follow this rule automatically." });
    },
    onError: (e: any) => toast({ title: "Failed to save", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...body }: { id: number } & object) => apiFetch(`/api/skills/${id}`, { method: "PATCH", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      setEditSkill(null);
      toast({ title: "Skill updated" });
    },
    onError: (e: any) => toast({ title: "Failed to update", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/skills/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      setDeleteSkill(null);
      toast({ title: "Skill deleted" });
    },
    onError: (e: any) => toast({ title: "Failed to delete", description: e.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      apiFetch(`/api/skills/${id}`, { method: "PATCH", body: JSON.stringify({ isActive }), headers: { "Content-Type": "application/json" } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["skills"] }),
    onError: (e: any) => toast({ title: "Failed to update", description: e.message, variant: "destructive" }),
  });

  const activeCount = skills.filter(s => s.isActive).length;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Brain className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
            Agent Skills
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Define custom rules your AI agent follows automatically — brand standards, budget defaults, naming conventions, and more.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="shrink-0 self-start">
          <Plus className="w-4 h-4 mr-2" />
          New Skill
        </Button>
      </div>

      {activeCount > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span><strong>{activeCount} custom skill{activeCount !== 1 ? "s" : ""}</strong> active — your AI agent loads these automatically at the start of every session.</span>
        </div>
      )}

      <Tabs defaultValue="custom">
        <TabsList>
          <TabsTrigger value="custom">
            My Custom Skills
            {skills.length > 0 && <Badge className="ml-2 text-[10px] px-1.5 py-0" variant="secondary">{skills.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="defaults">
            System Defaults
            <Badge className="ml-2 text-[10px] px-1.5 py-0 bg-green-100 text-green-700 border-green-200">{DEFAULT_SKILLS.length} active</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="custom" className="mt-4 space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-lg bg-muted animate-pulse" />)}
            </div>
          ) : skills.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed rounded-xl">
              <Lightbulb className="w-10 h-10 text-muted-foreground/40 mb-3" />
              <p className="text-base font-medium text-muted-foreground">No custom skills yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1 max-w-sm">
                Create skills to teach your AI agent your specific brand rules, budget standards, naming conventions, or any preference you want remembered automatically.
              </p>
              <Button className="mt-5" onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create your first skill
              </Button>
            </div>
          ) : (
            skills.map(skill => (
              <Card key={skill.id} className={cn("transition-opacity", !skill.isActive && "opacity-50")}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{skill.name}</CardTitle>
                        <Badge className={cn("text-[11px] px-2 py-0 border-0", CATEGORY_COLORS[skill.category] ?? CATEGORY_COLORS.general)}>
                          {CATEGORY_LABELS[skill.category] ?? skill.category}
                        </Badge>
                        {!skill.isActive && <Badge variant="outline" className="text-[11px]">Disabled</Badge>}
                      </div>
                      {skill.description && (
                        <CardDescription className="mt-0.5 text-xs">{skill.description}</CardDescription>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Switch
                        checked={skill.isActive}
                        onCheckedChange={v => toggleMutation.mutate({ id: skill.id, isActive: v })}
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditSkill(skill)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteSkill(skill)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{skill.content}</p>
                </CardContent>
              </Card>
            ))
          )}

          {skills.length > 0 && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-700 mt-2">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>You can also ask your AI agent mid-conversation: <strong>"Remember to always use ₹1,500 daily budget"</strong> and it will automatically call <code className="bg-blue-100 px-1 rounded">save_skill</code> to save it here.</span>
            </div>
          )}
        </TabsContent>

        <TabsContent value="defaults" className="mt-4 space-y-3">
          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <span>These are the built-in rules always active for all users. They cannot be edited but you can create custom skills above to override specific behaviors for your account.</span>
          </div>
          {DEFAULT_SKILLS.map(skill => (
            <Card key={skill.id} className="border-dashed">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base">{skill.name}</CardTitle>
                      <Badge className={cn("text-[11px] px-2 py-0 border-0", CATEGORY_COLORS[skill.category] ?? CATEGORY_COLORS.general)}>
                        {CATEGORY_LABELS[skill.category] ?? skill.category}
                      </Badge>
                    </div>
                    {skill.description && (
                      <CardDescription className="mt-0.5 text-xs">{skill.description}</CardDescription>
                    )}
                  </div>
                  <Badge className="text-[11px] bg-green-100 text-green-700 border-green-200 shrink-0">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Always Active
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{skill.content}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              New Custom Skill
            </DialogTitle>
          </DialogHeader>
          <SkillForm
            onSave={data => createMutation.mutate(data)}
            onCancel={() => setCreateOpen(false)}
            loading={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editSkill} onOpenChange={v => { if (!v) setEditSkill(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-5 h-5 text-primary" />
              Edit Skill
            </DialogTitle>
          </DialogHeader>
          {editSkill && (
            <SkillForm
              initial={editSkill}
              onSave={data => updateMutation.mutate({ id: editSkill.id, ...data })}
              onCancel={() => setEditSkill(null)}
              loading={updateMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteSkill} onOpenChange={v => { if (!v) setDeleteSkill(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Skill</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>"{deleteSkill?.name}"</strong>? Your AI agent will stop following this rule immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteSkill && deleteMutation.mutate(deleteSkill.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
