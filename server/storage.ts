
import { db } from "./db";
import { users, goals, auditLogs, type User, type InsertUser, type Goal, type InsertGoal, type AuditLog, type InsertAuditLog } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  // User/Settings
  getUser(): Promise<User | undefined>;
  updateUser(user: InsertUser): Promise<User>;

  // Goals
  createGoal(goal: InsertGoal): Promise<Goal>;
  getGoals(): Promise<Goal[]>;
  updateGoal(id: number, goal: Partial<InsertGoal>): Promise<Goal>;

  // Audits
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(): Promise<AuditLog[]>;
}

export class DatabaseStorage implements IStorage {
  // Assuming single user for this MVP/Demo
  async getUser(): Promise<User | undefined> {
    const [user] = await db.select().from(users).limit(1);
    return user;
  }

  async updateUser(insertUser: InsertUser): Promise<User> {
    const [existing] = await db.select().from(users).limit(1);
    if (existing) {
      const [updated] = await db.update(users).set(insertUser).where(eq(users.id, existing.id)).returning();
      return updated;
    } else {
      const [created] = await db.insert(users).values(insertUser).returning();
      return created;
    }
  }

  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const [goal] = await db.insert(goals).values(insertGoal).returning();
    return goal;
  }

  async getGoals(): Promise<Goal[]> {
    return db.select().from(goals).orderBy(goals.createdAt);
  }

  async updateGoal(id: number, updates: Partial<InsertGoal>): Promise<Goal> {
    const [updated] = await db.update(goals).set(updates).where(eq(goals.id, id)).returning();
    return updated;
  }

  async createAuditLog(insertLog: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(insertLog).returning();
    return log;
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    return db.select().from(auditLogs).orderBy(auditLogs.createdAt);
  }
}

export const storage = new DatabaseStorage();
