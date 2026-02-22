import { Card } from "@/components/ui/card";
import type { SensorData } from "@shared/schema";
import { Eye, Sun, Wind, Navigation, Gauge, Radio, Activity } from "lucide-react";

interface SensorPanelProps {
  data: SensorData;
  isMonitoring: boolean;
}

interface SensorCardProps {
  icon: any;
  label: string;
  value: string;
  unit: string;
  status: "normal" | "warning" | "danger";
  barValue: number;
  testId: string;
}

function SensorCard({ icon: Icon, label, value, unit, status, barValue, testId }: SensorCardProps) {
  const statusColors = {
    normal: { bar: "#10b981", bg: "bg-emerald-500/10 dark:bg-emerald-500/15", text: "text-emerald-600 dark:text-emerald-400" },
    warning: { bar: "#f59e0b", bg: "bg-amber-500/10 dark:bg-amber-500/15", text: "text-amber-600 dark:text-amber-400" },
    danger: { bar: "#ef4444", bg: "bg-red-500/10 dark:bg-red-500/15", text: "text-red-600 dark:text-red-400" },
  };

  const colors = statusColors[status];

  return (
    <Card className="p-3 bg-card border-card-border" data-testid={testId}>
      <div className="flex items-start justify-between gap-1 mb-2">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-md ${colors.bg}`}>
            <Icon className={`w-3.5 h-3.5 ${colors.text}`} />
          </div>
          <span className="text-xs text-muted-foreground font-medium">{label}</span>
        </div>
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-xl font-bold font-mono tabular-nums" data-testid={`${testId}-value`}>
          {value}
        </span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, barValue)}%`, backgroundColor: colors.bar }}
        />
      </div>
    </Card>
  );
}

export default function SensorPanel({ data, isMonitoring }: SensorPanelProps) {
  function getEyeStatus(val: number): "normal" | "warning" | "danger" {
    if (val > 0.6) return "normal";
    if (val > 0.35) return "warning";
    return "danger";
  }

  function getBlinkStatus(val: number): "normal" | "warning" | "danger" {
    if (val < 20) return "normal";
    if (val < 30) return "warning";
    return "danger";
  }

  function getIRStatus(val: number): "normal" | "warning" | "danger" {
    if (val > 0.7) return "normal";
    if (val > 0.5) return "warning";
    return "danger";
  }

  function getLightStatus(val: number): "normal" | "warning" | "danger" {
    if (val > 50) return "normal";
    if (val > 25) return "warning";
    return "danger";
  }

  function getCO2Status(val: number): "normal" | "warning" | "danger" {
    if (val < 800) return "normal";
    if (val < 1500) return "warning";
    return "danger";
  }

  function getSteeringStatus(val: number): "normal" | "warning" | "danger" {
    if (val < 20) return "normal";
    if (val < 40) return "warning";
    return "danger";
  }

  if (!isMonitoring) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="p-3 bg-card border-card-border">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-md bg-muted animate-pulse" />
              <div className="h-3 w-16 bg-muted rounded animate-pulse" />
            </div>
            <div className="h-6 w-12 bg-muted rounded animate-pulse mb-2" />
            <div className="h-1.5 bg-muted rounded-full" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3" data-testid="sensor-panel">
      <SensorCard
        icon={Eye}
        label="Eye Openness"
        value={(data.eyeOpenness * 100).toFixed(0)}
        unit="%"
        status={getEyeStatus(data.eyeOpenness)}
        barValue={data.eyeOpenness * 100}
        testId="sensor-eye"
      />
      <SensorCard
        icon={Activity}
        label="Blink Rate"
        value={data.blinkRate.toString()}
        unit="bpm"
        status={getBlinkStatus(data.blinkRate)}
        barValue={(data.blinkRate / 45) * 100}
        testId="sensor-blink"
      />
      <SensorCard
        icon={Radio}
        label="IR Reflectance"
        value={(data.irReflectance * 100).toFixed(0)}
        unit="%"
        status={getIRStatus(data.irReflectance)}
        barValue={data.irReflectance * 100}
        testId="sensor-ir"
      />
      <SensorCard
        icon={Sun}
        label="Ambient Light"
        value={data.ambientLight.toString()}
        unit="lux"
        status={getLightStatus(data.ambientLight)}
        barValue={data.ambientLight}
        testId="sensor-light"
      />
      <SensorCard
        icon={Wind}
        label="CO₂ Level"
        value={data.co2Level.toString()}
        unit="ppm"
        status={getCO2Status(data.co2Level)}
        barValue={(data.co2Level / 3000) * 100}
        testId="sensor-co2"
      />
      <SensorCard
        icon={Gauge}
        label="Steering Variance"
        value={data.steeringVariance.toFixed(1)}
        unit="deg"
        status={getSteeringStatus(data.steeringVariance)}
        barValue={(data.steeringVariance / 60) * 100}
        testId="sensor-steering"
      />
    </div>
  );
}
