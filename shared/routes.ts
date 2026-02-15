
import { z } from 'zod';
import { insertUserSchema, insertGoalSchema, insertAuditLogSchema, insertKnowledgeEntrySchema, users, goals, auditLogs, knowledgeEntries } from './schema';

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export const api = {
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/settings' as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/settings' as const,
      input: insertUserSchema,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
      },
    },
  },
  goals: {
    analyze: {
      method: 'POST' as const,
      path: '/api/goals/analyze' as const,
      input: z.object({ description: z.string() }),
      responses: {
        200: z.custom<typeof goals.$inferSelect>(),
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/goals' as const,
      responses: {
        200: z.array(z.custom<typeof goals.$inferSelect>()),
      },
    },
  },
  audit: {
    agent: {
      method: 'POST' as const,
      path: '/api/audit/agent' as const,
      input: z.object({
        agentId: z.string(),
        platform: z.enum(['relevance', 'mindpal']),
        configuration: z.any().optional(),
      }),
      responses: {
        200: z.custom<typeof auditLogs.$inferSelect>(),
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/audit' as const,
      responses: {
        200: z.array(z.custom<typeof auditLogs.$inferSelect>()),
      },
    },
  },
  quickFix: {
    method: 'POST' as const,
    path: '/api/audit/quick-fix' as const,
    input: z.object({
      agentId: z.string(),
      platform: z.enum(['relevance', 'mindpal']),
      issue: z.string(),
      auditLogId: z.number(),
    }),
    responses: {
      200: z.object({
        fix: z.string(),
        applied: z.boolean(),
        details: z.string().optional(),
      }),
    },
  },
  recommendations: {
    method: 'GET' as const,
    path: '/api/recommendations' as const,
    responses: {
      200: z.object({
        recommendations: z.array(z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          priority: z.enum(['high', 'medium', 'low']),
          category: z.enum(['optimization', 'new_agent', 'fix', 'workflow']),
          actionLabel: z.string().optional(),
        })),
        generatedAt: z.string(),
      }),
    },
  },
  knowledge: {
    list: {
      method: 'GET' as const,
      path: '/api/knowledge' as const,
      responses: {
        200: z.array(z.custom<typeof knowledgeEntries.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/knowledge' as const,
      input: insertKnowledgeEntrySchema,
      responses: {
        200: z.custom<typeof knowledgeEntries.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/knowledge/:id' as const,
      input: insertKnowledgeEntrySchema.partial(),
      responses: {
        200: z.custom<typeof knowledgeEntries.$inferSelect>(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/knowledge/:id' as const,
      responses: {
        200: z.object({ success: z.boolean() }),
      },
    },
    smartAdd: {
      method: 'POST' as const,
      path: '/api/knowledge/smart-add' as const,
      input: z.object({ message: z.string().min(1) }),
      responses: {
        200: z.custom<typeof knowledgeEntries.$inferSelect>(),
      },
    },
  },
  implementationPlan: {
    method: 'POST' as const,
    path: '/api/goals/implementation-plan' as const,
    input: z.object({
      goalId: z.number(),
      description: z.string(),
      analysis: z.string(),
      recommendedAgents: z.any(),
    }),
    responses: {
      200: z.object({
        plan: z.string(),
      }),
    },
  },
  agents: {
    list: {
      method: 'GET' as const,
      path: '/api/agents' as const,
      responses: {
        200: z.array(z.object({
          id: z.string(),
          name: z.string(),
          description: z.string().optional(),
          platform: z.enum(['relevance', 'mindpal']),
          status: z.string().optional(),
          tools: z.array(z.string()).optional(),
          createdAt: z.string().optional(),
        })),
      },
    },
    trigger: {
      method: 'POST' as const,
      path: '/api/agents/trigger' as const,
      input: z.object({
        agentId: z.string(),
        message: z.string(),
        platform: z.enum(['relevance', 'mindpal']),
      }),
      responses: {
        200: z.object({
          conversationId: z.string().optional(),
          response: z.string().optional(),
          status: z.string(),
        }),
      },
    },
  },
};
