import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useState, useRef, useEffect } from "react";
import { Plus, Trash2, Pencil, BookOpen, Building2, Target, Users, Loader2, Save, X, Brain, Send, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { KnowledgeEntry } from "@shared/schema";

const CATEGORIES = [
  { value: "business", label: "Business Overview", icon: Building2 },
  { value: "goals", label: "Goals & Strategy", icon: Target },
  { value: "audience", label: "Audience & Customers", icon: Users },
  { value: "brand", label: "Brand & Voice", icon: BookOpen },
  { value: "general", label: "General", icon: Brain },
] as const;

const categoryColors: Record<string, string> = {
  business: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  goals: "bg-green-500/10 text-green-400 border-green-500/20",
  audience: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  brand: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  general: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
};

export default function KnowledgePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [chatMessage, setChatMessage] = useState("");
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  const { data: entries, isLoading } = useQuery<KnowledgeEntry[]>({
    queryKey: ['/api/knowledge'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; category: string }) => {
      const res = await apiRequest('POST', '/api/knowledge', data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge'] });
      resetForm();
      toast({ title: "Knowledge Added", description: "Maker will now use this context in all AI features." });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to Save", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; title: string; content: string; category: string }) => {
      const res = await apiRequest('PATCH', `/api/knowledge/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge'] });
      resetForm();
      toast({ title: "Entry Updated" });
    },
    onError: (err: Error) => {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/knowledge/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge'] });
      toast({ title: "Entry Removed" });
    },
    onError: (err: Error) => {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    },
  });

  const smartAddMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest('POST', '/api/knowledge/smart-add', { message });
      return await res.json() as KnowledgeEntry;
    },
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge'] });
      setChatMessage("");
      const catInfo = getCategoryInfo(entry.category);
      toast({
        title: `Added to ${catInfo.label}`,
        description: `"${entry.title}" has been created and categorized automatically.`,
      });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to process", description: err.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setTitle("");
    setContent("");
    setCategory("general");
  };

  const startEdit = (entry: KnowledgeEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setCategory(entry.category);
    setIsAdding(false);
  };

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) return;
    if (editingId !== null) {
      updateMutation.mutate({ id: editingId, title: title.trim(), content: content.trim(), category });
    } else {
      createMutation.mutate({ title: title.trim(), content: content.trim(), category });
    }
  };

  const handleSmartAdd = () => {
    if (!chatMessage.trim() || smartAddMutation.isPending) return;
    smartAddMutation.mutate(chatMessage.trim());
  };

  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSmartAdd();
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const getCategoryInfo = (cat: string) => CATEGORIES.find(c => c.value === cat) || CATEGORIES[4];

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 data-testid="text-page-title" className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            Knowledge Base
          </h1>
          <p className="text-muted-foreground mt-2">
            Tell Maker about your business so it can give better recommendations, audits, and workforce designs.
          </p>
        </div>
        {!isAdding && editingId === null && (
          <Button data-testid="button-add-entry" onClick={() => setIsAdding(true)} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Manually
          </Button>
        )}
      </div>

      <Card className="mb-8 border-primary/20">
        <CardContent className="pt-6 pb-4">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Quick Add</span>
            <span className="text-xs text-muted-foreground">- Just describe it and Maker will organize it for you</span>
          </div>
          <div className="flex gap-3">
            <Textarea
              ref={chatInputRef}
              data-testid="input-smart-add"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={handleChatKeyDown}
              placeholder='e.g. "Our target audience is women aged 25-45 interested in self-improvement and journaling" or "Our brand voice should be warm, encouraging, and non-judgmental"'
              className="min-h-[60px] max-h-[120px] resize-none flex-1"
              disabled={smartAddMutation.isPending}
            />
            <Button
              data-testid="button-smart-add"
              onClick={handleSmartAdd}
              disabled={!chatMessage.trim() || smartAddMutation.isPending}
              size="icon"
              className="shrink-0 self-end"
            >
              {smartAddMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          {smartAddMutation.isPending && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 mt-3 text-xs text-muted-foreground"
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              Processing and categorizing your knowledge...
            </motion.div>
          )}
        </CardContent>
      </Card>

      <AnimatePresence>
        {(isAdding || editingId !== null) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card className="mb-8 border-primary/20">
              <CardHeader>
                <CardTitle>{editingId !== null ? "Edit Entry" : "Add Knowledge"}</CardTitle>
                <CardDescription>
                  {editingId !== null
                    ? "Update this entry. Changes will be reflected in future AI responses."
                    : "Add context about your business that Maker should always know."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-sm font-medium">Title</label>
                    <Input
                      data-testid="input-knowledge-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Our Target Audience, Brand Voice Guidelines..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Content</label>
                  <Textarea
                    data-testid="input-knowledge-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Describe your business, brand values, target customers, goals, products, or any context that helps Maker understand your needs better..."
                    className="min-h-[150px] resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    data-testid="button-save-entry"
                    onClick={handleSubmit}
                    disabled={isSaving || !title.trim() || !content.trim()}
                  >
                    {isSaving ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                    ) : (
                      <><Save className="w-4 h-4 mr-2" /> {editingId !== null ? "Update" : "Save"}</>
                    )}
                  </Button>
                  <Button data-testid="button-cancel-entry" variant="ghost" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" /> Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-40 bg-secondary/30 rounded-md animate-pulse" />
          ))}
        </div>
      ) : entries && entries.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {entries.map((entry, i) => {
            const catInfo = getCategoryInfo(entry.category);
            const CatIcon = catInfo.icon;
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card
                  data-testid={`card-knowledge-${entry.id}`}
                  className={cn(
                    "h-full",
                    editingId === entry.id && "ring-1 ring-primary"
                  )}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className={cn("p-2 rounded-md shrink-0", categoryColors[entry.category] || categoryColors.general)}>
                          <CatIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <CardTitle data-testid={`text-knowledge-title-${entry.id}`} className="text-base truncate">{entry.title}</CardTitle>
                          <Badge variant="outline" className={cn("mt-1 text-[10px] no-default-active-elevate border", categoryColors[entry.category] || categoryColors.general)}>
                            {catInfo.label}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          data-testid={`button-edit-${entry.id}`}
                          variant="ghost"
                          size="icon"
                          onClick={() => startEdit(entry)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          data-testid={`button-delete-${entry.id}`}
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(entry.id)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p data-testid={`text-knowledge-content-${entry.id}`} className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-5">
                      {entry.content}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-16 border-2 border-dashed border-border rounded-md bg-secondary/5">
          <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
            <Brain className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 data-testid="text-empty-state" className="text-lg font-medium mb-2">No knowledge entries yet</h3>
          <p className="text-muted-foreground text-center max-w-md mb-6">
            Use the Quick Add box above to describe your business in plain language, or click "Add Manually" for more control.
          </p>
          <Button data-testid="button-add-first-entry" onClick={() => setIsAdding(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Your First Entry
          </Button>
        </div>
      )}
    </Layout>
  );
}
