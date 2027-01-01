// Based on HSK Journey's single-channel player. No synthesized fallback.
const player = typeof Audio === "undefined" ? null : new Audio();
let serial = 0;
let cancel: (() => void) | undefined;
export function stopAudio() {
  serial++;
  cancel?.();
  cancel = undefined;
  player?.pause();
}
export function speak(
  sound: string,
  slow = false,
  voice = Math.random() < 0.5 ? 1 : 2,
): Promise<"heard" | "failed" | "cancelled"> {
  stopAudio();
  const id = serial;
  if (!player || !sound.match(/^[a-z]+[1-5]$/))
    return Promise.resolve("failed");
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
    audio.src = `/audio/${voice}/${sound}.opus`;
    audio.volume = 0.36;
    audio.playbackRate = slow ? 0.78 : 1;
    audio.preservesPitch = true;
    audio.onended = () => done(audio.currentTime > 0 ? "heard" : "failed");
    audio.onerror = () => done("failed");
    void audio.play().catch(() => done("failed"));
  });
}
