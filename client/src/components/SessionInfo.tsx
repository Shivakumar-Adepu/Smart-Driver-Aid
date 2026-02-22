import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, AlertTriangle, Route, Zap } from "lucide-react";

interface SessionInfoProps {
  isMonitoring: boolean;
  startTime: Date | null;
  alertCount: number;
  maxFatigueScore: number;
}

export default function SessionInfo({ isMonitoring, startTime, alertCount, maxFatigueScore }: SessionInfoProps) {
  const getDuration = () => {
    if (!startTime) return "00:00:00";
    const diff = Date.now() - startTime.getTime();
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const stats = [
    {
      icon: Clock,
      label: "Duration",
      value: getDuration(),
      color: "text-blue-500",
      bg: "bg-blue-500/10 dark:bg-blue-500/15",
    },
    {
      icon: AlertTriangle,
      label: "Alerts",
      value: alertCount.toString(),
      color: alertCount > 0 ? "text-amber-500" : "text-muted-foreground",
      bg: alertCount > 0 ? "bg-amber-500/10 dark:bg-amber-500/15" : "bg-muted",
    },
    {
      icon: Zap,
      label: "Peak Score",
      value: maxFatigueScore.toFixed(1),
      color: maxFatigueScore > 60 ? "text-red-500" : maxFatigueScore > 30 ? "text-amber-500" : "text-emerald-500",
      bg: maxFatigueScore > 60 ? "bg-red-500/10 dark:bg-red-500/15" : maxFatigueScore > 30 ? "bg-amber-500/10 dark:bg-amber-500/15" : "bg-emerald-500/10 dark:bg-emerald-500/15",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3" data-testid="session-info">
      {stats.map((stat) => (
        <Card key={stat.label} className="p-3 bg-card border-card-border">
          <div className="flex items-center gap-2 mb-1.5">
            <div className={`p-1 rounded-md ${stat.bg}`}>
              <stat.icon className={`w-3 h-3 ${stat.color}`} />
            </div>
            <span className="text-[11px] text-muted-foreground">{stat.label}</span>
          </div>
          <span className="text-lg font-bold font-mono tabular-nums" data-testid={`stat-${stat.label.toLowerCase()}`}>
            {stat.value}
          </span>
        </Card>
      ))}
    </div>
  );
}
