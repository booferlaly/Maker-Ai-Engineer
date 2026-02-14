import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuditAgent } from "@/hooks/use-maker";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Loader2, Search, AlertTriangle, CheckCircle, Wrench } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type AuditForm = {
  agentId: string;
  platform: 'relevance' | 'mindpal';
};

export default function AuditorPage() {
  const { mutate: auditAgent, isPending, data: auditResult } = useAuditAgent();
  const [activeTab, setActiveTab] = useState<'issues' | 'recommendations'>('issues');
  
  const form = useForm<AuditForm>({
    defaultValues: {
      platform: 'relevance',
      agentId: ''
    }
  });

  const onSubmit = (data: AuditForm) => {
    auditAgent({ ...data });
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
          Agent Auditor
        </h1>
        <p className="text-muted-foreground mt-2">
          Diagnose, fix, and optimize your AI agents.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
        {/* Input Panel */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Agent</CardTitle>
              <CardDescription>Enter details to begin audit.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Platform</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['relevance', 'mindpal'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => form.setValue('platform', p as any)}
                        className={cn(
                          "px-4 py-3 rounded-lg border text-sm font-medium transition-all capitalize",
                          form.watch('platform') === p 
                            ? "bg-primary/10 border-primary text-primary" 
                            : "bg-background border-input hover:border-primary/50"
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Agent ID</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <input 
                      {...form.register("agentId", { required: true })}
                      className="w-full bg-background border border-input pl-10 pr-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                      placeholder="Enter Agent ID..."
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPending || !form.watch('agentId')}
                  className="w-full px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 active:translate-y-0.5 active:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 mt-4"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    "Run Audit"
                  )}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Results Panel */}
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
                <p>Select an agent to view audit results</p>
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
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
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
                <div className="flex items-center justify-between p-6 bg-card border border-border rounded-2xl">
                  <div>
                    <h2 className="text-xl font-bold">Audit Results</h2>
                    <p className="text-sm text-muted-foreground">ID: {auditResult.agentId}</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="bg-secondary px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider text-muted-foreground border border-border">
                      {auditResult.platform}
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 border-b border-border">
                  <button 
                    onClick={() => setActiveTab('issues')}
                    className={cn(
                      "px-4 py-2 border-b-2 font-medium text-sm transition-colors",
                      activeTab === 'issues' 
                        ? "border-primary text-primary" 
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Issues Found ({Array.isArray(auditResult.issues) ? auditResult.issues.length : 0})
                  </button>
                  <button 
                    onClick={() => setActiveTab('recommendations')}
                    className={cn(
                      "px-4 py-2 border-b-2 font-medium text-sm transition-colors",
                      activeTab === 'recommendations' 
                        ? "border-primary text-primary" 
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Recommendations
                  </button>
                </div>

                <div className="min-h-[300px]">
                  {activeTab === 'issues' && (
                    <div className="space-y-4">
                      {Array.isArray(auditResult.issues) && auditResult.issues.length > 0 ? (
                        auditResult.issues.map((issue: any, i: number) => (
                          <motion.div 
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl flex items-start gap-4"
                          >
                            <div className="p-2 bg-red-500/10 rounded-lg text-red-500 mt-1">
                              <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-red-100">{issue.title || "Issue detected"}</h4>
                              <p className="text-sm text-muted-foreground mt-1">{issue.description || JSON.stringify(issue)}</p>
                              
                              <button className="mt-3 text-xs bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg border border-red-500/20 hover:bg-red-500/20 transition-colors flex items-center gap-2">
                                <Wrench className="w-3 h-3" /> Attempt Fix
                              </button>
                            </div>
                          </motion.div>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center p-12 text-center">
                          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                          </div>
                          <h3 className="text-lg font-medium text-green-500">All Systems Go</h3>
                          <p className="text-muted-foreground mt-2">No critical issues found in this agent.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'recommendations' && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-6 bg-secondary/20 rounded-2xl border border-border prose prose-invert max-w-none"
                    >
                      <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground">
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
