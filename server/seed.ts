import { db } from "./db";
import { drivingSessions, alertLogs } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingSessions = await db.select().from(drivingSessions).limit(1);
  if (existingSessions.length > 0) return;

  const now = new Date();

  const sessions = [
    {
      startTime: new Date(now.getTime() - 86400000 * 2),
      endTime: new Date(now.getTime() - 86400000 * 2 + 5400000),
      avgFatigueScore: 18.5,
      maxFatigueScore: 34.2,
      totalAlerts: 1,
      distanceKm: 85.3,
      isActive: false,
    },
    {
      startTime: new Date(now.getTime() - 86400000),
      endTime: new Date(now.getTime() - 86400000 + 7200000),
      avgFatigueScore: 42.1,
      maxFatigueScore: 71.8,
      totalAlerts: 4,
      distanceKm: 142.7,
      isActive: false,
    },
    {
      startTime: new Date(now.getTime() - 43200000),
      endTime: new Date(now.getTime() - 43200000 + 3600000),
      avgFatigueScore: 12.3,
      maxFatigueScore: 22.5,
      totalAlerts: 0,
      distanceKm: 55.1,
      isActive: false,
    },
  ];

  const insertedSessions = await db.insert(drivingSessions).values(sessions).returning();

  const sampleAlerts = [
    {
      type: "Fatigue Advisory",
      severity: "info",
      message: "Mild fatigue indicators detected. Stay alert and consider opening a window.",
      fatigueScore: 34.2,
      sensorData: { eyeOpenness: 0.65, blinkRate: 22, co2Level: 850, steeringVariance: 18 },
      sessionId: insertedSessions[0].id,
    },
    {
      type: "High Fatigue Warning",
      severity: "warning",
      message: "Significant fatigue detected. Consider stopping at the next rest area.",
      fatigueScore: 58.3,
      sensorData: { eyeOpenness: 0.42, blinkRate: 28, co2Level: 1200, steeringVariance: 35 },
      sessionId: insertedSessions[1].id,
    },
    {
      type: "Critical Fatigue",
      severity: "critical",
      message: "Extremely high fatigue detected! Please pull over immediately and take a rest.",
      fatigueScore: 71.8,
      sensorData: { eyeOpenness: 0.25, blinkRate: 35, co2Level: 1800, steeringVariance: 48 },
      sessionId: insertedSessions[1].id,
    },
    {
      type: "Air Quality Warning",
      severity: "warning",
      message: "CO\u2082 levels are high (2150 ppm). Open windows to improve ventilation.",
      fatigueScore: 45.2,
      sensorData: { eyeOpenness: 0.55, blinkRate: 24, co2Level: 2150, steeringVariance: 22 },
      sessionId: insertedSessions[1].id,
    },
    {
      type: "High Fatigue Warning",
      severity: "warning",
      message: "Significant fatigue detected. Consider stopping at the next rest area.",
      fatigueScore: 62.1,
      sensorData: { eyeOpenness: 0.38, blinkRate: 30, co2Level: 1400, steeringVariance: 40 },
      sessionId: insertedSessions[1].id,
    },
  ];

  await db.insert(alertLogs).values(sampleAlerts);

  console.log("Database seeded with sample data");
}
