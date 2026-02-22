import { useEffect, useRef, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff, Eye, EyeOff, Loader2, AlertTriangle } from "lucide-react";
import { loadFaceDetectionModel, detectEyes, isModelReady, getLoadError, resetCalibration } from "@/lib/eyeDetection";
import { checkEyeClosedAlert, resetEyeClosedTracker } from "@/lib/alertSound";

interface WebcamFeedProps {
  onEyeOpenness: (value: number) => void;
  isMonitoring: boolean;
}

export default function WebcamFeed({ onEyeOpenness, isMonitoring }: WebcamFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [leftEye, setLeftEye] = useState(0);
  const [rightEye, setRightEye] = useState(0);
  const [debugInfo, setDebugInfo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [eyesClosed, setEyesClosed] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      setModelError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      resetCalibration();

      setModelLoading(true);
      const loaded = await loadFaceDetectionModel();
      setModelReady(loaded);
      setModelLoading(false);

      if (!loaded) {
        const err = getLoadError();
        setModelError(err || "AI model failed to load. Eye detection is not available.");
        console.error("[WebcamFeed] Model load failed:", err);
      }
    } catch (err: any) {
      console.error("[WebcamFeed] Camera error:", err);
      setError("Camera access denied. Please allow camera permission and try again.");
      setCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    cancelAnimationFrame(animFrameRef.current);
    setCameraActive(false);
    setFaceDetected(false);
    setEyesClosed(false);
    resetEyeClosedTracker();
  }, []);

  useEffect(() => {
    if (!cameraActive || !isMonitoring || !modelReady) return;

    let lastDetection = 0;
    const detectionInterval = 200;
    let running = true;

    const detect = async (timestamp: number) => {
      if (!running) return;

      if (timestamp - lastDetection > detectionInterval && videoRef.current) {
        lastDetection = timestamp;
        const result = await detectEyes(videoRef.current);
        if (!running) return;

        setFaceDetected(result.faceDetected);
        setLeftEye(result.leftEyeOpen);
        setRightEye(result.rightEyeOpen);
        if (result.debug) setDebugInfo(result.debug);

        if (result.faceDetected && result.eyeOpenness >= 0) {
          onEyeOpenness(result.eyeOpenness);
          const closed = result.eyeOpenness < 0.3;
          setEyesClosed(closed);
          checkEyeClosedAlert(result.eyeOpenness);
        }
      }
      animFrameRef.current = requestAnimationFrame(detect);
    };

    animFrameRef.current = requestAnimationFrame(detect);
    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [cameraActive, isMonitoring, modelReady, onEyeOpenness]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return (
    <Card className="relative flex flex-col bg-card border-card-border" data-testid="webcam-feed">
      <div className="flex items-center justify-between gap-2 p-3 border-b">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Eye Detection Camera</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {modelLoading && (
            <Badge variant="secondary" className="text-xs">
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
              Loading AI
            </Badge>
          )}
          {modelError && (
            <Badge variant="destructive" className="text-xs">
              <AlertTriangle className="w-3 h-3 mr-1" />
              AI Error
            </Badge>
          )}
          {modelReady && !modelError && (
            <Badge variant="default" className="text-xs bg-emerald-600 dark:bg-emerald-500">
              AI Ready
            </Badge>
          )}
          {cameraActive && faceDetected && (
            <Badge variant="default" className={`text-xs ${eyesClosed ? "bg-red-600 dark:bg-red-500 animate-pulse" : "bg-blue-600 dark:bg-blue-500"}`}>
              {eyesClosed ? (
                <>
                  <EyeOff className="w-3 h-3 mr-1" />
                  EYES CLOSED
                </>
              ) : (
                <>
                  <Eye className="w-3 h-3 mr-1" />
                  Face Detected
                </>
              )}
            </Badge>
          )}
          {cameraActive && !faceDetected && modelReady && !modelError && (
            <Badge variant="secondary" className="text-xs">
              <EyeOff className="w-3 h-3 mr-1" />
              No Face
            </Badge>
          )}
        </div>
      </div>

      <div className="relative bg-black aspect-video">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
          style={{ transform: "scaleX(-1)" }}
        />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {!cameraActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted/80">
            <CameraOff className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground text-center px-4">
              {error || "Camera inactive. Click below to enable eye tracking."}
            </p>
            <Button
              size="sm"
              onClick={startCamera}
              data-testid="button-start-camera"
            >
              <Camera className="w-4 h-4 mr-1" />
              Enable Camera
            </Button>
          </div>
        )}

        {cameraActive && modelError && (
          <div className="absolute top-3 left-3 right-3 bg-red-900/80 backdrop-blur-sm rounded-md px-3 py-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
              <p className="text-xs text-red-200">
                AI model could not load. Eye detection unavailable. Use the drowsiness slider to test alerts.
              </p>
            </div>
          </div>
        )}

        {cameraActive && eyesClosed && isMonitoring && (
          <div className="absolute inset-0 border-4 border-red-500 animate-pulse pointer-events-none rounded-sm" />
        )}

        {cameraActive && faceDetected && (
          <div className="absolute bottom-3 left-3 right-3 flex gap-2">
            <div className="flex-1 bg-black/60 backdrop-blur-sm rounded-md px-3 py-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-white/70 uppercase tracking-wider">Left Eye</span>
                <span className="text-xs text-white font-mono" data-testid="text-left-eye">{(leftEye * 100).toFixed(0)}%</span>
              </div>
              <div className="h-1.5 bg-white/20 rounded-full">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${leftEye * 100}%`,
                    backgroundColor: leftEye > 0.5 ? "#10b981" : leftEye > 0.25 ? "#f59e0b" : "#ef4444",
                  }}
                />
              </div>
            </div>
            <div className="flex-1 bg-black/60 backdrop-blur-sm rounded-md px-3 py-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-white/70 uppercase tracking-wider">Right Eye</span>
                <span className="text-xs text-white font-mono" data-testid="text-right-eye">{(rightEye * 100).toFixed(0)}%</span>
              </div>
              <div className="h-1.5 bg-white/20 rounded-full">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${rightEye * 100}%`,
                    backgroundColor: rightEye > 0.5 ? "#10b981" : rightEye > 0.25 ? "#f59e0b" : "#ef4444",
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {cameraActive && (
        <div className="p-2 flex items-center justify-between gap-2">
          {debugInfo && isMonitoring && (
            <span className="text-[10px] text-muted-foreground font-mono truncate">{debugInfo}</span>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={stopCamera}
            className="ml-auto shrink-0"
            data-testid="button-stop-camera"
          >
            <CameraOff className="w-4 h-4 mr-1" />
            Stop Camera
          </Button>
        </div>
      )}
    </Card>
  );
}
