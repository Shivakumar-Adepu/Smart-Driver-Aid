import { useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

interface FatigueTimelineProps {
  history: number[];
  maxPoints: number;
}

export default function FatigueTimeline({ history, maxPoints }: FatigueTimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 8, right: 8, bottom: 20, left: 30 };
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.classList.contains("dark");

    const zones = [
      { from: 0, to: 20, color: isDark ? "rgba(16,185,129,0.06)" : "rgba(16,185,129,0.08)" },
      { from: 20, to: 40, color: isDark ? "rgba(245,158,11,0.06)" : "rgba(245,158,11,0.08)" },
      { from: 40, to: 60, color: isDark ? "rgba(249,115,22,0.06)" : "rgba(249,115,22,0.08)" },
      { from: 60, to: 80, color: isDark ? "rgba(239,68,68,0.06)" : "rgba(239,68,68,0.08)" },
      { from: 80, to: 100, color: isDark ? "rgba(220,38,38,0.08)" : "rgba(220,38,38,0.1)" },
    ];

    zones.forEach((zone) => {
      const y1 = padding.top + plotH * (1 - zone.to / 100);
      const y2 = padding.top + plotH * (1 - zone.from / 100);
      ctx.fillStyle = zone.color;
      ctx.fillRect(padding.left, y1, plotW, y2 - y1);
    });

    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
    ctx.lineWidth = 1;
    [0, 25, 50, 75, 100].forEach((val) => {
      const y = padding.top + plotH * (1 - val / 100);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      ctx.fillStyle = isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)";
      ctx.font = "10px 'Open Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(val.toString(), padding.left - 5, y);
    });

    if (history.length < 2) return;

    const points = history.map((v, i) => ({
      x: padding.left + (i / (maxPoints - 1)) * plotW,
      y: padding.top + plotH * (1 - v / 100),
    }));

    const gradient = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
    gradient.addColorStop(0, "rgba(220,38,38,0.3)");
    gradient.addColorStop(0.3, "rgba(239,68,68,0.2)");
    gradient.addColorStop(0.5, "rgba(249,115,22,0.15)");
    gradient.addColorStop(0.7, "rgba(245,158,11,0.1)");
    gradient.addColorStop(1, "rgba(16,185,129,0.05)");

    ctx.beginPath();
    ctx.moveTo(points[0].x, h - padding.bottom);
    ctx.lineTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cpX = (points[i - 1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cpX, points[i - 1].y, cpX, points[i].y, points[i].x, points[i].y);
    }
    ctx.lineTo(points[points.length - 1].x, h - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cpX = (points[i - 1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cpX, points[i - 1].y, cpX, points[i].y, points[i].x, points[i].y);
    }

    const lineGrad = ctx.createLinearGradient(points[0].x, 0, points[points.length - 1].x, 0);
    lineGrad.addColorStop(0, "#10b981");
    lineGrad.addColorStop(0.5, "#f59e0b");
    lineGrad.addColorStop(1, "#ef4444");

    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (points.length > 0) {
      const last = points[points.length - 1];
      const lastVal = history[history.length - 1];
      let dotColor = "#10b981";
      if (lastVal > 60) dotColor = "#ef4444";
      else if (lastVal > 40) dotColor = "#f97316";
      else if (lastVal > 20) dotColor = "#f59e0b";

      ctx.beginPath();
      ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      ctx.strokeStyle = isDark ? "#1f2937" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [history, maxPoints]);

  return (
    <Card className="p-4 bg-card border-card-border" data-testid="fatigue-timeline">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">Fatigue Score Timeline</h3>
      </div>
      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: "140px" }}
      />
    </Card>
  );
}
