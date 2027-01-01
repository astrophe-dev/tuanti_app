import { filename } from "./files.ts";
// Only speak() is available to the tone arena. Bundled clips are synthetic and
// labelled as such; device synthesis is explicit and local-only.
const player = typeof Audio === "undefined" ? null : new Audio();
let serial = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
export function mandarin() {
  if (typeof speechSynthesis === "undefined") return;
  return speechSynthesis
    .getVoices()
    .find(
      (v) => v.localService && /^(zh[-_](CN|Hans|TW)|cmn)(-|_|$)/i.test(v.lang),
    );
}
export function synthetic(
  text: string,
): Promise<"heard" | "failed" | "cancelled"> {
  stopAudio();
  const voice = mandarin();
  if (!voice || !text.trim()) return Promise.resolve("failed");
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice.lang;
    u.voice = voice;
    u.volume = 0.48;
    u.rate = 0.86;
    activeUtterance = u;
    const finish = (r: "heard" | "failed" | "cancelled") => {
      clearTimeout(timer);
      if (activeUtterance === u) {
        activeUtterance = null;
        cancel = undefined;
      }
      resolve(r);
    };
    const timer = setTimeout(() => {
      if (activeUtterance === u) {
        finish("failed");
        speechSynthesis.cancel();
      }
    }, 16000);
    cancel = () => {
      clearTimeout(timer);
      resolve("cancelled");
    };
    u.onend = () => finish("heard");
    u.onerror = () => finish("failed");
    speechSynthesis.speak(u);
  });
}
export function pronounce(w: {
  sound: string | null;
  clip?: string | null;
  simplified: string;
}) {
  return w.clip
    ? playClip(w.clip)
    : w.sound
      ? speak(w.sound)
      : synthetic(w.simplified);
}
let cancel: (() => void) | undefined;
export function stopAudio() {
  serial++;
  cancel?.();
  cancel = undefined;
  player?.pause();
  if (typeof speechSynthesis !== "undefined" && activeUtterance) {
    speechSynthesis.cancel();
    activeUtterance = null;
  }
}
function playUrl(
  path: string,
  slow = false,
  volume = 0.36,
): Promise<"heard" | "failed" | "cancelled"> {
  stopAudio();
  const id = serial;
  if (!player) return Promise.resolve("failed");
  const audio = player;
  return new Promise((resolve) => {
    let active = true;
    function done(result: "heard" | "failed" | "cancelled") {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      audio.onended = audio.onerror = null;
      if (id === serial) cancel = undefined;
      if (result === "failed") audio.pause();
      resolve(result);
    }
    const timer = setTimeout(() => done("failed"), 9000);
    cancel = () => done("cancelled");
    audio.src = path;
    audio.volume = volume;
    audio.playbackRate = slow ? 0.78 : 1;
    audio.preservesPitch = true;
    audio.onended = () => done(audio.currentTime > 0 ? "heard" : "failed");
    audio.onerror = () => done("failed");
    void audio.play().catch(() => done("failed"));
  });
}
export function speak(
  sound: string,
  slow = false,
  voice = Math.random() < 0.5 ? 1 : 2,
) {
  if (!sound.match(/^[a-z]+[1-5]$/)) {
    stopAudio();
    return Promise.resolve("failed" as const);
  }
  return playUrl(`/audio/${voice}/${filename(sound)}`, slow);
}
export function playClip(clip: string) {
  if (!/^(words|lines)\/[a-z0-9-]+\.mp3$/.test(clip)) {
    stopAudio();
    return Promise.resolve("failed" as const);
  }
  return playUrl(`/audio/${clip}`);
}
