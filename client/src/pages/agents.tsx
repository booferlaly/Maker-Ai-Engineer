import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAgents, useTriggerAgent, useSettings, type PlatformAgent } from "@/hooks/use-maker";
import { useState } from "react";
import { 
  Bot, 
  Loader2, 
  RefreshCw, 
  Send, 
  AlertTriangle, 
  Wrench,
  Settings as SettingsIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AgentsPage() {
  const { data: agents, isLoading, isError } = useAgents();
  const { data: settings } = useSettings();
  const { mutate: triggerAgent, isPending: isTriggering } = useTriggerAgent();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedAgent, setSelectedAgent] = useState<PlatformAgent | null>(null);
  const [triggerMessage, setTriggerMessage] = useState("");
  const [triggerResult, setTriggerResult] = useState<any>(null);
  const [filterPlatform, setFilterPlatform] = useState<'all' | 'relevance' | 'mindpal'>('all');

  const isConfigured = !!settings?.relevanceApiKey || !!settings?.mindpalApiKey;
  const filteredAgents = agents?.filter(a => filterPlatform === 'all' || a.platform === filterPlatform) || [];

  const handleTrigger = () => {
    if (!selectedAgent || !triggerMessage.trim()) return;
    setTriggerResult(null);
    triggerAgent(
      { agentId: selectedAgent.id, message: triggerMessage, platform: selectedAgent.platform },
      {
        onSuccess: (data) => {
          setTriggerResult(data);
          toast({ title: "Agent Triggered", description: `${selectedAgent.name} responded.` });
        },
        onError: (err: Error) => {
          toast({ title: "Trigger Failed", description: err.message, variant: "destructive" });
        },
      }
    );
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 data-testid="text-page-title" className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            My Agents
          </h1>
          <p data-testid="text-page-description" className="text-muted-foreground mt-2">
            All your AI agents and workflows from Relevance.ai and Mindpal.
          </p>
        </div>
        <Button
          data-testid="button-refresh-agents"
          variant="outline"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/agents'] })}
        >
          <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {!isConfigured && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 rounded-xl border border-yellow-500/30 bg-yellow-500/5"
        >
          <div className="flex items-start gap-4">
            <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-500">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 data-testid="text-not-configured" className="font-semibold text-yellow-400">Platform Not Connected</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Add your Relevance.ai or Mindpal API keys in Settings to see your agents here.
              </p>
              <Link href="/settings">
                <Button
                  data-testid="link-configure-settings"
                  variant="outline"
                  className="mt-3"
                >
                  <SettingsIcon className="w-4 h-4 mr-2" />
                  Configure Settings
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {(['all', 'relevance', 'mindpal'] as const).map((p) => (
          <Button
            key={p}
            data-testid={`button-filter-${p}`}
            variant={filterPlatform === p ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterPlatform(p)}
            className="capitalize"
          >
            {p === 'all' ? 'All Platforms' : p}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-28 bg-secondary/30 rounded-xl animate-pulse border border-border" />
              ))}
            </div>
          ) : isError ? (
            <div data-testid="text-error-message" className="text-center py-16 text-muted-foreground border-2 border-dashed border-border rounded-2xl bg-secondary/5">
              <AlertTriangle className="w-10 h-10 mx-auto mb-4 text-destructive" />
              <p>Failed to load agents. Check your API credentials in Settings.</p>
            </div>
          ) : filteredAgents.length === 0 ? (
            <div data-testid="text-empty-state" className="text-center py-16 text-muted-foreground border-2 border-dashed border-border rounded-2xl bg-secondary/5">
              <Bot className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium">No agents found</p>
              <p className="text-sm mt-2">
                {isConfigured
                  ? "No agents were returned from your connected platforms."
                  : "Connect your platforms in Settings to see your agents."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAgents.map((agent, i) => (
                <motion.div
                  key={`${agent.platform}-${agent.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  data-testid={`card-agent-${agent.id}`}
                  onClick={() => { setSelectedAgent(agent); setTriggerResult(null); }}
                  className={cn(
                    "p-5 rounded-xl border cursor-pointer transition-all",
                    selectedAgent?.id === agent.id && selectedAgent?.platform === agent.platform
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover-elevate"
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold shrink-0",
                        agent.platform === 'relevance'
                          ? "bg-gradient-to-br from-blue-500 to-cyan-600"
                          : "bg-gradient-to-br from-purple-500 to-pink-600"
                      )}>
                        {agent.name?.[0]?.toUpperCase() || "A"}
                      </div>
                      <div className="min-w-0">
                        <h3 data-testid={`text-agent-name-${agent.id}`} className="font-semibold truncate">{agent.name}</h3>
                        <p data-testid={`text-agent-desc-${agent.id}`} className="text-xs text-muted-foreground truncate mt-0.5">
                          {agent.description || 'No description'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge variant="secondary" className="text-[10px] uppercase tracking-wider no-default-active-elevate">
                        {agent.platform}
                      </Badge>
                      {agent.status && (
                        <span data-testid={`text-agent-status-${agent.id}`} className="text-[10px] text-green-500 font-medium capitalize">{agent.status}</span>
                      )}
                    </div>
                  </div>
                  {agent.tools && agent.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {agent.tools.slice(0, 5).map((tool, j) => (
                        <Badge key={j} variant="outline" className="text-[10px] no-default-active-elevate">
                          {typeof tool === 'string' ? tool : JSON.stringify(tool)}
                        </Badge>
                      ))}
                      {agent.tools.length > 5 && (
                        <span className="text-[10px] text-muted-foreground">+{agent.tools.length - 5} more</span>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-8 space-y-6">
            {selectedAgent ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm",
                      selectedAgent.platform === 'relevance'
                        ? "bg-gradient-to-br from-blue-500 to-cyan-600"
                        : "bg-gradient-to-br from-purple-500 to-pink-600"
                    )}>
                      {selectedAgent.name?.[0]?.toUpperCase() || "A"}
                    </div>
                    <span data-testid="text-selected-agent-name">{selectedAgent.name}</span>
                  </CardTitle>
                  <CardDescription data-testid="text-selected-agent-desc">{selectedAgent.description || 'No description available'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-secondary/30 p-3 rounded-lg border border-border/50">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold block mb-1">Platform</span>
                      <span data-testid="text-selected-platform" className="capitalize font-medium">{selectedAgent.platform}</span>
                    </div>
                    <div className="bg-secondary/30 p-3 rounded-lg border border-border/50">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold block mb-1">ID</span>
                      <span data-testid="text-selected-id" className="font-mono text-xs break-all">{selectedAgent.id}</span>
                    </div>
                  </div>

                  {selectedAgent.tools && selectedAgent.tools.length > 0 && (
                    <div className="bg-secondary/30 p-3 rounded-lg border border-border/50">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold block mb-2">Tools</span>
                      <div className="flex flex-wrap gap-1">
                        {selectedAgent.tools.map((tool, j) => (
                          <Badge key={j} variant="outline" className="text-xs no-default-active-elevate">
                            <Wrench className="w-3 h-3 mr-1" />
                            {typeof tool === 'string' ? tool : JSON.stringify(tool)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-border">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Send className="w-4 h-4 text-primary" />
                      Send Message
                    </label>
                    <Textarea
                      data-testid="input-trigger-message"
                      value={triggerMessage}
                      onChange={(e) => setTriggerMessage(e.target.value)}
                      className="resize-none text-sm"
                      rows={4}
                      placeholder="Type a message to this agent..."
                    />
                    <Button
                      data-testid="button-trigger-agent"
                      onClick={handleTrigger}
                      disabled={isTriggering || !triggerMessage.trim()}
                      className="w-full"
                    >
                      {isTriggering ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
                      ) : (
                        <><Send className="w-4 h-4 mr-2" /> Trigger Agent</>
                      )}
                    </Button>
                  </div>

                  <AnimatePresence>
                    {triggerResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        data-testid="text-trigger-response"
                        className="p-4 bg-green-500/5 border border-green-500/20 rounded-lg"
                      >
                        <h4 className="text-sm font-semibold text-green-400 mb-2">Response</h4>
                        <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
                          {triggerResult.response || JSON.stringify(triggerResult, null, 2)}
                        </pre>
                        {triggerResult.conversationId && (
                          <p className="text-[10px] text-muted-foreground mt-2">
                            Conversation: {triggerResult.conversationId}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            ) : (
              <div data-testid="text-no-agent-selected" className="flex flex-col items-center justify-center p-12 text-muted-foreground border-2 border-dashed border-border rounded-2xl bg-secondary/5">
                <Bot className="w-12 h-12 mb-4 text-muted-foreground/50" />
                <p className="text-center">Select an agent to view details and interact</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
