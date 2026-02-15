import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { api, buildUrl } from "@shared/routes";
import type { 
  InsertUser, 
  InsertGoal, 
  User, 
  Goal, 
  AuditLog, 
  AuditAgentRequest 
} from "@shared/schema";

// --- Settings Hooks ---

export function useSettings() {
  return useQuery({
    queryKey: ['/api/settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch settings");
      }
      return await res.json() as User;
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertUser) => {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update settings");
      return await res.json() as User;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
    },
  });
}

// --- Goals / Workforce Hooks ---

export function useGoals() {
  return useQuery({
    queryKey: ['/api/goals'],
    queryFn: async () => {
      const res = await fetch('/api/goals');
      if (!res.ok) throw new Error("Failed to fetch goals");
      return await res.json() as Goal[];
    },
  });
}

export function useAnalyzeGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (description: string) => {
      const res = await fetch('/api/goals/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });
      if (!res.ok) throw new Error("Failed to analyze goal");
      return await res.json() as Goal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/goals'] });
    },
  });
}

// --- Audit Hooks ---

export function useAuditLogs() {
  return useQuery({
    queryKey: ['/api/audit'],
    queryFn: async () => {
      const res = await fetch('/api/audit');
      if (!res.ok) throw new Error("Failed to fetch audit logs");
      return await res.json() as AuditLog[];
    },
  });
}

export function useAuditAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: AuditAgentRequest) => {
      const res = await fetch('/api/audit/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to audit agent");
      return await res.json() as AuditLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/audit'] });
    },
  });
}

// --- Agents Hooks ---

export type PlatformAgent = {
  id: string;
  name: string;
  description?: string;
  platform: 'relevance' | 'mindpal';
  status?: string;
  tools?: string[];
  createdAt?: string;
};

export function useAgents() {
  return useQuery<PlatformAgent[]>({
    queryKey: ['/api/agents'],
  });
}

export function useTriggerAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { agentId: string; message: string; platform: 'relevance' | 'mindpal' }) => {
      const res = await apiRequest('POST', '/api/agents/trigger', data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
    },
  });
}

// --- Quick Fix Hook ---

export type QuickFixResult = {
  fix: string;
  applied: boolean;
  details?: string;
};

export function useQuickFix() {
  return useMutation({
    mutationFn: async (data: { agentId: string; platform: 'relevance' | 'mindpal'; issue: string; auditLogId: number }) => {
      const res = await apiRequest('POST', '/api/audit/quick-fix', data);
      return await res.json() as QuickFixResult;
    },
  });
}

// --- Implementation Plan Hook ---

export type ImplementationPlanResult = {
  plan: string;
};

export function useImplementationPlan() {
  return useMutation({
    mutationFn: async (data: { goalId: number; description: string; analysis: string; recommendedAgents: any }) => {
      const res = await apiRequest('POST', '/api/goals/implementation-plan', data);
      return await res.json() as ImplementationPlanResult;
    },
  });
}

// --- Recommendations Hook ---

export type Recommendation = {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: 'optimization' | 'new_agent' | 'fix' | 'workflow';
  actionLabel?: string;
};

export type RecommendationsResponse = {
  recommendations: Recommendation[];
  generatedAt: string;
};

export function useRecommendations() {
  return useQuery<RecommendationsResponse>({
    queryKey: ['/api/recommendations'],
    staleTime: 5 * 60 * 1000,
  });
}
