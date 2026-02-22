let isModelLoaded = false;
let isLoading = false;

interface EyeDetectionResult {
  eyeOpenness: number;
  faceDetected: boolean;
  leftEyeOpen: number;
  rightEyeOpen: number;
}

let detector: any = null;

export async function loadFaceDetectionModel(): Promise<boolean> {
  if (isModelLoaded) return true;
  if (isLoading) return false;

  isLoading = true;
  try {
    const tf = await import("@tensorflow/tfjs");
    await tf.ready();

    const faceLandmarksDetection = await import("@tensorflow-models/face-landmarks-detection");

    detector = await faceLandmarksDetection.createDetector(
      faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
      {
        runtime: "tfjs",
        refineLandmarks: true,
        maxFaces: 1,
      }
    );

    isModelLoaded = true;
    isLoading = false;
    return true;
  } catch (error) {
    console.warn("Face detection model failed to load, using simulation mode:", error);
    isLoading = false;
    return false;
  }
}

function calculateEyeAspectRatio(
  topPoints: number[][],
  bottomPoints: number[][],
  leftPoint: number[],
  rightPoint: number[]
): number {
  const verticalDist1 = Math.sqrt(
    Math.pow(topPoints[0][0] - bottomPoints[0][0], 2) +
    Math.pow(topPoints[0][1] - bottomPoints[0][1], 2)
  );
  const verticalDist2 = Math.sqrt(
    Math.pow(topPoints[1][0] - bottomPoints[1][0], 2) +
    Math.pow(topPoints[1][1] - bottomPoints[1][1], 2)
  );
  const horizontalDist = Math.sqrt(
    Math.pow(leftPoint[0] - rightPoint[0], 2) +
    Math.pow(leftPoint[1] - rightPoint[1], 2)
  );

  if (horizontalDist === 0) return 0;
  return (verticalDist1 + verticalDist2) / (2 * horizontalDist);
}

export async function detectEyes(video: HTMLVideoElement): Promise<EyeDetectionResult> {
  if (!detector || !isModelLoaded) {
    return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0 };
  }

  try {
    const faces = await detector.estimateFaces(video);

    if (!faces || faces.length === 0) {
      return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0 };
    }

    const face = faces[0];
    const keypoints = face.keypoints;

    if (!keypoints || keypoints.length < 468) {
      return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0 };
    }

    const leftEyeTop = [[keypoints[159].x, keypoints[159].y], [keypoints[160].x, keypoints[160].y]];
    const leftEyeBottom = [[keypoints[145].x, keypoints[145].y], [keypoints[144].x, keypoints[144].y]];
    const leftEyeLeft = [keypoints[33].x, keypoints[33].y];
    const leftEyeRight = [keypoints[133].x, keypoints[133].y];

    const rightEyeTop = [[keypoints[386].x, keypoints[386].y], [keypoints[387].x, keypoints[387].y]];
    const rightEyeBottom = [[keypoints[374].x, keypoints[374].y], [keypoints[373].x, keypoints[373].y]];
    const rightEyeLeft = [keypoints[362].x, keypoints[362].y];
    const rightEyeRight = [keypoints[263].x, keypoints[263].y];

    const leftEAR = calculateEyeAspectRatio(leftEyeTop, leftEyeBottom, leftEyeLeft, leftEyeRight);
    const rightEAR = calculateEyeAspectRatio(rightEyeTop, rightEyeBottom, rightEyeLeft, rightEyeRight);

    const leftEyeOpen = Math.min(1, Math.max(0, (leftEAR - 0.1) / 0.2));
    const rightEyeOpen = Math.min(1, Math.max(0, (rightEAR - 0.1) / 0.2));
    const avgOpenness = (leftEyeOpen + rightEyeOpen) / 2;

    return {
      eyeOpenness: avgOpenness,
      faceDetected: true,
      leftEyeOpen,
      rightEyeOpen,
    };
  } catch {
    return { eyeOpenness: -1, faceDetected: false, leftEyeOpen: 0, rightEyeOpen: 0 };
  }
}

export function isModelReady(): boolean {
  return isModelLoaded;
}
