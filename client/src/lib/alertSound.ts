function generateAlarmWav(): string {
  const sampleRate = 44100;
  const duration = 3;
  const numSamples = sampleRate * duration;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  function writeString(offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const beepCycle = t % 0.6;
    const isOn = beepCycle < 0.3;

    let sample = 0;
    if (isOn) {
      const freq = (Math.floor(t / 0.3) % 2 === 0) ? 880 : 700;
      const envelope = Math.min(1, beepCycle * 20) * Math.min(1, (0.3 - beepCycle) * 20);
      sample = Math.sin(2 * Math.PI * freq * t) * 0.9 * envelope;
      sample += Math.sin(2 * Math.PI * freq * 2 * t) * 0.3 * envelope;
    }

    const intSample = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    view.setInt16(44 + i * 2, intSample, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "data:audio/wav;base64," + btoa(binary);
}

let alarmAudio: HTMLAudioElement | null = null;
let alarmDataUrl: string | null = null;

function getAlarmAudio(): HTMLAudioElement {
  if (!alarmDataUrl) {
    alarmDataUrl = generateAlarmWav();
  }
  if (!alarmAudio) {
    alarmAudio = new Audio(alarmDataUrl);
    alarmAudio.loop = true;
    alarmAudio.volume = 1.0;
  }
  return alarmAudio;
}

export function initAudio() {
  const audio = getAlarmAudio();
  audio.volume = 1.0;
  audio.play().then(() => {
    audio.pause();
    audio.currentTime = 0;
    console.log("[Audio] Alarm audio unlocked");
  }).catch(() => {
    console.log("[Audio] Will unlock on next user gesture");
  });
}

export function testSound() {
  const audio = getAlarmAudio();
  audio.volume = 1.0;
  audio.currentTime = 0;
  audio.play().then(() => {
    setTimeout(() => {
      audio.pause();
      audio.currentTime = 0;
    }, 2000);
  }).catch(e => console.error("[Audio] Test play failed:", e));

  setTimeout(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance("Alert sound is working.");
      u.volume = 1.0;
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    }
  }, 500);
}

let isAlarmPlaying = false;

function startAlarm() {
  if (isAlarmPlaying) return;
  isAlarmPlaying = true;

  const audio = getAlarmAudio();
  audio.volume = 1.0;
  audio.currentTime = 0;
  audio.loop = true;
  audio.play().catch(e => {
    console.error("[Audio] Alarm play failed:", e);
    isAlarmPlaying = false;
  });

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance("Wake up! Open your eyes now!");
    u.volume = 1.0;
    u.rate = 1.2;
    u.pitch = 1.3;
    window.speechSynthesis.speak(u);
  }

  console.log("[Audio] ALARM STARTED - eyes closed");
}

function stopAlarm() {
  if (!isAlarmPlaying) return;
  isAlarmPlaying = false;

  if (alarmAudio) {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  console.log("[Audio] Alarm stopped - eyes open");
}

export function playAlertSound(severity: "info" | "warning" | "critical") {
  if (severity === "critical") {
    startAlarm();
    return;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const msg = severity === "warning"
      ? "Caution. You appear drowsy."
      : "Stay alert.";
    const u = new SpeechSynthesisUtterance(msg);
    u.volume = 1.0;
    u.rate = 1.0;
    window.speechSynthesis.speak(u);
  }
}

let eyeClosedStartTime: number | null = null;

const EYE_CLOSED_THRESHOLD = 0.35;
const EYE_CLOSED_DURATION_MS = 1500;

export function checkEyeClosedAlert(eyeOpenness: number): boolean {
  if (eyeOpenness < EYE_CLOSED_THRESHOLD) {
    if (eyeClosedStartTime === null) {
      eyeClosedStartTime = Date.now();
    }

    if (Date.now() - eyeClosedStartTime >= EYE_CLOSED_DURATION_MS) {
      startAlarm();
      return true;
    }
  } else {
    eyeClosedStartTime = null;
    stopAlarm();
  }
  return false;
}

export function resetEyeClosedTracker() {
  eyeClosedStartTime = null;
  stopAlarm();
}
