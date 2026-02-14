
import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  relevanceProjectId: text("relevance_project_id"),
  relevanceRegion: text("relevance_region"),
  relevanceApiKey: text("relevance_api_key"), // Stored for session/demo purposes. In real prod, encrypt this!
  mindpalApiKey: text("mindpal_api_key"),
});

export const insertUserSchema = createInsertSchema(users);

export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  status: text("status").default("pending"), // pending, analyzing, completed
  analysis: text("analysis"), // AI analysis of the goal
  recommendedAgents: jsonb("recommended_agents"), // List of recommended agents structure
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertGoalSchema = createInsertSchema(goals).omit({ id: true, createdAt: true, status: true, analysis: true, recommendedAgents: true });

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  agentId: text("agent_id").notNull(),
  platform: text("platform").notNull(), // 'relevance' or 'mindpal'
  issues: jsonb("issues"), // Array of found issues
  recommendations: text("recommendations"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });

export const knowledgeEntries = pgTable("knowledge_entries", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertKnowledgeEntrySchema = createInsertSchema(knowledgeEntries).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Goal = typeof goals.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type KnowledgeEntry = typeof knowledgeEntries.$inferSelect;
export type InsertKnowledgeEntry = z.infer<typeof insertKnowledgeEntrySchema>;

export * from "./models/chat";

// API Request Types
export type AnalyzeGoalRequest = {
  description: string;
};

export type AuditAgentRequest = {
  agentId: string;
  platform: 'relevance' | 'mindpal';
  configuration?: any; // Optional config if we can't fetch it directly
};

export type TriggerAgentRequest = {
  agentId: string;
  message: string;
  platform: 'relevance' | 'mindpal';
};
