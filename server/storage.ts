import { db } from "./db";
import { tasks, dayStats, type InsertTask, type Task, type InsertDayStat, type DayStat } from "@shared/schema";
import { eq, and, gte, lte } from "drizzle-orm";

export interface IStorage {
  getTasksByDate(date: string): Promise<Task[]>;
  getTasksByDateRange(startDate: string, endDate: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, updates: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;
  reorderTasks(reorders: { id: number; order: number }[]): Promise<void>;
  getDayStat(date: string): Promise<DayStat | undefined>;
  getDayStatsByRange(startDate: string, endDate: string): Promise<DayStat[]>;
  upsertDayStat(date: string, updates: Partial<InsertDayStat>): Promise<DayStat>;
}

export class DatabaseStorage implements IStorage {
  async getTasksByDate(date: string): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.date, date)).orderBy(tasks.order);
  }

  async getTasksByDateRange(startDate: string, endDate: string): Promise<Task[]> {
    return await db.select().from(tasks)
      .where(and(gte(tasks.date, startDate), lte(tasks.date, endDate)))
      .orderBy(tasks.order);
  }

  async createTask(task: InsertTask): Promise<Task> {
    const existing = await this.getTasksByDate(task.date);
    const maxOrder = existing.length > 0 ? Math.max(...existing.map(t => t.order)) + 1 : 0;
    const [created] = await db.insert(tasks).values({ ...task, order: task.order ?? maxOrder }).returning();
    return created;
  }

  async updateTask(id: number, updates: any): Promise<Task | undefined> {
    const updateData: any = {};
    if (updates.text !== undefined) updateData.text = updates.text;
    if (updates.completed !== undefined) {
      updateData.completed = updates.completed === true || updates.completed === 'true' || updates.completed === 1;
    }
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.order !== undefined) updateData.order = Number(updates.order);
    if (updates.date !== undefined) updateData.date = updates.date;
    
    if (updates.completedAt !== undefined) {
      updateData.completedAt = updates.completedAt ? new Date(updates.completedAt) : null;
    }

    const [updated] = await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, id))
      .returning();
    
    return updated;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  async reorderTasks(reorders: { id: number; order: number }[]): Promise<void> {
    for (const r of reorders) {
      await db.update(tasks).set({ order: r.order }).where(eq(tasks.id, r.id));
    }
  }

  async getDayStat(date: string): Promise<DayStat | undefined> {
    const [stat] = await db.select().from(dayStats).where(eq(dayStats.date, date));
    return stat;
  }

  async getDayStatsByRange(startDate: string, endDate: string): Promise<DayStat[]> {
    return await db.select().from(dayStats)
      .where(and(gte(dayStats.date, startDate), lte(dayStats.date, endDate)));
  }

  async upsertDayStat(date: string, updates: Partial<InsertDayStat>): Promise<DayStat> {
    const existing = await this.getDayStat(date);
    if (existing) {
      const [updated] = await db.update(dayStats).set(updates).where(eq(dayStats.date, date)).returning();
      return updated;
    }
    const [created] = await db.insert(dayStats).values({ date, ...updates }).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
