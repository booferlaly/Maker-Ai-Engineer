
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
      const { description } = req.body;
      
      // 1. Create the goal record first
      let goal = await storage.createGoal({
        description,
        status: "analyzing",
      });

      // 2. Use OpenAI to analyze the goal
      const prompt = `
        You are "Maker", an expert AI Automation Engineer specializing in Relevance.ai and Mindpal.
        The user wants to achieve this goal: "${description}".
        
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
      const { agentId, platform, configuration } = req.body;
      
      // Ideally, we'd fetch the config from the platform API here using the user's stored credentials.
      // For this MVP, we'll simulate the audit or use the provided configuration if passed.
      
      const prompt = `
        You are "Maker", an expert AI Automation Engineer.
        Audit this ${platform} agent (ID: ${agentId}).
        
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
