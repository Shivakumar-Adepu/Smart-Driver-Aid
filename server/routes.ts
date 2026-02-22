import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAlertLogSchema, insertDrivingSessionSchema } from "@shared/schema";
import { z } from "zod";

const updateSessionSchema = insertDrivingSessionSchema.partial();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/sessions", async (_req, res) => {
    try {
      const session = await storage.createDrivingSession();
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/sessions", async (_req, res) => {
    try {
      const sessions = await storage.getDrivingSessions();
      res.json(sessions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/sessions/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const data = updateSessionSchema.parse(req.body);
      const session = await storage.updateDrivingSession(id, data);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      res.json(session);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const data = insertAlertLogSchema.parse(req.body);
      const alert = await storage.createAlertLog(data);
      res.json(alert);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/alerts", async (req, res) => {
    try {
      const sessionId = req.query.sessionId as string | undefined;
      const alerts = await storage.getAlertLogs(sessionId);
      res.json(alerts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return httpServer;
}
