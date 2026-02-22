import { type InsertAlertLog, type AlertLog, type InsertDrivingSession, type DrivingSession, alertLogs, drivingSessions } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createAlertLog(log: InsertAlertLog): Promise<AlertLog>;
  getAlertLogs(sessionId?: string): Promise<AlertLog[]>;
  createDrivingSession(): Promise<DrivingSession>;
  updateDrivingSession(id: string, data: Partial<InsertDrivingSession>): Promise<DrivingSession | undefined>;
  getDrivingSessions(): Promise<DrivingSession[]>;
  getDrivingSession(id: string): Promise<DrivingSession | undefined>;
}

export class DatabaseStorage implements IStorage {
  async createAlertLog(log: InsertAlertLog): Promise<AlertLog> {
    const [result] = await db.insert(alertLogs).values(log).returning();
    return result;
  }

  async getAlertLogs(sessionId?: string): Promise<AlertLog[]> {
    if (sessionId) {
      return db.select().from(alertLogs).where(eq(alertLogs.sessionId, sessionId)).orderBy(desc(alertLogs.createdAt));
    }
    return db.select().from(alertLogs).orderBy(desc(alertLogs.createdAt)).limit(100);
  }

  async createDrivingSession(): Promise<DrivingSession> {
    const [result] = await db.insert(drivingSessions).values({}).returning();
    return result;
  }

  async updateDrivingSession(id: string, data: Partial<InsertDrivingSession>): Promise<DrivingSession | undefined> {
    const [result] = await db
      .update(drivingSessions)
      .set({ ...data, endTime: new Date() })
      .where(eq(drivingSessions.id, id))
      .returning();
    return result;
  }

  async getDrivingSessions(): Promise<DrivingSession[]> {
    return db.select().from(drivingSessions).orderBy(desc(drivingSessions.startTime)).limit(20);
  }

  async getDrivingSession(id: string): Promise<DrivingSession | undefined> {
    const [result] = await db.select().from(drivingSessions).where(eq(drivingSessions.id, id));
    return result;
  }
}

export const storage = new DatabaseStorage();
