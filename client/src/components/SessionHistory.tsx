import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Clock, AlertTriangle, Zap } from "lucide-react";
import type { DrivingSession } from "@shared/schema";

interface SessionHistoryProps {
  sessions: DrivingSession[];
  isLoading: boolean;
}

export default function SessionHistory({ sessions, isLoading }: SessionHistoryProps) {
  const formatDuration = (start: string | Date, end: string | Date | null) => {
    const s = new Date(start).getTime();
    const e = end ? new Date(end).getTime() : Date.now();
    const diff = e - s;
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    if (hrs > 0) return `${hrs}h ${m}m`;
    return `${m}m`;
  };

  const getRiskBadge = (score: number | null) => {
    const s = score || 0;
    if (s < 20) return { label: "Safe", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" };
    if (s < 40) return { label: "Low Risk", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" };
    if (s < 60) return { label: "Moderate", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" };
    return { label: "High Risk", color: "bg-red-500/10 text-red-600 dark:text-red-400" };
  };

  return (
    <Card className="bg-card border-card-border" data-testid="session-history">
      <div className="flex items-center gap-2 p-3 border-b">
        <History className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium">Session History</span>
      </div>

      <ScrollArea className="max-h-[280px]">
        {isLoading ? (
          <div className="p-3 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-3 rounded-md bg-muted/50 animate-pulse h-16" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-6 flex flex-col items-center text-center">
            <History className="w-8 h-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No previous sessions</p>
          </div>
        ) : (
          <div className="p-2 space-y-1.5">
            {sessions.map((session) => {
              const risk = getRiskBadge(session.maxFatigueScore);
              return (
                <div
                  key={session.id}
                  className="p-3 rounded-md bg-muted/30 hover-elevate"
                  data-testid={`session-item-${session.id}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="text-xs font-medium">
                      {new Date(session.startTime).toLocaleDateString()} {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${risk.color}`}>
                      {risk.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground">
                        {formatDuration(session.startTime, session.endTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground">{session.totalAlerts} alerts</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground">Peak: {(session.maxFatigueScore || 0).toFixed(1)}</span>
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
