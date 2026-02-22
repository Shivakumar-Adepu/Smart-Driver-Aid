import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Sliders, Moon } from "lucide-react";

interface DrowsinessControlsProps {
  drowsinessLevel: number;
  onDrowsinessChange: (value: number) => void;
  isMonitoring: boolean;
}

export default function DrowsinessControls({ drowsinessLevel, onDrowsinessChange, isMonitoring }: DrowsinessControlsProps) {
  const getLevelLabel = (val: number) => {
    if (val < 0.2) return "Wide Awake";
    if (val < 0.4) return "Slightly Tired";
    if (val < 0.6) return "Fatigued";
    if (val < 0.8) return "Very Drowsy";
    return "Falling Asleep";
  };

  const getLevelColor = (val: number) => {
    if (val < 0.2) return "#10b981";
    if (val < 0.4) return "#f59e0b";
    if (val < 0.6) return "#f97316";
    if (val < 0.8) return "#ef4444";
    return "#dc2626";
  };

  return (
    <Card className="p-4 bg-card border-card-border" data-testid="drowsiness-controls">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Moon className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-medium">Drowsiness Simulator</h3>
        </div>
        <Badge
          variant="secondary"
          className="text-xs"
          style={{ color: getLevelColor(drowsinessLevel) }}
        >
          {getLevelLabel(drowsinessLevel)}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Adjust to simulate drowsiness level when camera is not in use
      </p>

      <div className="relative">
        <div className="h-2 rounded-full mb-1" style={{
          background: "linear-gradient(to right, #10b981, #f59e0b, #f97316, #ef4444, #dc2626)"
        }} />
        <Slider
          disabled={!isMonitoring}
          min={0}
          max={100}
          step={1}
          value={[drowsinessLevel * 100]}
          onValueChange={([val]) => onDrowsinessChange(val / 100)}
          data-testid="slider-drowsiness"
        />
      </div>

      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">Alert</span>
        <span className="text-[10px] text-muted-foreground">Drowsy</span>
      </div>
    </Card>
  );
}
