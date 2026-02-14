import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui-card";
import { useAnalyzeGoal } from "@/hooks/use-maker";
import { useForm } from "react-hook-form";
import { Loader2, Sparkles, Bot, Code, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function WorkforcePage() {
  const { mutate: analyzeGoal, isPending, data: goalResult } = useAnalyzeGoal();
  const { register, handleSubmit, reset } = useForm<{ description: string }>();

  const onSubmit = (data: { description: string }) => {
    analyzeGoal(data.description);
  };

  return (
    <Layout>
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
          Workforce Builder
        </h1>
        <p className="text-muted-foreground mt-2">
          Describe your business goal, and Maker will design the perfect AI workforce to achieve it.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Your Goal
                  </label>
                  <textarea 
                    {...register("description", { required: true })}
                    className="w-full h-40 bg-background border border-input p-4 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none font-mono text-sm"
                    placeholder="e.g. I need a team of agents that can scrape real estate listings, analyze them for good deals, and draft email offers to sellers..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full px-6 py-4 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 active:translate-y-0.5 active:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Designing Workforce...
                    </>
                  ) : (
                    <>
                      <Bot className="w-5 h-5" />
                      Analyze & Design
                    </>
                  )}
                </button>
              </form>
            </CardContent>
          </Card>

          {/* Tips Card */}
          <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-6">
            <h4 className="font-semibold text-blue-400 mb-2">Pro Tips</h4>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-4">
              <li>Be specific about inputs (what data you have) and outputs (what you need).</li>
              <li>Mention any specific tools you use (Slack, Gmail, Notion).</li>
              <li>Break down complex goals into stages if possible.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!goalResult && !isPending && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-2xl bg-secondary/5"
              >
                <Bot className="w-12 h-12 mb-4 text-muted-foreground/50" />
                <p>Waiting for your instructions...</p>
              </motion.div>
            )}

            {isPending && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full min-h-[400px] flex flex-col items-center justify-center space-y-6"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center animate-pulse">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-semibold">Architecting Solution...</h3>
                  <p className="text-muted-foreground">Mapping capabilities to agent roles.</p>
                </div>
              </motion.div>
            )}

            {goalResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="p-6 bg-card border border-border rounded-2xl">
                  <h2 className="text-xl font-bold mb-4">Recommended Workforce</h2>
                  <div className="prose prose-invert max-w-none text-sm text-muted-foreground">
                    <p>{goalResult.analysis}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold px-1">Suggested Agents</h3>
                  {/* @ts-ignore - checking generic jsonb structure */}
                  {Array.isArray(goalResult.recommendedAgents) && goalResult.recommendedAgents.map((agent: any, i: number) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="group bg-secondary/30 border border-border hover:border-primary/50 rounded-xl p-5 transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
                            {agent.name?.[0] || "A"}
                          </div>
                          <div>
                            <h4 className="font-semibold text-lg">{agent.name || "Unnamed Agent"}</h4>
                            <p className="text-xs text-muted-foreground">{agent.role || "General Purpose"}</p>
                          </div>
                        </div>
                        <button className="opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-lg hover:bg-primary/20">
                          Deploy Agent
                        </button>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                        <div className="bg-background/50 p-3 rounded-lg border border-border/50">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold block mb-1">Tools</span>
                          <div className="flex flex-wrap gap-1">
                            {agent.tools?.map((tool: string, j: number) => (
                              <span key={j} className="text-xs bg-secondary px-1.5 py-0.5 rounded text-foreground/80">{tool}</span>
                            )) || <span className="text-muted-foreground italic">None specified</span>}
                          </div>
                        </div>
                        <div className="bg-background/50 p-3 rounded-lg border border-border/50">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold block mb-1">Capabilities</span>
                          <p className="text-foreground/80 line-clamp-2">{agent.capabilities || "Standard interaction"}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                <div className="flex justify-end pt-4">
                  <button className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors font-medium">
                    View Implementation Plan <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
