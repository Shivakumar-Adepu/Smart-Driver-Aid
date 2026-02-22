import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Speedometer } from "lucide-react";
import type { SensorData } from "@shared/schema";

interface GPSTrackerProps {
  data: SensorData;
  isMonitoring: boolean;
}

export default function GPSTracker({ data, isMonitoring }: GPSTrackerProps) {
  const getSpeedColor = (speed: number) => {
    if (speed < 60) return "#10b981";
    if (speed < 100) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <Card className="p-4 bg-card border-card-border" data-testid="gps-tracker">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-medium">GPS & Speed</h3>
        </div>
        {isMonitoring && (
          <Badge variant="secondary" className="text-xs">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
            Live
          </Badge>
        )}
      </div>

      {!isMonitoring ? (
        <div className="space-y-3">
          <div className="h-16 bg-muted rounded-md animate-pulse" />
          <div className="h-8 bg-muted rounded-md animate-pulse w-2/3" />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <svg viewBox="0 0 120 80" className="w-32">
                <path
                  d="M 10 70 Q 60 -10 110 70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <path
                  d="M 10 70 Q 60 -10 110 70"
                  fill="none"
                  stroke={getSpeedColor(data.speed)}
                  strokeWidth="3"
                  strokeDasharray={`${(data.speed / 200) * 150} 150`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
                <span
                  className="text-2xl font-bold font-mono tabular-nums"
                  style={{ color: getSpeedColor(data.speed) }}
                  data-testid="speed-value"
                >
                  {Math.round(data.speed)}
                </span>
                <span className="text-[10px] text-muted-foreground">km/h</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Navigation className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Latitude</span>
              </div>
              <span className="text-xs font-mono tabular-nums" data-testid="gps-lat">{data.latitude.toFixed(4)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Navigation className="w-3 h-3 text-muted-foreground rotate-90" />
                <span className="text-xs text-muted-foreground">Longitude</span>
              </div>
              <span className="text-xs font-mono tabular-nums" data-testid="gps-lng">{data.longitude.toFixed(4)}</span>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
