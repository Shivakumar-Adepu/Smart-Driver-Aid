import { useEffect, useRef } from "react";
import type { FatigueAnalysis } from "@/lib/sensorSimulator";

interface FatigueGaugeProps {
  analysis: FatigueAnalysis;
}

export default function FatigueGauge({ analysis }: FatigueGaugeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 220;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2 + 10;
    const radius = 85;
    const lineWidth = 14;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const totalAngle = endAngle - startAngle;

    ctx.clearRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.strokeStyle = "rgba(128,128,128,0.15)";
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();

    const gradient = ctx.createConicGradient(startAngle, cx, cy);
    gradient.addColorStop(0, "#10b981");
    gradient.addColorStop(0.25, "#f59e0b");
    gradient.addColorStop(0.5, "#f97316");
    gradient.addColorStop(0.75, "#ef4444");
    gradient.addColorStop(1, "#dc2626");

    const scoreAngle = startAngle + (analysis.score / 100) * totalAngle;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, scoreAngle);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();

    const needleAngle = startAngle + (analysis.score / 100) * totalAngle;
    const needleLen = radius - 25;
    const needleX = cx + Math.cos(needleAngle) * needleLen;
    const needleY = cy + Math.sin(needleAngle) * needleLen;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(needleX, needleY);
    ctx.strokeStyle = analysis.color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = analysis.color;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    const isDark = document.documentElement.classList.contains("dark");
    const textColor = isDark ? "#e5e7eb" : "#1f2937";

    ctx.fillStyle = analysis.color;
    ctx.font = "bold 36px 'Open Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(Math.round(analysis.score).toString(), cx, cy - 25);

    ctx.fillStyle = textColor;
    ctx.font = "12px 'Open Sans', sans-serif";
    ctx.fillText("FATIGUE INDEX", cx, cy - 5);

    const ticks = [0, 20, 40, 60, 80, 100];
    ticks.forEach((tick) => {
      const angle = startAngle + (tick / 100) * totalAngle;
      const outerR = radius + lineWidth / 2 + 8;
      const x = cx + Math.cos(angle) * outerR;
      const y = cy + Math.sin(angle) * outerR;

      ctx.fillStyle = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)";
      ctx.font = "10px 'Open Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tick.toString(), x, y);
    });
  }, [analysis]);

  return (
    <div className="flex flex-col items-center gap-2" data-testid="fatigue-gauge">
      <canvas ref={canvasRef} />
      <div
        className="px-4 py-1.5 rounded-full text-sm font-semibold text-white"
        style={{ backgroundColor: analysis.color }}
        data-testid="fatigue-level-badge"
      >
        {analysis.label}
      </div>
    </div>
  );
}
