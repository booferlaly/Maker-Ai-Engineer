
import { z } from 'zod';
import { insertUserSchema, insertGoalSchema, insertAuditLogSchema, users, goals, auditLogs } from './schema';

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
};
