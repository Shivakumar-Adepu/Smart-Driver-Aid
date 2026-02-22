import type { SensorData } from "@shared/schema";

let simulationTime = 0;
let drowsinessLevel = 0;
let baseLatitude = 40.7128;
let baseLongitude = -74.006;
let heading = 0;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function noise(t: number): number {
  return Math.sin(t * 2.1) * 0.3 + Math.sin(t * 5.3) * 0.2 + Math.sin(t * 11.7) * 0.1 + Math.random() * 0.4;
}

export function setDrowsinessLevel(level: number) {
  drowsinessLevel = clamp(level, 0, 1);
}

export function getDrowsinessLevel(): number {
  return drowsinessLevel;
}

export function resetSimulation() {
  simulationTime = 0;
  drowsinessLevel = 0;
  baseLatitude = 40.7128;
  baseLongitude = -74.006;
  heading = 0;
}

export function generateSensorData(eyeOpennessFromCamera?: number): SensorData {
  simulationTime += 0.05;

  const timeFatigue = Math.min(1, simulationTime / 600);
  const cyclicDrowsiness = Math.sin(simulationTime * 0.02) * 0.15 + 0.15;
  const combinedDrowsiness = clamp(drowsinessLevel * 0.6 + timeFatigue * 0.25 + cyclicDrowsiness * 0.15, 0, 1);

  const eyeOpenness = eyeOpennessFromCamera !== undefined
    ? eyeOpennessFromCamera
    : clamp(1 - combinedDrowsiness * 0.8 + noise(simulationTime) * 0.15, 0, 1);

  const blinkRate = clamp(
    lerp(15, 35, combinedDrowsiness) + noise(simulationTime * 1.5) * 5,
    8, 45
  );

  const irReflectance = clamp(
    lerp(0.85, 0.4, combinedDrowsiness) + noise(simulationTime * 0.8) * 0.08,
    0, 1
  );

  const ambientLight = clamp(
    lerp(75, 30, timeFatigue * 0.5) + noise(simulationTime * 0.3) * 15 + Math.sin(simulationTime * 0.01) * 20,
    0, 100
  );

  const co2Level = clamp(
    lerp(400, 2500, combinedDrowsiness * 0.7 + timeFatigue * 0.3) + noise(simulationTime * 0.5) * 200,
    300, 5000
  );

  const steeringVariance = clamp(
    lerp(5, 65, combinedDrowsiness) + noise(simulationTime * 2) * 10,
    0, 100
  );

  const speed = clamp(
    lerp(80, 50, combinedDrowsiness * 0.5) + noise(simulationTime * 0.7) * 15,
    0, 200
  );

  heading += (noise(simulationTime * 0.3) - 0.3) * 0.002;
  const speedMs = speed / 3600;
  baseLatitude += Math.cos(heading) * speedMs * 0.00001;
  baseLongitude += Math.sin(heading) * speedMs * 0.00001;

  return {
    eyeOpenness,
    blinkRate: Math.round(blinkRate),
    irReflectance: Math.round(irReflectance * 100) / 100,
    ambientLight: Math.round(ambientLight),
    co2Level: Math.round(co2Level),
    steeringVariance: Math.round(steeringVariance * 10) / 10,
    speed: Math.round(speed * 10) / 10,
    latitude: Math.round(baseLatitude * 10000) / 10000,
    longitude: Math.round(baseLongitude * 10000) / 10000,
  };
}

export interface FatigueAnalysis {
  score: number;
  level: "safe" | "mild" | "moderate" | "high" | "critical";
  label: string;
  color: string;
  contributions: {
    name: string;
    value: number;
    weight: number;
    weighted: number;
    status: "normal" | "warning" | "danger";
  }[];
}

export function calculateFatigueRisk(data: SensorData): FatigueAnalysis {
  const eyeScore = clamp((1 - data.eyeOpenness) * 1.2, 0, 1);
  const blinkScore = clamp((data.blinkRate - 15) / 25, 0, 1);
  const irScore = clamp((1 - data.irReflectance) * 0.9, 0, 1);
  const lightScore = clamp((80 - data.ambientLight) / 60, 0, 1);
  const co2Score = clamp((data.co2Level - 600) / 2000, 0, 1);
  const steeringScore = clamp(data.steeringVariance / 60, 0, 1);

  const weights = {
    eye: 0.30,
    blink: 0.15,
    ir: 0.12,
    light: 0.10,
    co2: 0.15,
    steering: 0.18,
  };

  const weightedScore =
    eyeScore * weights.eye +
    blinkScore * weights.blink +
    irScore * weights.ir +
    lightScore * weights.light +
    co2Score * weights.co2 +
    steeringScore * weights.steering;

  const finalScore = clamp(weightedScore * 100, 0, 100);

  let level: FatigueAnalysis["level"];
  let label: string;
  let color: string;

  if (finalScore < 20) { level = "safe"; label = "Alert & Safe"; color = "#10b981"; }
  else if (finalScore < 40) { level = "mild"; label = "Mild Fatigue"; color = "#f59e0b"; }
  else if (finalScore < 60) { level = "moderate"; label = "Moderate Fatigue"; color = "#f97316"; }
  else if (finalScore < 80) { level = "high"; label = "High Fatigue"; color = "#ef4444"; }
  else { level = "critical"; label = "CRITICAL - Pull Over!"; color = "#dc2626"; }

  function getStatus(val: number): "normal" | "warning" | "danger" {
    if (val < 0.35) return "normal";
    if (val < 0.65) return "warning";
    return "danger";
  }

  const contributions = [
    { name: "Eye Closure", value: eyeScore, weight: weights.eye, weighted: eyeScore * weights.eye, status: getStatus(eyeScore) },
    { name: "Blink Rate", value: blinkScore, weight: weights.blink, weighted: blinkScore * weights.blink, status: getStatus(blinkScore) },
    { name: "IR Sensor", value: irScore, weight: weights.ir, weighted: irScore * weights.ir, status: getStatus(irScore) },
    { name: "Ambient Light", value: lightScore, weight: weights.light, weighted: lightScore * weights.light, status: getStatus(lightScore) },
    { name: "CO₂ Level", value: co2Score, weight: weights.co2, weighted: co2Score * weights.co2, status: getStatus(co2Score) },
    { name: "Steering", value: steeringScore, weight: weights.steering, weighted: steeringScore * weights.steering, status: getStatus(steeringScore) },
  ] as FatigueAnalysis["contributions"];

  return { score: Math.round(finalScore * 10) / 10, level, label, color, contributions };
}
