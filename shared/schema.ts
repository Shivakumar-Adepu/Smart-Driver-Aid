import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const alertLogs = pgTable("alert_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(),
  severity: text("severity").notNull(),
  message: text("message").notNull(),
  fatigueScore: real("fatigue_score").notNull(),
  sensorData: jsonb("sensor_data"),
  sessionId: varchar("session_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const drivingSessions = pgTable("driving_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  avgFatigueScore: real("avg_fatigue_score").default(0),
  maxFatigueScore: real("max_fatigue_score").default(0),
  totalAlerts: integer("total_alerts").default(0),
  distanceKm: real("distance_km").default(0),
  isActive: boolean("is_active").default(true),
});

export const insertAlertLogSchema = createInsertSchema(alertLogs).omit({ id: true, createdAt: true });
export const insertDrivingSessionSchema = createInsertSchema(drivingSessions).omit({ id: true, startTime: true });

export type InsertAlertLog = z.infer<typeof insertAlertLogSchema>;
export type AlertLog = typeof alertLogs.$inferSelect;
export type InsertDrivingSession = z.infer<typeof insertDrivingSessionSchema>;
export type DrivingSession = typeof drivingSessions.$inferSelect;

export const sensorDataSchema = z.object({
  eyeOpenness: z.number().min(0).max(1),
  blinkRate: z.number().min(0),
  irReflectance: z.number().min(0).max(1),
  ambientLight: z.number().min(0).max(100),
  co2Level: z.number().min(300).max(5000),
  steeringVariance: z.number().min(0).max(100),
  speed: z.number().min(0).max(200),
  latitude: z.number(),
  longitude: z.number(),
});

export type SensorData = z.infer<typeof sensorDataSchema>;
