import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertTaskSchema, insertDayStatSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/tasks", async (req, res) => {
    try {
      const { date, startDate, endDate } = req.query;
      if (date) {
        const tasks = await storage.getTasksByDate(date as string);
        return res.json(tasks);
      }
      if (startDate && endDate) {
        const tasks = await storage.getTasksByDateRange(startDate as string, endDate as string);
        return res.json(tasks);
      }
      return res.json([]);
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", async (req, res) => {
    try {
      const parsed = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(parsed);
      return res.status(201).json(task);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      return res.status(400).json({ message: "Invalid task data" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await storage.updateTask(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Task not found" });
      }
      return res.json(updated);
    } catch (err) {
      return res.status(400).json({ message: "Invalid task data" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      await storage.deleteTask(id);
      return res.status(204).send();
    } catch (err) {
      return res.status(500).json({ message: "Failed to delete task" });
    }
  });

  app.post("/api/tasks/reorder", async (req, res) => {
    try {
      const schema = z.object({
        tasks: z.array(z.object({ id: z.number(), order: z.number() })),
      });
      const parsed = schema.parse(req.body);
      await storage.reorderTasks(parsed.tasks);
      return res.json({ success: true });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      return res.status(400).json({ message: "Failed to reorder tasks" });
    }
  });

  app.get("/api/day-stats", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (startDate && endDate) {
        const stats = await storage.getDayStatsByRange(startDate as string, endDate as string);
        return res.json(stats);
      }
      return res.json([]);
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch day stats" });
    }
  });

  app.get("/api/day-stats/:date", async (req, res) => {
    try {
      const stat = await storage.getDayStat(req.params.date);
      if (!stat) {
        return res.json({ date: req.params.date, mood: null, streak: 0, isImportant: false });
      }
      return res.json(stat);
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch day stat" });
    }
  });

  app.put("/api/day-stats/:date", async (req, res) => {
    try {
      const parsed = insertDayStatSchema.partial().parse(req.body);
      const stat = await storage.upsertDayStat(req.params.date, parsed);
      return res.json(stat);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      return res.status(400).json({ message: "Invalid day stat data" });
    }
  });

  app.get("/api/export", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const tasks = startDate && endDate
        ? await storage.getTasksByDateRange(startDate as string, endDate as string)
        : [];
      const stats = startDate && endDate
        ? await storage.getDayStatsByRange(startDate as string, endDate as string)
        : [];
      return res.json({ tasks, dayStats: stats, exportedAt: new Date().toISOString() });
    } catch (err) {
      return res.status(500).json({ message: "Failed to export data" });
    }
  });

  return httpServer;
}
