import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui-card";
import { useGoals, useAuditLogs, useSettings } from "@/hooks/use-maker";
import { 
  ArrowRight, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Settings as SettingsIcon,
  Bot
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { data: goals, isLoading: isLoadingGoals } = useGoals();
  const { data: audits, isLoading: isLoadingAudits } = useAuditLogs();
  const { data: settings } = useSettings();

  const isConfigured = !!settings?.relevanceApiKey || !!settings?.mindpalApiKey;

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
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
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-6 py-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl font-medium flex items-center gap-2 hover:bg-red-500/20 transition-colors"
            >
              <AlertTriangle className="w-5 h-5" />
              Configure API Keys
            </motion.button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/workforce" className="block group">
          <Card hoverEffect className="h-full border-primary/20 bg-primary/5">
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
          <Card hoverEffect className="h-full">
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

        <Link href="/settings" className="block group">
          <Card hoverEffect className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                  <SettingsIcon className="w-6 h-6" />
                </div>
                Platform Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">
                Manage your Relevance.ai and Mindpal.space connections.
              </p>
              <div className="flex items-center text-blue-500 font-medium group-hover:translate-x-1 transition-transform">
                Configure <ArrowRight className="w-4 h-4 ml-2" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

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
              <div className="text-center py-10 text-muted-foreground border border-dashed border-border rounded-xl">
                No goals created yet.
              </div>
            ) : (
              <div className="space-y-4">
                {goals?.slice(0, 3).map((goal) => (
                  <div key={goal.id} className="p-4 rounded-xl bg-secondary/20 border border-border flex items-center justify-between">
                    <div>
                      <p className="font-medium truncate max-w-[200px] md:max-w-xs">{goal.description}</p>
                      <p className="text-xs text-muted-foreground mt-1 capitalize">{goal.status}</p>
                    </div>
                    <div className={cn(
                      "px-2 py-1 rounded text-xs font-medium",
                      goal.status === 'completed' ? "bg-green-500/10 text-green-500" :
                      goal.status === 'analyzing' ? "bg-blue-500/10 text-blue-500" :
                      "bg-yellow-500/10 text-yellow-500"
                    )}>
                      {goal.status}
                    </div>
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
              <div className="text-center py-10 text-muted-foreground border border-dashed border-border rounded-xl">
                No audits performed yet.
              </div>
            ) : (
              <div className="space-y-4">
                {audits?.slice(0, 3).map((audit) => (
                  <div key={audit.id} className="p-4 rounded-xl bg-secondary/20 border border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-secondary rounded-lg">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Agent: {audit.agentId}</p>
                        <p className="text-xs text-muted-foreground mt-1 capitalize">{audit.platform}</p>
                      </div>
                    </div>
                    {/* @ts-ignore - checking generic jsonb structure */}
                    {audit.issues?.length > 0 ? (
                      <span className="text-red-400 text-xs font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Issues Found
                      </span>
                    ) : (
                      <span className="text-green-400 text-xs font-medium flex items-center gap-1">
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
