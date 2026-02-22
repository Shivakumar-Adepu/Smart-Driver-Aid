import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Bell, ShieldAlert, Info } from "lucide-react";

export interface AlertItem {
  id: string;
  type: string;
  severity: "info" | "warning" | "critical";
  message: string;
  timestamp: Date;
  fatigueScore: number;
}

interface AlertPanelProps {
  alerts: AlertItem[];
}

export default function AlertPanel({ alerts }: AlertPanelProps) {
  const severityConfig = {
    info: {
      icon: Info,
      badge: "secondary" as const,
      bg: "bg-blue-500/5 dark:bg-blue-500/10",
      border: "border-l-blue-500",
      iconColor: "text-blue-500",
    },
    warning: {
      icon: AlertTriangle,
      badge: "secondary" as const,
      bg: "bg-amber-500/5 dark:bg-amber-500/10",
      border: "border-l-amber-500",
      iconColor: "text-amber-500",
    },
    critical: {
      icon: ShieldAlert,
      badge: "destructive" as const,
      bg: "bg-red-500/5 dark:bg-red-500/10",
      border: "border-l-red-500",
      iconColor: "text-red-500",
    },
  };

  return (
    <Card className="bg-card border-card-border flex flex-col" data-testid="alert-panel">
      <div className="flex items-center justify-between gap-2 p-3 border-b">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Alert Log</span>
        </div>
        {alerts.length > 0 && (
          <Badge variant="secondary" className="text-xs">
            {alerts.length}
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1 max-h-[300px]">
        {alerts.length === 0 ? (
          <div className="p-6 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-2">
              <Bell className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">No alerts yet</p>
            <p className="text-xs text-muted-foreground mt-1">Alerts will appear here when fatigue is detected</p>
          </div>
        ) : (
          <div className="p-2 space-y-1.5">
            {alerts.slice().reverse().map((alert) => {
              const config = severityConfig[alert.severity];
              const Icon = config.icon;
              return (
                <div
                  key={alert.id}
                  className={`p-2.5 rounded-md ${config.bg} border-l-2 ${config.border}`}
                  data-testid={`alert-item-${alert.id}`}
                >
                  <div className="flex items-start gap-2">
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${config.iconColor}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5 flex-wrap">
                        <span className="text-xs font-medium">{alert.type}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {alert.timestamp.toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{alert.message}</p>
                      <span className="text-[10px] text-muted-foreground mt-1 block">
                        Score: {alert.fatigueScore.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </Card>
  );
}
