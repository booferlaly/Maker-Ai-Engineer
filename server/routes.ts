
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import { registerChatRoutes } from "./replit_integrations/chat";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

async function getKnowledgeContext(): Promise<string> {
  const entries = await storage.getKnowledgeEntries();
  if (entries.length === 0) return "";
  let sections = "";
  for (const e of entries) {
    const entryText = `[${e.category.toUpperCase()}] ${e.title}:\n${e.content.slice(0, 500)}\n\n`;
    if (sections.length + entryText.length > 3000) break;
    sections += entryText;
  }
  return `\n\nUSER'S BUSINESS CONTEXT (use this to personalize your response):\n${sections}`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register generic chat routes (from integration)
  registerChatRoutes(app);

  // --- Settings Routes ---
  app.get(api.settings.get.path, async (req, res) => {
    const user = await storage.getUser();
    if (!user) {
      return res.status(404).json({ message: "Settings not found" });
    }
    res.json(user);
  });

  app.post(api.settings.update.path, async (req, res) => {
    try {
      const input = api.settings.update.input.parse(req.body);
      const user = await storage.updateUser(input);
      res.json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors });
      }
      throw err;
    }
  });

  // --- Goals Routes ---
  app.get(api.goals.list.path, async (req, res) => {
    const goals = await storage.getGoals();
    res.json(goals);
  });

  app.post(api.goals.analyze.path, async (req, res) => {
    try {
      const { description } = api.goals.analyze.input.parse(req.body);
      
      // 1. Create the goal record first
      let goal = await storage.createGoal({
        description,
        status: "analyzing",
      });

      // 2. Use OpenAI to analyze the goal
      const knowledgeCtx = await getKnowledgeContext();
      const prompt = `
        You are "Maker", an expert AI Automation Engineer specializing in Relevance.ai and Mindpal.
        The user wants to achieve this goal: "${description}".${knowledgeCtx}
        
        Analyze this goal and recommend a set of AI agents to build this workforce.
        For each agent, specify:
        - Name
        - Role/Description
        - Key Tools needed (e.g., Google Sheets, Scraper, PDF Reader)
        - Platform recommendation (Relevance or Mindpal)
        
        Return the response as valid JSON with this structure:
        {
          "analysis": "Brief overview of the strategy...",
          "recommended_agents": [
            { "name": "Agent Name", "role": "Description", "tools": ["Tool1", "Tool2"], "platform": "Relevance" }
          ]
        }
      `;

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      // 3. Update the goal with analysis
      goal = await storage.updateGoal(goal.id, {
        status: "completed",
        analysis: result.analysis,
        recommendedAgents: result.recommended_agents,
      });

      res.json(goal);

    } catch (err) {
      console.error("Goal analysis failed:", err);
      res.status(500).json({ message: "Failed to analyze goal" });
    }
  });

  // --- Audit Routes ---
  app.get(api.audit.list.path, async (req, res) => {
    const logs = await storage.getAuditLogs();
    res.json(logs);
  });

  app.post(api.audit.agent.path, async (req, res) => {
    try {
      const { agentId, platform, configuration } = api.audit.agent.input.parse(req.body);
      
      // Ideally, we'd fetch the config from the platform API here using the user's stored credentials.
      // For this MVP, we'll simulate the audit or use the provided configuration if passed.
      
      const knowledgeCtx = await getKnowledgeContext();
      const prompt = `
        You are "Maker", an expert AI Automation Engineer.
        Audit this ${platform} agent (ID: ${agentId}).${knowledgeCtx}
        
        Configuration provided: ${JSON.stringify(configuration || "No config provided, assume generic standard agent structure")}
        
        Identify potential issues (missing tools, vague instructions, infinite loops) and provide recommendations.
        
        Return JSON:
        {
          "issues": ["Issue 1", "Issue 2"],
          "recommendations": "Markdown formatted recommendations..."
        }
      `;

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      const log = await storage.createAuditLog({
        agentId,
        platform,
        issues: result.issues,
        recommendations: result.recommendations,
      });

      res.json(log);

    } catch (err) {
      console.error("Audit failed:", err);
      res.status(500).json({ message: "Failed to audit agent" });
    }
  });

  // --- Quick Fix Route ---
  app.post(api.quickFix.path, async (req, res) => {
    try {
      const parsed = api.quickFix.input.parse(req.body);
      const { agentId, platform, issue, auditLogId } = parsed;

      const user = await storage.getUser();

      const knowledgeCtx = await getKnowledgeContext();
      const prompt = `You are "Maker", an expert AI Automation Engineer specializing in ${platform} platform agents.${knowledgeCtx}

An audit found this issue with agent "${agentId}":
"${issue}"

Generate a specific, actionable fix for this issue. Include:
1. What exactly needs to change
2. Step-by-step instructions to apply the fix
3. Any configuration changes or tool updates needed

If this is a ${platform === 'relevance' ? 'Relevance.ai' : 'Mindpal'} agent, tailor the fix to that platform's capabilities.

Return JSON:
{
  "fix": "A clear summary of the fix in 1-2 sentences",
  "details": "Detailed step-by-step instructions in markdown format to apply this fix"
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      res.json({
        fix: result.fix || "Fix generated",
        applied: false,
        details: result.details || "No detailed steps available.",
      });
    } catch (err) {
      console.error("Quick fix failed:", err);
      res.status(500).json({ message: "Failed to generate fix" });
    }
  });

  // --- Recommendations Route ---
  app.get(api.recommendations.path, async (req, res) => {
    try {
      const user = await storage.getUser();
      const goalsData = await storage.getGoals();
      const auditsData = await storage.getAuditLogs();

      let agentSummary = "No agents currently connected.";
      const allAgents: any[] = [];

      if (user?.relevanceApiKey && user?.relevanceRegion && user?.relevanceProjectId) {
        try {
          const relevanceUrl = `https://api-${user.relevanceRegion}.stack.tryrelevance.com/latest/agents/list`;
          const authToken = `${user.relevanceProjectId}:${user.relevanceApiKey}`;
          const rlResp = await fetch(relevanceUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': authToken },
            body: JSON.stringify({}),
          });
          if (rlResp.ok) {
            const rlData = await rlResp.json();
            const agents = rlData.results || rlData || [];
            for (const agent of (Array.isArray(agents) ? agents : [])) {
              allAgents.push({
                id: agent.agent_id || agent.id,
                name: agent.name || agent.title || 'Unnamed',
                platform: 'relevance',
                tools: agent.tools?.map((t: any) => t.name || t.title || t) || [],
              });
            }
          }
        } catch (err) { /* ignore fetch errors for recommendations */ }
      }

      if (allAgents.length > 0) {
        agentSummary = allAgents.map(a => `- ${a.name} (${a.platform}): tools=[${a.tools.join(', ')}]`).join('\n');
      }

      const goalsSummary = goalsData.length > 0
        ? goalsData.map(g => `- "${g.description}" (status: ${g.status})`).join('\n')
        : "No goals defined yet.";

      const auditSummary = auditsData.length > 0
        ? auditsData.slice(0, 5).map(a => `- Agent ${a.agentId} (${a.platform}): ${Array.isArray(a.issues) ? a.issues.length : 0} issues`).join('\n')
        : "No audits performed yet.";

      const knowledgeCtx = await getKnowledgeContext();
      const prompt = `You are "Maker", an expert AI Automation Engineer analyzing a user's AI workforce.${knowledgeCtx}

PRIMARY DIRECTIVE / GOALS:
${goalsSummary}

CURRENT AGENTS:
${agentSummary}

RECENT AUDITS:
${auditSummary}

Based on the user's primary directives (goals) and their current agent workforce, identify 3-5 concrete opportunities to improve their AI automation. Consider:
- Gaps between their goals and current agent capabilities
- Missing agents or tools that would help achieve their objectives
- Optimizations to existing agents
- New workflows that could be automated
- Issues found in audits that should be addressed

Return JSON:
{
  "recommendations": [
    {
      "id": "rec_1",
      "title": "Short actionable title",
      "description": "2-3 sentence description of the opportunity and why it matters",
      "priority": "high|medium|low",
      "category": "optimization|new_agent|fix|workflow",
      "actionLabel": "Button label for taking action (e.g. 'Build Agent', 'Run Audit', 'Configure Tool')"
    }
  ]
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(completion.choices[0].message.content || '{"recommendations":[]}');

      res.json({
        recommendations: result.recommendations || [],
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Recommendations failed:", err);
      res.status(500).json({ message: "Failed to generate recommendations" });
    }
  });

  // --- Implementation Plan Route ---
  app.post(api.implementationPlan.path, async (req, res) => {
    try {
      const { goalId, description, analysis, recommendedAgents } = api.implementationPlan.input.parse(req.body);

      const knowledgeCtx = await getKnowledgeContext();
      const agentList = Array.isArray(recommendedAgents)
        ? recommendedAgents.map((a: any) => `- ${a.name} (${a.role || 'General'}): tools=[${(a.tools || []).join(', ')}], platform=${a.platform || 'TBD'}`).join('\n')
        : 'No agents specified';

      const prompt = `You are "Maker", an expert AI Automation Engineer specializing in building and configuring AI agent workforces on platforms like Relevance.ai and Mindpal.${knowledgeCtx}

The user has this goal: "${description}"

AI analysis summary: "${analysis}"

Recommended agents:
${agentList}

Generate a comprehensive, detailed IMPLEMENTATION PLAN in Markdown format. The plan should be immediately actionable and cover every aspect of setting up these agents properly. Structure the plan with these numbered sections:

### 1. Define a Clear Purpose and Success Criteria
- Write a mission statement for this workforce
- Define what success looks like with measurable outcomes

### 2. Introduce Essential Tools
- For each agent, list the specific tools they need (search, APIs, databases, memory, templates, etc.)
- Note which tools are available on the recommended platform vs need to be built/integrated

### 3. Add Domain-Specific System Instructions
- Audience & tone guidance tailored to the user's business context
- Brand alignment rules (what to emphasize, what to avoid)
- Key domain knowledge the agents need

### 4. Create Clear Output Structures
- Define standard response modes/formats for each agent
- Specify structured output templates (e.g., numbered lists, categorized sections, step-by-step formats)
- Include examples of ideal outputs

### 5. Handle Ambiguity and Avoid Infinite Loops
- Rules for when intent is unclear
- Fallback behaviors and default actions
- Anti-loop safeguards

### 6. Safety & Scope Guardrails
- What the agents must NOT do
- Escalation rules for edge cases
- Compliance and ethical boundaries relevant to the domain

### 7. Personalization Logic
- How agents should adapt to user preferences
- Questions to ask for personalization
- Rules for adjusting behavior based on context

### 8. Memory and Continuity
- What to store between sessions
- How to use stored context for follow-ups
- Fallback if memory is unavailable

### 9. Content Variety and Anti-Repetition
- Rules to keep outputs fresh and non-repetitive
- Category rotation strategies
- Progressive depth for recurring themes

### 10. Quality Self-Check Before Responding
- Checklist agents should mentally run before finalizing outputs
- Quality criteria specific to the domain

### 11. UX/Formatting Guidelines
- How to format outputs for best readability
- Copy-paste friendly structures
- Layout rules for multi-part responses

### 12. Master Prompts (Ready to Paste)
For EACH recommended agent, generate a complete, self-contained system prompt that can be directly pasted into Relevance AI or MindPal to create the agent. Each master prompt should:
- Start with a clear role definition and mission statement
- Include all domain instructions, tone/voice guidelines, and brand rules from the sections above
- Embed the output format rules and structured templates
- Include the safety guardrails, scope limitations, and escalation rules
- Include personalization logic and memory instructions
- Include the quality self-check and anti-repetition rules
- Be formatted as a single block of text inside a markdown code block (using triple backticks) so it's easy to copy
- Label each prompt clearly with the agent name and which platform it's for

Format each master prompt like this:

**Agent: [Agent Name]** — Platform: [Relevance AI / MindPal / Either]

\`\`\`
[Full system prompt here, ready to paste]
\`\`\`

The master prompts should be production-ready — comprehensive enough that someone can paste them directly into the platform's "System Prompt" or "Instructions" field and have a working, well-configured agent immediately.

Make each section specific to the user's actual goal and agents, not generic. Include concrete examples, sample configurations, and platform-specific guidance where possible. The plan should be thorough enough that someone could follow it step-by-step to build and configure every agent.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
      });

      const plan = completion.choices[0].message.content || "Failed to generate plan.";

      res.json({ plan });
    } catch (err) {
      console.error("Implementation plan generation failed:", err);
      res.status(500).json({ message: "Failed to generate implementation plan" });
    }
  });

  // --- Knowledge Routes ---
  app.get(api.knowledge.list.path, async (req, res) => {
    const entries = await storage.getKnowledgeEntries();
    res.json(entries);
  });

  app.post(api.knowledge.create.path, async (req, res) => {
    try {
      const input = api.knowledge.create.input.parse(req.body);
      const entry = await storage.createKnowledgeEntry(input);
      res.json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors });
      }
      throw err;
    }
  });

  app.patch('/api/knowledge/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.knowledge.update.input.parse(req.body);
      const entry = await storage.updateKnowledgeEntry(id, input);
      res.json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors });
      }
      throw err;
    }
  });

  app.post(api.knowledge.smartAdd.path, async (req, res) => {
    try {
      const { message } = api.knowledge.smartAdd.input.parse(req.body);

      const knowledgeCtx = await getKnowledgeContext();
      const prompt = `You are "Maker", an AI assistant that organizes business knowledge.

The user typed this message to describe something about their business:
"${message}"
${knowledgeCtx ? `\nExisting knowledge context for reference (avoid duplicating):${knowledgeCtx}` : ''}

Parse this into a structured knowledge entry. Choose the most appropriate category from:
- "business" — Company overview, what the business does, products/services
- "goals" — Business goals, strategy, objectives, KPIs
- "audience" — Target customers, demographics, user personas
- "brand" — Brand voice, tone, values, visual identity, messaging guidelines
- "general" — Anything else that doesn't fit the above

Create a concise, descriptive title and well-organized content. The content should capture all the key information from the user's message in a clear, structured way. If the message mentions multiple distinct topics, focus on the primary one.

Return JSON:
{
  "title": "Short descriptive title (3-8 words)",
  "content": "Well-organized content capturing the key information",
  "category": "business|goals|audience|brand|general"
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      if (!result.title || !result.content || !result.category) {
        return res.status(500).json({ message: "AI failed to parse the knowledge entry" });
      }

      const validCategories = ["business", "goals", "audience", "brand", "general"];
      const cat = validCategories.includes(result.category) ? result.category : "general";

      const entry = await storage.createKnowledgeEntry({
        title: result.title,
        content: result.content,
        category: cat,
      });

      res.json(entry);
    } catch (err) {
      console.error("Smart add knowledge failed:", err);
      res.status(500).json({ message: "Failed to add knowledge" });
    }
  });

  app.delete('/api/knowledge/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteKnowledgeEntry(id);
      res.json({ success: true });
    } catch (err) {
      console.error('Failed to delete knowledge entry:', err);
      res.status(500).json({ message: 'Failed to delete entry' });
    }
  });

  // --- Agents Routes (fetch from Relevance.ai & Mindpal) ---
  app.get(api.agents.list.path, async (req, res) => {
    try {
      const user = await storage.getUser();
      const allAgents: any[] = [];

      // Fetch Relevance.ai agents
      if (user?.relevanceApiKey && user?.relevanceRegion && user?.relevanceProjectId) {
        try {
          const relevanceUrl = `https://api-${user.relevanceRegion}.stack.tryrelevance.com/latest/agents/list`;
          const authToken = `${user.relevanceProjectId}:${user.relevanceApiKey}`;
          const rlResp = await fetch(relevanceUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': authToken,
            },
            body: JSON.stringify({}),
          });

          if (rlResp.ok) {
            const rlData = await rlResp.json();
            const agents = rlData.results || rlData || [];
            for (const agent of (Array.isArray(agents) ? agents : [])) {
              allAgents.push({
                id: agent.agent_id || agent.id || 'unknown',
                name: agent.name || agent.title || 'Unnamed Agent',
                description: agent.description || agent.system_prompt?.substring(0, 120) || '',
                platform: 'relevance' as const,
                status: agent.status || 'active',
                tools: agent.tools?.map((t: any) => t.name || t.title || t) || [],
                createdAt: agent.created_at || agent.createdAt || '',
              });
            }
          } else {
            console.error('Relevance API error:', rlResp.status, await rlResp.text());
          }
        } catch (err) {
          console.error('Failed to fetch Relevance agents:', err);
        }
      }

      // Fetch Mindpal agents/workflows
      if (user?.mindpalApiKey) {
        try {
          const mpResp = await fetch('https://api.mindpal.space/v1/workflows', {
            headers: {
              'Authorization': `Bearer ${user.mindpalApiKey}`,
              'Content-Type': 'application/json',
            },
          });

          if (mpResp.ok) {
            const mpData = await mpResp.json();
            const workflows = mpData.data || mpData.results || mpData || [];
            for (const wf of (Array.isArray(workflows) ? workflows : [])) {
              allAgents.push({
                id: wf.id || wf._id || 'unknown',
                name: wf.name || wf.title || 'Unnamed Workflow',
                description: wf.description || '',
                platform: 'mindpal' as const,
                status: wf.status || 'active',
                tools: wf.tools?.map((t: any) => t.name || t) || [],
                createdAt: wf.created_at || wf.createdAt || '',
              });
            }
          } else {
            console.error('Mindpal API error:', mpResp.status);
          }
        } catch (err) {
          console.error('Failed to fetch Mindpal workflows:', err);
        }
      }

      res.json(allAgents);
    } catch (err) {
      console.error('Failed to list agents:', err);
      res.status(500).json({ message: 'Failed to fetch agents' });
    }
  });

  // Trigger an agent
  app.post(api.agents.trigger.path, async (req, res) => {
    try {
      const parsed = api.agents.trigger.input.parse(req.body);
      const { agentId, message, platform } = parsed;
      const user = await storage.getUser();

      if (platform === 'relevance') {
        if (!user?.relevanceApiKey || !user?.relevanceRegion || !user?.relevanceProjectId) {
          return res.status(400).json({ status: 'error', response: 'Relevance.ai credentials not configured' });
        }
        const authToken = `${user.relevanceProjectId}:${user.relevanceApiKey}`;
        const triggerUrl = `https://api-${user.relevanceRegion}.stack.tryrelevance.com/latest/agents/trigger`;
        const triggerResp = await fetch(triggerUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authToken,
          },
          body: JSON.stringify({
            message: { role: 'user', content: message },
            agent_id: agentId,
          }),
        });

        if (triggerResp.ok) {
          const data = await triggerResp.json();
          return res.json({
            conversationId: data.conversation_id || data.job_info?.job_id,
            response: data.answer || data.output || JSON.stringify(data),
            status: 'triggered',
          });
        } else {
          const errText = await triggerResp.text();
          return res.status(triggerResp.status).json({ status: 'error', response: errText });
        }
      }

      if (platform === 'mindpal') {
        if (!user?.mindpalApiKey) {
          return res.status(400).json({ status: 'error', response: 'Mindpal credentials not configured' });
        }
        // Mindpal uses workflow triggers
        const triggerResp = await fetch(`https://api.mindpal.space/v1/workflows/${agentId}/run`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${user.mindpalApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ input: message }),
        });

        if (triggerResp.ok) {
          const data = await triggerResp.json();
          return res.json({
            conversationId: data.run_id || data.id,
            response: data.output || JSON.stringify(data),
            status: 'triggered',
          });
        } else {
          const errText = await triggerResp.text();
          return res.status(triggerResp.status).json({ status: 'error', response: errText });
        }
      }

      return res.status(400).json({ status: 'error', response: 'Unknown platform' });
    } catch (err) {
      console.error('Agent trigger failed:', err);
      res.status(500).json({ status: 'error', response: 'Failed to trigger agent' });
    }
  });

  // Seed data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existingGoals = await storage.getGoals();
  if (existingGoals.length === 0) {
    await storage.createGoal({
      description: "Automate daily news summary",
      status: "completed",
      analysis: "To automate daily news summaries, you need a scraper agent and a summarizer agent.",
      recommendedAgents: [
        { name: "News Scraper", role: "Scrapes news sites", tools: ["Browserless", "Scraper"], platform: "Relevance" },
        { name: "Editor", role: "Summarizes content", tools: ["LLM"], platform: "Relevance" }
      ]
    });
  }
}
