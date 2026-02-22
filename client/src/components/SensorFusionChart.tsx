import type { FatigueAnalysis } from "@/lib/sensorSimulator";
import { Card } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

interface SensorFusionChartProps {
  analysis: FatigueAnalysis;
}

export default function SensorFusionChart({ analysis }: SensorFusionChartProps) {
  const statusColors = {
    normal: { bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
    warning: { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" },
    danger: { bar: "bg-red-500", text: "text-red-600 dark:text-red-400" },
  };

  return (
    <Card className="p-4 bg-card border-card-border" data-testid="sensor-fusion-chart">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">Sensor Fusion Weights</h3>
      </div>

      <div className="space-y-3">
        {analysis.contributions.map((c) => {
          const colors = statusColors[c.status];
          return (
            <div key={c.name} data-testid={`fusion-${c.name.toLowerCase().replace(/[₂\s]/g, "-")}`}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs text-muted-foreground">{c.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">w:{(c.weight * 100).toFixed(0)}%</span>
                  <span className={`text-xs font-mono font-medium ${colors.text}`}>
                    {(c.value * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="h-2 bg-muted rounded-full">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${colors.bar}`}
                  style={{ width: `${c.value * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">Weighted Fatigue Index</span>
        <span
          className="text-lg font-bold font-mono"
          style={{ color: analysis.color }}
          data-testid="fusion-total-score"
        >
          {analysis.score.toFixed(1)}
        </span>
      </div>
    </Card>
  );
}
