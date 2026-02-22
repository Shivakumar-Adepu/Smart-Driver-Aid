let audioContext: AudioContext | null = null;
let isPlaying = false;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

export function playAlertSound(severity: "info" | "warning" | "critical") {
  if (isPlaying) return;
  isPlaying = true;

  try {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;

    if (severity === "critical") {
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "square";
        osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 660, now + i * 0.25);
        gain.gain.setValueAtTime(0.25, now + i * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.25 + 0.22);

        osc.start(now + i * 0.25);
        osc.stop(now + i * 0.25 + 0.25);
      }
      setTimeout(() => { isPlaying = false; }, 1200);
    } else if (severity === "warning") {
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "triangle";
        osc.frequency.setValueAtTime(660, now + i * 0.3);
        gain.gain.setValueAtTime(0.2, now + i * 0.3);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.3 + 0.25);

        osc.start(now + i * 0.3);
        osc.stop(now + i * 0.3 + 0.3);
      }
      setTimeout(() => { isPlaying = false; }, 1100);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

      osc.start(now);
      osc.stop(now + 0.5);
      setTimeout(() => { isPlaying = false; }, 600);
    }
  } catch {
    isPlaying = false;
  }
}

let eyeClosedStartTime: number | null = null;
const EYE_CLOSED_THRESHOLD = 0.3;
const EYE_CLOSED_DURATION_MS = 2000;

export function checkEyeClosedAlert(eyeOpenness: number): boolean {
  if (eyeOpenness < EYE_CLOSED_THRESHOLD) {
    if (eyeClosedStartTime === null) {
      eyeClosedStartTime = Date.now();
    } else if (Date.now() - eyeClosedStartTime >= EYE_CLOSED_DURATION_MS) {
      return true;
    }
  } else {
    eyeClosedStartTime = null;
  }
  return false;
}

export function resetEyeClosedTracker() {
  eyeClosedStartTime = null;
}
