import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAnalyzeGoal, useImplementationPlan } from "@/hooks/use-maker";
import { useForm } from "react-hook-form";
import { Loader2, Sparkles, Bot, Code, ArrowRight, ArrowLeft, FileText, Copy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useState } from "react";

function InlineFormattedText({ text }: { text: string }) {
  const parts: (string | JSX.Element)[] = [];
  const regex = /(\*\*(.+?)\*\*)|(\*(.+?)\*)|(`(.+?)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1]) {
      parts.push(<strong key={keyIdx++} className="text-foreground">{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<em key={keyIdx++}>{match[4]}</em>);
    } else if (match[5]) {
      parts.push(<code key={keyIdx++} className="bg-secondary px-1.5 py-0.5 rounded-md text-xs font-mono text-foreground">{match[6]}</code>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <p className="text-muted-foreground">{parts}</p>;
}

function CodeBlock({ code }: { code: string }) {
  const [blockCopied, setBlockCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setBlockCopied(true);
    setTimeout(() => setBlockCopied(false), 2000);
  };

  return (
    <div className="relative group my-4">
      <div className="flex items-center justify-between bg-secondary/80 rounded-t-md px-4 py-2 border border-b-0 border-border">
        <span className="text-xs text-muted-foreground font-mono">System Prompt</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          data-testid="button-copy-prompt"
        >
          {blockCopied ? (
            <><Check className="w-3 h-3 mr-1.5" /> Copied</>
          ) : (
            <><Copy className="w-3 h-3 mr-1.5" /> Copy Prompt</>
          )}
        </Button>
      </div>
      <pre className="bg-secondary/40 border border-border rounded-b-md p-4 overflow-x-auto text-xs font-mono text-foreground/90 whitespace-pre-wrap break-words leading-relaxed max-h-[400px] overflow-y-auto">
        {code}
      </pre>
    </div>
  );
}

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const elements: JSX.Element[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      if (codeLines.length > 0) {
        elements.push(<CodeBlock key={`code-${i}`} code={codeLines.join('\n')} />);
      }
      continue;
    }

    if (!trimmed) {
      elements.push(<div key={i} className="h-2" />);
      i++;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="text-lg font-bold text-foreground mt-6 mb-2 flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
          {trimmed.replace('### ', '')}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="text-xl font-bold text-foreground mt-8 mb-3">
          {trimmed.replace('## ', '')}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={i} className="text-2xl font-bold text-foreground mt-8 mb-4">
          {trimmed.replace('# ', '')}
        </h1>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('- **') || trimmed.startsWith('* **')) {
      const match = trimmed.match(/^[-*]\s+\*\*(.+?)\*\*[:\s]*(.*)/);
      if (match) {
        elements.push(
          <div key={i} className="flex gap-2 pl-4">
            <span className="text-muted-foreground mt-1.5 shrink-0">&#8226;</span>
            <span>
              <strong className="text-foreground">{match[1]}</strong>
              {match[2] && <span className="text-muted-foreground">: {match[2]}</span>}
            </span>
          </div>
        );
        i++;
        continue;
      }
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <div key={i} className="flex gap-2 pl-4">
          <span className="text-muted-foreground mt-1.5 shrink-0">&#8226;</span>
          <span className="text-muted-foreground">{trimmed.replace(/^[-*]\s+/, '')}</span>
        </div>
      );
      i++;
      continue;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (num) {
        elements.push(
          <div key={i} className="flex gap-2 pl-4">
            <span className="text-primary font-mono font-bold shrink-0">{num[1]}.</span>
            <span className="text-muted-foreground">{num[2]}</span>
          </div>
        );
        i++;
        continue;
      }
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote key={i} className="border-l-2 border-primary/40 pl-4 italic text-muted-foreground/80 my-2">
          {trimmed.replace('> ', '')}
        </blockquote>
      );
      i++;
      continue;
    }

    elements.push(<InlineFormattedText key={i} text={trimmed} />);
    i++;
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed" data-testid="text-plan-content">
      {elements}
    </div>
  );
}

export default function WorkforcePage() {
  const { mutate: analyzeGoal, isPending, data: goalResult } = useAnalyzeGoal();
  const { mutate: generatePlan, isPending: isPlanPending, data: planResult } = useImplementationPlan();
  const { register, handleSubmit, reset } = useForm<{ description: string }>();
  const [showPlan, setShowPlan] = useState(false);
  const [copied, setCopied] = useState(false);

  const onSubmit = (data: { description: string }) => {
    setShowPlan(false);
    analyzeGoal(data.description);
  };

  const handleViewPlan = () => {
    if (planResult) {
      setShowPlan(true);
      return;
    }
    if (!goalResult) return;
    generatePlan({
      goalId: goalResult.id,
      description: goalResult.description,
      analysis: goalResult.analysis || '',
      recommendedAgents: goalResult.recommendedAgents,
    }, {
      onSuccess: () => setShowPlan(true),
    });
  };

  const handleCopyPlan = async () => {
    if (!planResult?.plan) return;
    await navigator.clipboard.writeText(planResult.plan);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Layout>
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60" data-testid="text-page-title">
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
                    data-testid="input-goal-description"
                    className="w-full h-40 bg-background border border-input p-4 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none font-mono text-sm"
                    placeholder="e.g. I need a team of agents that can scrape real estate listings, analyze them for good deals, and draft email offers to sellers..."
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full"
                  data-testid="button-analyze"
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
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="bg-blue-500/5 border border-blue-500/10 rounded-md p-6">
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
                className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-md bg-secondary/5"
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

            {goalResult && !showPlan && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="p-6 bg-card border border-border rounded-md">
                  <h2 className="text-xl font-bold mb-4">Recommended Workforce</h2>
                  <div className="prose prose-invert max-w-none text-sm text-muted-foreground">
                    <p>{goalResult.analysis}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold px-1">Suggested Agents</h3>
                  {Array.isArray(goalResult.recommendedAgents) && goalResult.recommendedAgents.map((agent: any, i: number) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <Card className="hover-elevate">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
                                {agent.name?.[0] || "A"}
                              </div>
                              <div>
                                <h4 className="font-semibold text-lg" data-testid={`text-agent-name-${i}`}>{agent.name || "Unnamed Agent"}</h4>
                                <p className="text-xs text-muted-foreground">{agent.role || "General Purpose"}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                            <div className="bg-background/50 p-3 rounded-md border border-border/50">
                              <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold block mb-1">Tools</span>
                              <div className="flex flex-wrap gap-1">
                                {agent.tools?.map((tool: string, j: number) => (
                                  <span key={j} className="text-xs bg-secondary px-1.5 py-0.5 rounded-md text-foreground/80">{tool}</span>
                                )) || <span className="text-muted-foreground italic">None specified</span>}
                              </div>
                            </div>
                            <div className="bg-background/50 p-3 rounded-md border border-border/50">
                              <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold block mb-1">Capabilities</span>
                              <p className="text-foreground/80 line-clamp-2">{agent.capabilities || "Standard interaction"}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
                
                <div className="flex justify-end pt-4">
                  <Button
                    onClick={handleViewPlan}
                    disabled={isPlanPending}
                    data-testid="button-view-plan"
                  >
                    {isPlanPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating Plan...
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        View Implementation Plan
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            )}

            {goalResult && showPlan && planResult && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <Button
                    variant="ghost"
                    onClick={() => setShowPlan(false)}
                    data-testid="button-back-to-agents"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Agents
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleCopyPlan}
                    data-testid="button-copy-plan"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Plan
                      </>
                    )}
                  </Button>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      Implementation Plan
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Step-by-step guide to build and configure your AI workforce
                    </p>
                  </CardHeader>
                  <CardContent>
                    <MarkdownRenderer content={planResult.plan} />
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
