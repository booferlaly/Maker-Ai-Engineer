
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
