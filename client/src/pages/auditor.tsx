import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuditAgent, useQuickFix, useAgents } from "@/hooks/use-maker";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Loader2, Search, AlertTriangle, CheckCircle, Wrench, Bot, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type AuditForm = {
  agentId: string;
  platform: 'relevance' | 'mindpal';
};

export default function AuditorPage() {
  const { mutate: auditAgent, isPending, data: auditResult } = useAuditAgent();
  const { mutate: quickFix, isPending: isFixing } = useQuickFix();
  const { data: agents } = useAgents();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'issues' | 'recommendations'>('issues');
  const [fixingIndex, setFixingIndex] = useState<number | null>(null);
  const [fixResults, setFixResults] = useState<Record<number, { fix: string; details: string }>>({});
  const [expandedFix, setExpandedFix] = useState<number | null>(null);

  const form = useForm<AuditForm>({
    defaultValues: {
      platform: 'relevance',
      agentId: ''
    }
  });

  const onSubmit = (data: AuditForm) => {
    setFixResults({});
    setExpandedFix(null);
    auditAgent({ ...data });
  };

  const handleQuickFix = (issue: any, index: number) => {
    if (!auditResult) return;
    setFixingIndex(index);
    const issueText = typeof issue === 'string' ? issue : issue.title || issue.description || JSON.stringify(issue);
    quickFix(
      {
        agentId: auditResult.agentId,
        platform: auditResult.platform as 'relevance' | 'mindpal',
        issue: issueText,
        auditLogId: auditResult.id,
      },
      {
        onSuccess: (data) => {
          setFixResults(prev => ({ ...prev, [index]: { fix: data.fix, details: data.details || '' } }));
          setExpandedFix(index);
          setFixingIndex(null);
          toast({ title: "Fix Generated", description: data.fix });
        },
        onError: (err: Error) => {
          setFixingIndex(null);
          toast({ title: "Fix Failed", description: err.message, variant: "destructive" });
        },
      }
    );
  };

  const selectAgent = (agentId: string, platform: 'relevance' | 'mindpal') => {
    form.setValue('agentId', agentId);
    form.setValue('platform', platform);
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 data-testid="text-page-title" className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
          Agent Auditor
        </h1>
        <p className="text-muted-foreground mt-2">
          Diagnose, fix, and optimize your AI agents.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Agent</CardTitle>
              <CardDescription>Pick an agent or enter an ID to audit.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Platform</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['relevance', 'mindpal'] as const).map((p) => (
                      <Button
                        key={p}
                        type="button"
                        data-testid={`button-platform-${p}`}
                        variant={form.watch('platform') === p ? "default" : "outline"}
                        onClick={() => form.setValue('platform', p)}
                        className="capitalize"
                      >
                        {p}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Agent ID</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      data-testid="input-agent-id"
                      {...form.register("agentId", { required: true })}
                      className="pl-10"
                      placeholder="Enter Agent ID..."
                    />
                  </div>
                </div>

                <Button
                  data-testid="button-run-audit"
                  type="submit"
                  disabled={isPending || !form.watch('agentId')}
                  className="w-full"
                >
                  {isPending ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Analyzing...</>
                  ) : (
                    "Run Audit"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {agents && agents.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Your Agents</CardTitle>
                <CardDescription>Click to select for audit</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-64 overflow-y-auto">
                {agents.map((agent) => (
                  <div
                    key={`${agent.platform}-${agent.id}`}
                    data-testid={`button-select-agent-${agent.id}`}
                    onClick={() => selectAgent(agent.id, agent.platform)}
                    className={cn(
                      "p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3",
                      form.watch('agentId') === agent.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover-elevate"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0",
                      agent.platform === 'relevance'
                        ? "bg-gradient-to-br from-blue-500 to-cyan-600"
                        : "bg-gradient-to-br from-purple-500 to-pink-600"
                    )}>
                      {agent.name?.[0]?.toUpperCase() || "A"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{agent.name}</p>
                      <p className="text-[10px] text-muted-foreground capitalize">{agent.platform}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {!auditResult && !isPending && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-muted-foreground p-12 border-2 border-dashed border-border rounded-2xl bg-secondary/5"
              >
                <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
                  <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                <p data-testid="text-empty-state">Select an agent to view audit results</p>
              </motion.div>
            )}

            {isPending && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center space-y-6"
              >
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Search className="w-8 h-8 text-primary animate-pulse" />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-semibold">Auditing Agent...</h3>
                  <p className="text-muted-foreground">Checking tools, permissions, and logic flows.</p>
                </div>
              </motion.div>
            )}

            {auditResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between gap-4 p-6 bg-card border border-border rounded-2xl">
                  <div>
                    <h2 data-testid="text-audit-result-title" className="text-xl font-bold">Audit Results</h2>
                    <p className="text-sm text-muted-foreground">ID: {auditResult.agentId}</p>
                  </div>
                  <Badge variant="secondary" className="uppercase tracking-wider no-default-active-elevate">
                    {auditResult.platform}
                  </Badge>
                </div>

                <div className="flex gap-4 border-b border-border">
                  <button
                    data-testid="button-tab-issues"
                    onClick={() => setActiveTab('issues')}
                    className={cn(
                      "px-4 py-2 border-b-2 font-medium text-sm transition-colors",
                      activeTab === 'issues'
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground"
                    )}
                  >
                    Issues Found ({Array.isArray(auditResult.issues) ? auditResult.issues.length : 0})
                  </button>
                  <button
                    data-testid="button-tab-recommendations"
                    onClick={() => setActiveTab('recommendations')}
                    className={cn(
                      "px-4 py-2 border-b-2 font-medium text-sm transition-colors",
                      activeTab === 'recommendations'
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground"
                    )}
                  >
                    Recommendations
                  </button>
                </div>

                <div className="min-h-[300px]">
                  {activeTab === 'issues' && (
                    <div className="space-y-4">
                      {Array.isArray(auditResult.issues) && auditResult.issues.length > 0 ? (
                        auditResult.issues.map((issue: any, i: number) => {
                          const issueTitle = typeof issue === 'string' ? issue : issue.title || "Issue detected";
                          const issueDesc = typeof issue === 'string' ? issue : issue.description || JSON.stringify(issue);
                          const hasFix = fixResults[i];

                          return (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              data-testid={`card-issue-${i}`}
                              className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl"
                            >
                              <div className="flex items-start gap-4">
                                <div className="p-2 bg-red-500/10 rounded-lg text-red-500 mt-1 shrink-0">
                                  <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold">{issueTitle}</h4>
                                  {typeof issue !== 'string' && issue.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{issueDesc}</p>
                                  )}

                                  <div className="flex flex-wrap items-center gap-2 mt-3">
                                    <Button
                                      data-testid={`button-quick-fix-${i}`}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleQuickFix(issue, i)}
                                      disabled={fixingIndex === i || !!hasFix}
                                    >
                                      {fixingIndex === i ? (
                                        <><Loader2 className="w-3 h-3 mr-2 animate-spin" /> Generating Fix...</>
                                      ) : hasFix ? (
                                        <><CheckCircle className="w-3 h-3 mr-2" /> Fix Generated</>
                                      ) : (
                                        <><Wrench className="w-3 h-3 mr-2" /> Quick Fix</>
                                      )}
                                    </Button>
                                    {hasFix && (
                                      <Button
                                        data-testid={`button-toggle-fix-${i}`}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setExpandedFix(expandedFix === i ? null : i)}
                                      >
                                        {expandedFix === i ? (
                                          <><ChevronUp className="w-3 h-3 mr-1" /> Hide Details</>
                                        ) : (
                                          <><ChevronDown className="w-3 h-3 mr-1" /> View Details</>
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <AnimatePresence>
                                {hasFix && expandedFix === i && (
                                  <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="mt-4 ml-14"
                                  >
                                    <div className="p-4 bg-green-500/5 border border-green-500/20 rounded-lg space-y-3">
                                      <div className="flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-green-400" />
                                        <h5 className="text-sm font-semibold text-green-400">Maker's Fix</h5>
                                      </div>
                                      <p data-testid={`text-fix-summary-${i}`} className="text-sm font-medium">{hasFix.fix}</p>
                                      {hasFix.details && (
                                        <div data-testid={`text-fix-details-${i}`} className="text-sm text-muted-foreground whitespace-pre-wrap border-t border-green-500/10 pt-3 mt-2">
                                          {hasFix.details}
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          );
                        })
                      ) : (
                        <div className="flex flex-col items-center justify-center p-12 text-center">
                          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                          </div>
                          <h3 data-testid="text-no-issues" className="text-lg font-medium text-green-500">All Systems Go</h3>
                          <p className="text-muted-foreground mt-2">No critical issues found in this agent.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'recommendations' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-6 bg-secondary/20 rounded-2xl border border-border"
                    >
                      <pre data-testid="text-audit-recommendations" className="whitespace-pre-wrap font-sans text-sm text-muted-foreground">
                        {auditResult.recommendations || "No specific recommendations available."}
                      </pre>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
