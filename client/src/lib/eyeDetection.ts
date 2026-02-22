let isModelLoaded = false;
let isLoading = false;
let loadError: string | null = null;

interface EyeDetectionResult {
  eyeOpenness: number;
  faceDetected: boolean;
  leftEyeOpen: number;
  rightEyeOpen: number;
  debug?: string;
}

let detector: any = null;

export function getLoadError(): string | null {
  return loadError;
}

export async function loadFaceDetectionModel(): Promise<boolean> {
  if (isModelLoaded) return true;
  if (isLoading) return false;

  isLoading = true;
  loadError = null;

  try {
    console.log("[EyeDetection] Loading TensorFlow.js...");
    const tf = await import("@tensorflow/tfjs");

    const backends = ["webgl", "cpu"];
    let backendReady = false;
    for (const backend of backends) {
      try {
        await tf.setBackend(backend);
        await tf.ready();
        console.log("[EyeDetection] TF.js backend ready:", tf.getBackend());
        backendReady = true;
        break;
      } catch (e) {
        console.warn(`[EyeDetection] Backend ${backend} failed, trying next...`);
      }
    }

    if (!backendReady) {
      throw new Error("No TF.js backend available");
    }

    console.log("[EyeDetection] Loading MediaPipe FaceMesh model...");
    const faceLandmarksDetection = await import("@tensorflow-models/face-landmarks-detection");

    try {
      detector = await faceLandmarksDetection.createDetector(
        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
        {
          runtime: "mediapipe" as any,
          solutionPath: "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh",
          refineLandmarks: true,
          maxFaces: 1,
        } as any
      );
      console.log("[EyeDetection] MediaPipe runtime loaded!");
    } catch (mpError) {
      console.warn("[EyeDetection] MediaPipe runtime failed, trying TFJS runtime:", mpError);
      detector = await faceLandmarksDetection.createDetector(
        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
        {
          runtime: "tfjs",
          refineLandmarks: true,
          maxFaces: 1,
        }
      );
      console.log("[EyeDetection] TFJS runtime loaded as fallback!");
    }

    isModelLoaded = true;
    isLoading = false;
    return true;
  } catch (error: any) {
    const msg = error?.message || String(error);
    console.error("[EyeDetection] Model load FAILED:", msg);
    loadError = msg;
    isLoading = false;
    return false;
  }
}

function distance(p1: number[], p2: number[]): number {
  return Math.sqrt(Math.pow(p1[0] - p2[0], 2) + Math.pow(p1[1] - p2[1], 2));
}

function calculateEAR(keypoints: any[], indices: { top: number[]; bottom: number[]; left: number; right: number }): number {
  const top1 = [keypoints[indices.top[0]].x, keypoints[indices.top[0]].y];
  const top2 = [keypoints[indices.top[1]].x, keypoints[indices.top[1]].y];
  const bottom1 = [keypoints[indices.bottom[0]].x, keypoints[indices.bottom[0]].y];
  const bottom2 = [keypoints[indices.bottom[1]].x, keypoints[indices.bottom[1]].y];
  const leftCorner = [keypoints[indices.left].x, keypoints[indices.left].y];
  const rightCorner = [keypoints[indices.right].x, keypoints[indices.right].y];

  const v1 = distance(top1, bottom1);
  const v2 = distance(top2, bottom2);
  const h = distance(leftCorner, rightCorner);

  if (h === 0) return 0;
  return (v1 + v2) / (2 * h);
}

const LEFT_EYE = { top: [159, 160], bottom: [145, 144], left: 33, right: 133 };
const RIGHT_EYE = { top: [386, 387], bottom: [374, 373], left: 362, right: 263 };

let earHistory: number[] = [];
let calibratedOpenEAR = 0.28;
let calibrationDone = false;
let calibrationFrames = 0;
const CALIBRATION_COUNT = 15;

export async function detectEyes(video: HTMLVideoElement): Promise<EyeDetectionResult> {
  if (!detector || !isModelLoaded) {
    return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0, debug: "model not loaded" };
  }

  try {
    if (video.readyState < 2 || video.videoWidth === 0) {
      return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0, debug: "video not ready" };
    }

    const faces = await detector.estimateFaces(video, { flipHorizontal: false });

    if (!faces || faces.length === 0) {
      return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0, debug: "no face" };
    }

    const face = faces[0];
    const keypoints = face.keypoints;

    if (!keypoints || keypoints.length < 468) {
      return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0, debug: `${keypoints?.length || 0} pts` };
    }

    const leftEAR = calculateEAR(keypoints, LEFT_EYE);
    const rightEAR = calculateEAR(keypoints, RIGHT_EYE);
    const avgEAR = (leftEAR + rightEAR) / 2;

    if (!calibrationDone) {
      earHistory.push(avgEAR);
      calibrationFrames++;
      if (calibrationFrames >= CALIBRATION_COUNT) {
        earHistory.sort((a, b) => a - b);
        const top = earHistory.slice(Math.floor(earHistory.length * 0.5));
        calibratedOpenEAR = top.reduce((a, b) => a + b, 0) / top.length;
        calibrationDone = true;
        console.log("[EyeDetection] Calibrated open EAR:", calibratedOpenEAR.toFixed(4));
      }
      const openness = Math.min(1, Math.max(0, avgEAR / 0.28));
      return {
        eyeOpenness: openness,
        faceDetected: true,
        leftEyeOpen: openness,
        rightEyeOpen: openness,
        debug: `calibrating ${calibrationFrames}/${CALIBRATION_COUNT}...`,
      };
    }

    const closedEAR = calibratedOpenEAR * 0.55;
    const range = calibratedOpenEAR - closedEAR;

    const leftOpen = Math.min(1, Math.max(0, (leftEAR - closedEAR) / range));
    const rightOpen = Math.min(1, Math.max(0, (rightEAR - closedEAR) / range));
    const avgOpen = (leftOpen + rightOpen) / 2;

    return {
      eyeOpenness: avgOpen,
      faceDetected: true,
      leftEyeOpen: leftOpen,
      rightEyeOpen: rightOpen,
      debug: `EAR:${avgEAR.toFixed(3)} cal:${calibratedOpenEAR.toFixed(3)} → ${(avgOpen * 100).toFixed(0)}%`,
    };
  } catch (err: any) {
    console.error("[EyeDetection] Error:", err?.message);
    return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0, debug: `err: ${err?.message}` };
  }
}

export function resetCalibration() {
  earHistory = [];
  calibrationDone = false;
  calibrationFrames = 0;
  calibratedOpenEAR = 0.28;
}

export function isModelReady(): boolean {
  return isModelLoaded;
}
