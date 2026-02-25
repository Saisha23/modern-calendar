import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  date: text("date").notNull(), // Format: YYYY-MM-DD
  completed: boolean("completed").notNull().default(false),
  priority: text("priority").notNull().default("medium"), // 'high', 'medium', 'low'
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertTaskSchema = createInsertSchema(tasks).pick({
  text: true,
  date: true,
  priority: true,
  order: true,
  completed: true,
  completedAt: true,
});

export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;

export const dayStats = pgTable("day_stats", {
  date: text("date").primaryKey(), // Format: YYYY-MM-DD
  mood: text("mood"), // 'happy', 'neutral', 'sad', etc.
  streak: integer("streak").notNull().default(0),
  isImportant: boolean("is_important").notNull().default(false),
});

export const insertDayStatSchema = createInsertSchema(dayStats).pick({
  date: true,
  mood: true,
  streak: true,
  isImportant: true,
});

export type InsertDayStat = z.infer<typeof insertDayStatSchema>;
export type DayStat = typeof dayStats.$inferSelect;
