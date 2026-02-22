let audioContext: AudioContext | null = null;

function ensureAudioContext(): AudioContext {
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

export function initAudio() {
  const ctx = ensureAudioContext();
  ctx.resume().then(() => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.01);
    console.log("[Audio] Initialized, state:", ctx.state);
  }).catch(e => console.error("[Audio] Init failed:", e));
}

function speakAlert(message: string) {
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 1.1;
      utterance.pitch = 1.2;
      utterance.volume = 1.0;
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  } catch {}
}

function playBeeps(frequency: number, count: number, interval: number, volume: number, type: OscillatorType = "square") {
  const ctx = ensureAudioContext();
  const now = ctx.currentTime;

  for (let i = 0; i < count; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now + i * interval);
    gain.gain.setValueAtTime(volume, now + i * interval);
    gain.gain.linearRampToValueAtTime(0, now + i * interval + interval * 0.9);
    osc.start(now + i * interval);
    osc.stop(now + i * interval + interval);
  }
}

export function playAlertSound(severity: "info" | "warning" | "critical") {
  try {
    if (severity === "critical") {
      playBeeps(880, 3, 0.2, 0.5, "square");
      playBeeps(660, 3, 0.2, 0.5, "square");
      setTimeout(() => speakAlert("Wake up! Open your eyes!"), 600);
    } else if (severity === "warning") {
      playBeeps(660, 3, 0.3, 0.35, "triangle");
      setTimeout(() => speakAlert("Stay alert. You look drowsy."), 500);
    } else {
      playBeeps(520, 1, 0.4, 0.25, "sine");
    }
  } catch (e) {
    console.error("[Audio] Play failed:", e);
  }
}

export function testSound() {
  initAudio();
  setTimeout(() => {
    playBeeps(700, 2, 0.3, 0.4, "square");
    setTimeout(() => speakAlert("Alert sound is working."), 400);
  }, 100);
}

let eyeClosedStartTime: number | null = null;
let alarmRepeating = false;
let alarmInterval: ReturnType<typeof setInterval> | null = null;

const EYE_CLOSED_THRESHOLD = 0.35;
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
          playAlertSound("critical");
        }, 4000);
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
