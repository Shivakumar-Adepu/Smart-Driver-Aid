let audioContext: AudioContext | null = null;
let isPlaying = false;
let audioInitialized = false;

function getAudioContext(): AudioContext {
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContext();
  }
  return audioContext;
}

export function initAudio() {
  if (audioInitialized) return;
  try {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    audioInitialized = true;
    console.log("[Audio] AudioContext initialized on user interaction");
  } catch (e) {
    console.error("[Audio] Failed to init audio:", e);
  }
}

function speakAlert(message: string) {
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 1.2;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  } catch (e) {
    console.error("[Audio] Speech synthesis failed:", e);
  }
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
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "square";
        osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 660, now + i * 0.2);
        gain.gain.setValueAtTime(0.4, now + i * 0.2);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.2 + 0.18);

        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.2);
      }

      speakAlert("Wake up! Open your eyes! Pull over now!");

      setTimeout(() => { isPlaying = false; }, 1500);
    } else if (severity === "warning") {
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "triangle";
        osc.frequency.setValueAtTime(660, now + i * 0.3);
        gain.gain.setValueAtTime(0.3, now + i * 0.3);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.3 + 0.25);

        osc.start(now + i * 0.3);
        osc.stop(now + i * 0.3 + 0.3);
      }

      speakAlert("Stay alert! You are getting drowsy.");

      setTimeout(() => { isPlaying = false; }, 1100);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

      osc.start(now);
      osc.stop(now + 0.5);
      setTimeout(() => { isPlaying = false; }, 600);
    }
  } catch (e) {
    console.error("[Audio] Play alert failed:", e);
    isPlaying = false;
  }
}

let eyeClosedStartTime: number | null = null;
let alarmRepeating = false;
let alarmInterval: ReturnType<typeof setInterval> | null = null;

const EYE_CLOSED_THRESHOLD = 0.3;
const EYE_CLOSED_DURATION_MS = 1500;

export function checkEyeClosedAlert(eyeOpenness: number): boolean {
  if (eyeOpenness < EYE_CLOSED_THRESHOLD) {
    if (eyeClosedStartTime === null) {
      eyeClosedStartTime = Date.now();
    }

    const closedDuration = Date.now() - eyeClosedStartTime;

    if (closedDuration >= EYE_CLOSED_DURATION_MS) {
      if (!alarmRepeating) {
        alarmRepeating = true;
        playAlertSound("critical");

        alarmInterval = setInterval(() => {
          isPlaying = false;
          playAlertSound("critical");
        }, 3000);
      }
      return true;
    }
  } else {
    eyeClosedStartTime = null;
    if (alarmRepeating) {
      alarmRepeating = false;
      if (alarmInterval) {
        clearInterval(alarmInterval);
        alarmInterval = null;
      }
    }
  }
  return false;
}

export function resetEyeClosedTracker() {
  eyeClosedStartTime = null;
  alarmRepeating = false;
  if (alarmInterval) {
    clearInterval(alarmInterval);
    alarmInterval = null;
  }
}
