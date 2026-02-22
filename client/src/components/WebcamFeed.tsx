import { useEffect, useRef, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff, Eye, EyeOff, Loader2 } from "lucide-react";
import { loadFaceDetectionModel, detectEyes, isModelReady } from "@/lib/eyeDetection";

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
  const [faceDetected, setFaceDetected] = useState(false);
  const [leftEye, setLeftEye] = useState(0);
  const [rightEye, setRightEye] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      setModelLoading(true);
      const loaded = await loadFaceDetectionModel();
      setModelReady(loaded);
      setModelLoading(false);
    } catch (err: any) {
      setError("Camera access denied. Using simulation mode.");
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
  }, []);

  useEffect(() => {
    if (!cameraActive || !isMonitoring || !modelReady) return;

    let lastDetection = 0;
    const detectionInterval = 150;

    const detect = async (timestamp: number) => {
      if (timestamp - lastDetection > detectionInterval && videoRef.current) {
        lastDetection = timestamp;
        const result = await detectEyes(videoRef.current);
        setFaceDetected(result.faceDetected);
        setLeftEye(result.leftEyeOpen);
        setRightEye(result.rightEyeOpen);
        if (result.faceDetected) {
          onEyeOpenness(result.eyeOpenness);
        }
      }
      animFrameRef.current = requestAnimationFrame(detect);
    };

    animFrameRef.current = requestAnimationFrame(detect);
    return () => cancelAnimationFrame(animFrameRef.current);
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
          {modelReady && (
            <Badge variant="default" className="text-xs bg-emerald-600 dark:bg-emerald-500">
              AI Ready
            </Badge>
          )}
          {cameraActive && faceDetected && (
            <Badge variant="default" className="text-xs bg-blue-600 dark:bg-blue-500">
              <Eye className="w-3 h-3 mr-1" />
              Face Detected
            </Badge>
          )}
          {cameraActive && !faceDetected && modelReady && (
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

        {cameraActive && faceDetected && (
          <div className="absolute bottom-3 left-3 right-3 flex gap-2">
            <div className="flex-1 bg-black/60 backdrop-blur-sm rounded-md px-3 py-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-white/70 uppercase tracking-wider">Left Eye</span>
                <span className="text-xs text-white font-mono">{(leftEye * 100).toFixed(0)}%</span>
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
                <span className="text-xs text-white font-mono">{(rightEye * 100).toFixed(0)}%</span>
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
        <div className="p-2 flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={stopCamera}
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
