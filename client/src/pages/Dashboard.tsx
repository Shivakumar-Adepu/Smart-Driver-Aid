import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Square, Shield, Volume2, Navigation, Phone } from "lucide-react";
import FatigueGauge from "@/components/FatigueGauge";
import WebcamFeed from "@/components/WebcamFeed";
import SensorPanel from "@/components/SensorPanel";
import SensorFusionChart from "@/components/SensorFusionChart";
import AlertPanel, { type AlertItem } from "@/components/AlertPanel";
import FatigueTimeline from "@/components/FatigueTimeline";
import DrowsinessControls from "@/components/DrowsinessControls";
import SessionInfo from "@/components/SessionInfo";
import SessionHistory from "@/components/SessionHistory";
import AlertOverlay from "@/components/AlertOverlay";
import ThemeToggle from "@/components/ThemeToggle";
import { EmergencyContactBadge, EmergencyContactSetup, getEmergencyContact, type EmergencyContactData } from "@/components/EmergencyContact";
import { playAlertSound, checkEyeClosedAlert, resetEyeClosedTracker, initAudio, testSound } from "@/lib/alertSound";
import { loadYouTubeAPI, playAlertSong, stopAlertSong } from "@/lib/youtubePlayer";
import {
  generateSensorData,
  calculateFatigueRisk,
  setDrowsinessLevel,
  resetSimulation,
  setSteeringSensorConnected,
  type FatigueAnalysis,
} from "@/lib/sensorSimulator";
import type { SensorData, DrivingSession } from "@shared/schema";

const MAX_HISTORY_POINTS = 120;
const ALERT_COOLDOWN = 15000;

export default function Dashboard() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [sensorData, setSensorData] = useState<SensorData>({
    eyeOpenness: 1, blinkRate: 15, irReflectance: 0.85,
    ambientLight: 70, co2Level: 450, steeringSensorConnected: false,
  });
  const [fatigueAnalysis, setFatigueAnalysis] = useState<FatigueAnalysis>({
    score: 0, level: "safe", label: "Alert & Safe", color: "#10b981", contributions: [],
  });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [fatigueHistory, setFatigueHistory] = useState<number[]>([]);
  const [drowsiness, setDrowsiness] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [maxFatigue, setMaxFatigue] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [steeringConnected, setSteeringConnected] = useState(false);
  const [showEmergencySetup, setShowEmergencySetup] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState<EmergencyContactData | null>(getEmergencyContact());
  const [overlayAlert, setOverlayAlert] = useState<{ visible: boolean; message: string; score: number }>({
    visible: false, message: "", score: 0,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAlertTimeRef = useRef(0);
  const cameraEyeOpennessRef = useRef<number>(-1);
  const tickCountRef = useRef(0);
  const alertSongPlayedRef = useRef(false);

  useEffect(() => {
    loadYouTubeAPI();
  }, []);

  const sessionsQuery = useQuery<DrivingSession[]>({
    queryKey: ["/api/sessions"],
  });

  const startSessionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sessions");
      return res.json();
    },
    onSuccess: (data: DrivingSession) => {
      setSessionId(data.id);
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
    },
  });

  const endSessionMutation = useMutation({
    mutationFn: async (data: { id: string; avgFatigueScore: number; maxFatigueScore: number; totalAlerts: number }) => {
      const res = await apiRequest("PATCH", `/api/sessions/${data.id}`, {
        avgFatigueScore: data.avgFatigueScore,
        maxFatigueScore: data.maxFatigueScore,
        totalAlerts: data.totalAlerts,
        isActive: false,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
    },
  });

  const createAlertMutation = useMutation({
    mutationFn: async (data: { type: string; severity: string; message: string; fatigueScore: number; sensorData: any; sessionId: string | null }) => {
      return apiRequest("POST", "/api/alerts", data);
    },
  });

  const handleEyeOpenness = useCallback((value: number) => {
    cameraEyeOpennessRef.current = value;
  }, []);

  const startMonitoring = useCallback(() => {
    initAudio();
    resetSimulation();
    resetEyeClosedTracker();
    setIsMonitoring(true);
    setStartTime(new Date());
    setAlerts([]);
    setFatigueHistory([]);
    setMaxFatigue(0);
    cameraEyeOpennessRef.current = -1;
    tickCountRef.current = 0;
    alertSongPlayedRef.current = false;
    startSessionMutation.mutate();
  }, [startSessionMutation]);

  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
    stopAlertSong();
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (sessionId) {
      const avgScore = fatigueHistory.length > 0
        ? fatigueHistory.reduce((a, b) => a + b, 0) / fatigueHistory.length
        : 0;
      endSessionMutation.mutate({
        id: sessionId,
        avgFatigueScore: avgScore,
        maxFatigueScore: maxFatigue,
        totalAlerts: alerts.length,
      });
    }
    setSessionId(null);
  }, [sessionId, fatigueHistory, maxFatigue, alerts.length, endSessionMutation]);

  useEffect(() => {
    if (!isMonitoring) return;

    const tick = () => {
      tickCountRef.current++;
      setDrowsinessLevel(drowsiness);

      const eyeFromCamera = cameraEyeOpennessRef.current >= 0 ? cameraEyeOpennessRef.current : undefined;
      const data = generateSensorData(eyeFromCamera);
      const analysis = calculateFatigueRisk(data);

      setSensorData(data);
      setFatigueAnalysis(analysis);

      checkEyeClosedAlert(data.eyeOpenness);

      if (tickCountRef.current % 3 === 0) {
        setFatigueHistory((prev) => {
          const next = [...prev, analysis.score];
          return next.length > MAX_HISTORY_POINTS ? next.slice(-MAX_HISTORY_POINTS) : next;
        });
      }

      setMaxFatigue((prev) => Math.max(prev, analysis.score));

      const now = Date.now();
      if (now - lastAlertTimeRef.current > ALERT_COOLDOWN) {
        let alertData: { type: string; severity: "info" | "warning" | "critical"; message: string } | null = null;

        if (analysis.score >= 75) {
          alertData = {
            type: "Critical Fatigue",
            severity: "critical",
            message: "Extremely high fatigue detected! Eyes appear closed. Please wake up and pull over immediately!",
          };
          setOverlayAlert({ visible: true, message: alertData.message, score: analysis.score });
          playAlertSound("critical");
        } else if (analysis.score >= 55) {
          alertData = {
            type: "High Fatigue Warning",
            severity: "warning",
            message: "Significant drowsiness detected. Your eyes are closing frequently. Consider taking a break.",
          };
          playAlertSound("warning");
        } else if (analysis.score >= 40) {
          alertData = {
            type: "Fatigue Advisory",
            severity: "info",
            message: "Mild fatigue indicators detected. Stay alert and consider opening a window.",
          };
          playAlertSound("info");
        }

        if (data.co2Level > 2000 && analysis.score >= 30) {
          alertData = {
            type: "Air Quality Warning",
            severity: "warning",
            message: `CO\u2082 levels are high (${data.co2Level} ppm). Open windows to improve ventilation.`,
          };
          playAlertSound("warning");
        }

        if (alertData) {
          lastAlertTimeRef.current = now;
          const newAlert: AlertItem = {
            id: `alert-${now}`,
            ...alertData,
            timestamp: new Date(),
            fatigueScore: analysis.score,
          };
          setAlerts((prev) => {
            const updated = [...prev, newAlert];
            if (updated.length >= 3 && !alertSongPlayedRef.current) {
              alertSongPlayedRef.current = true;
              playAlertSong();
            }
            return updated;
          });

          createAlertMutation.mutate({
            ...alertData,
            fatigueScore: analysis.score,
            sensorData: data,
            sessionId,
          });
        }
      }
    };

    intervalRef.current = setInterval(tick, 500);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isMonitoring, drowsiness, sessionId, createAlertMutation]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-[1600px] mx-auto px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-primary text-primary-foreground">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">DriveGuard AI</h1>
              <p className="text-[11px] text-muted-foreground">Smart Driver Safety System</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isMonitoring && (
              <Badge variant="secondary" className="text-xs">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5 animate-pulse" />
                MONITORING
              </Badge>
            )}

            <EmergencyContactBadge onClick={() => setShowEmergencySetup(true)} contact={emergencyContact} />

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const newState = !steeringConnected;
                setSteeringConnected(newState);
                setSteeringSensorConnected(newState);
              }}
              data-testid="button-toggle-steering"
              className={steeringConnected ? "border-emerald-500 text-emerald-600 dark:text-emerald-400" : ""}
            >
              <Navigation className="w-4 h-4 mr-1" />
              {steeringConnected ? "Steering: ON" : "Steering: OFF"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={testSound}
              data-testid="button-test-sound"
            >
              <Volume2 className="w-4 h-4 mr-1" />
              Test Sound
            </Button>

            {!isMonitoring ? (
              <Button
                onClick={startMonitoring}
                disabled={startSessionMutation.isPending}
                data-testid="button-start-monitoring"
              >
                <Play className="w-4 h-4 mr-1" />
                Start Monitoring
              </Button>
            ) : (
              <Button
                variant="destructive"
                onClick={stopMonitoring}
                data-testid="button-stop-monitoring"
              >
                <Square className="w-4 h-4 mr-1" />
                Stop
              </Button>
            )}

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4">
        <SessionInfo
          isMonitoring={isMonitoring}
          startTime={startTime}
          alertCount={alerts.length}
          maxFatigueScore={maxFatigue}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
          <div className="lg:col-span-5 space-y-4">
            <WebcamFeed onEyeOpenness={handleEyeOpenness} isMonitoring={isMonitoring} />
            <DrowsinessControls
              drowsinessLevel={drowsiness}
              onDrowsinessChange={setDrowsiness}
              isMonitoring={isMonitoring}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="flex justify-center">
              <FatigueGauge analysis={fatigueAnalysis} />
            </div>
            <SensorFusionChart analysis={fatigueAnalysis} />
            <FatigueTimeline history={fatigueHistory} maxPoints={MAX_HISTORY_POINTS} />
          </div>

          <div className="lg:col-span-3 space-y-4">
            <SensorPanel data={sensorData} isMonitoring={isMonitoring} />
            <AlertPanel alerts={alerts} />
            <SessionHistory
              sessions={sessionsQuery.data || []}
              isLoading={sessionsQuery.isLoading}
            />
          </div>
        </div>
      </main>

      <AlertOverlay
        visible={overlayAlert.visible}
        message={overlayAlert.message}
        fatigueScore={overlayAlert.score}
        onDismiss={() => setOverlayAlert((prev) => ({ ...prev, visible: false }))}
        emergencyContact={emergencyContact}
      />

      {showEmergencySetup && (
        <EmergencyContactSetup
          onClose={() => setShowEmergencySetup(false)}
          onSave={(contact) => setEmergencyContact(contact)}
        />
      )}
    </div>
  );
}
