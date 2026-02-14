import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGoals, useAuditLogs, useSettings, useRecommendations } from "@/hooks/use-maker";
import { 
  ArrowRight, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Settings as SettingsIcon,
  Bot,
  Lightbulb,
  Loader2,
  RefreshCw,
  Wrench,
  Plus,
  Workflow,
  Target
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

const categoryIcons: Record<string, any> = {
  optimization: Zap,
  new_agent: Plus,
  fix: Wrench,
  workflow: Workflow,
};

const priorityStyles: Record<string, string> = {
  high: "bg-red-500/10 text-red-400 border-red-500/20",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  low: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

const categoryLabels: Record<string, string> = {
  optimization: "Optimization",
  new_agent: "New Agent",
  fix: "Fix",
  workflow: "Workflow",
};

export default function Dashboard() {
  const { data: goals, isLoading: isLoadingGoals } = useGoals();
  const { data: audits, isLoading: isLoadingAudits } = useAuditLogs();
  const { data: settings } = useSettings();
  const { data: recsData, isLoading: isLoadingRecs, isError: isRecsError } = useRecommendations();
  const queryClient = useQueryClient();

  const isConfigured = !!settings?.relevanceApiKey || !!settings?.mindpalApiKey;

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            data-testid="text-welcome"
            className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60"
          >
            Welcome back, Engineer.
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2"
          >
            Maker is ready to optimize your workforce.
          </motion.p>
        </div>
        
        {!isConfigured && (
          <Link href="/settings">
            <Button data-testid="button-configure-keys" variant="outline">
              <AlertTriangle className="w-5 h-5 mr-2 text-red-500" />
              Configure API Keys
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/workforce" className="block group">
          <Card className="h-full border-primary/20 bg-primary/5 hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Zap className="w-6 h-6" />
                </div>
                Build Workforce
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                Design new agents and workflows based on your business goals.
              </p>
              <div className="flex items-center text-primary font-medium group-hover:translate-x-1 transition-transform">
                Start Building <ArrowRight className="w-4 h-4 ml-2" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/auditor" className="block group">
          <Card className="h-full hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500">
                  <Activity className="w-6 h-6" />
                </div>
                Audit Agents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                Analyze existing agents for performance issues and optimizations.
              </p>
              <div className="flex items-center text-purple-500 font-medium group-hover:translate-x-1 transition-transform">
                Run Audit <ArrowRight className="w-4 h-4 ml-2" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/agents" className="block group">
          <Card className="h-full hover-elevate">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-500">
                  <Bot className="w-6 h-6" />
                </div>
                My Agents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                View and interact with your connected AI agents.
              </p>
              <div className="flex items-center text-cyan-500 font-medium group-hover:translate-x-1 transition-transform">
                View Agents <ArrowRight className="w-4 h-4 ml-2" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <CardTitle>Maker Recommendations</CardTitle>
              <CardDescription className="mt-1">AI-identified opportunities based on your goals and agents.</CardDescription>
            </div>
          </div>
          <Button
            data-testid="button-refresh-recs"
            variant="ghost"
            size="icon"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/recommendations'] })}
          >
            <RefreshCw className={cn("w-4 h-4", isLoadingRecs && "animate-spin")} />
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingRecs ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground gap-3">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Maker is analyzing your workforce...</span>
            </div>
          ) : isRecsError ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="w-8 h-8 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm">Could not generate recommendations. Make sure your API keys are configured.</p>
            </div>
          ) : recsData && recsData.recommendations.length > 0 ? (
            <div className="space-y-3">
              {recsData.recommendations.map((rec, i) => {
                const IconComp = categoryIcons[rec.category] || Target;
                return (
                  <motion.div
                    key={rec.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    data-testid={`card-recommendation-${rec.id}`}
                    className="p-4 rounded-xl border border-border bg-secondary/10 flex items-start gap-4"
                  >
                    <div className={cn(
                      "p-2 rounded-lg shrink-0 mt-0.5",
                      rec.category === 'optimization' ? "bg-blue-500/10 text-blue-400" :
                      rec.category === 'new_agent' ? "bg-green-500/10 text-green-400" :
                      rec.category === 'fix' ? "bg-red-500/10 text-red-400" :
                      "bg-purple-500/10 text-purple-400"
                    )}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 data-testid={`text-rec-title-${rec.id}`} className="font-semibold text-sm">{rec.title}</h4>
                        <Badge variant="outline" className={cn("text-[10px] uppercase tracking-wider no-default-active-elevate border", priorityStyles[rec.priority])}>
                          {rec.priority}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] no-default-active-elevate">
                          {categoryLabels[rec.category] || rec.category}
                        </Badge>
                      </div>
                      <p data-testid={`text-rec-desc-${rec.id}`} className="text-sm text-muted-foreground">{rec.description}</p>
                      {rec.actionLabel && (
                        <Link href={rec.category === 'new_agent' ? '/workforce' : rec.category === 'fix' ? '/auditor' : '/agents'}>
                          <Button
                            data-testid={`button-rec-action-${rec.id}`}
                            variant="outline"
                            size="sm"
                            className="mt-3"
                          >
                            {rec.actionLabel}
                            <ArrowRight className="w-3 h-3 ml-1" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </motion.div>
                );
              })}
              {recsData.generatedAt && (
                <p className="text-[10px] text-muted-foreground text-right mt-2">
                  Generated: {new Date(recsData.generatedAt).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Lightbulb className="w-8 h-8 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm">No recommendations yet. Add goals in the Workforce Builder to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Recent Workforce Goals</CardTitle>
            <CardDescription>Your latest automation objectives.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingGoals ? (
              <div className="space-y-4">
                {[1, 2].map(i => <div key={i} className="h-16 bg-secondary/50 rounded-lg animate-pulse" />)}
              </div>
            ) : goals?.length === 0 ? (
              <div data-testid="text-no-goals" className="text-center py-10 text-muted-foreground border border-dashed border-border rounded-xl">
                No goals created yet.
              </div>
            ) : (
              <div className="space-y-4">
                {goals?.slice(0, 3).map((goal) => (
                  <div key={goal.id} data-testid={`card-goal-${goal.id}`} className="p-4 rounded-xl bg-secondary/20 border border-border flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{goal.description}</p>
                      <p className="text-xs text-muted-foreground mt-1 capitalize">{goal.status}</p>
                    </div>
                    <Badge variant="outline" className={cn(
                      "shrink-0 no-default-active-elevate",
                      goal.status === 'completed' ? "text-green-500 border-green-500/20" :
                      goal.status === 'analyzing' ? "text-blue-500 border-blue-500/20" :
                      "text-yellow-500 border-yellow-500/20"
                    )}>
                      {goal.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Recent Audits</CardTitle>
            <CardDescription>Latest agent health checks.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingAudits ? (
              <div className="space-y-4">
                {[1, 2].map(i => <div key={i} className="h-16 bg-secondary/50 rounded-lg animate-pulse" />)}
              </div>
            ) : audits?.length === 0 ? (
              <div data-testid="text-no-audits" className="text-center py-10 text-muted-foreground border border-dashed border-border rounded-xl">
                No audits performed yet.
              </div>
            ) : (
              <div className="space-y-4">
                {audits?.slice(0, 3).map((audit) => (
                  <div key={audit.id} data-testid={`card-audit-${audit.id}`} className="p-4 rounded-xl bg-secondary/20 border border-border flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 bg-secondary rounded-lg shrink-0">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">Agent: {audit.agentId}</p>
                        <p className="text-xs text-muted-foreground mt-1 capitalize">{audit.platform}</p>
                      </div>
                    </div>
                    {/* @ts-ignore */}
                    {audit.issues?.length > 0 ? (
                      <span className="text-red-400 text-xs font-medium flex items-center gap-1 shrink-0">
                        <AlertTriangle className="w-3 h-3" /> Issues Found
                      </span>
                    ) : (
                      <span className="text-green-400 text-xs font-medium flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Healthy
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
