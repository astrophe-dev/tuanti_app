import { useState, useEffect } from "react";
import { mandarin, pronounce, stopAudio, playClip } from "../packages/voice";
import { Icon } from "./Art";
export function useDeviceVoice() {
  const [ready, set] = useState(() => !!mandarin());
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const load = () => set(!!mandarin());
    speechSynthesis.addEventListener("voiceschanged", load);
    load();
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return ready;
}
export function Listen({
  text,
  sound = null,
  clip = null,
}: {
  text: string;
  sound?: string | null;
  clip?: string | null;
}) {
  const available = useDeviceVoice();
  const [state, set] = useState("");
  useEffect(() => {
    set("");
    return stopAudio;
  }, [text, clip]);
  if (!sound && !clip && !available)
    return (
      <span className="voiceNote">
        Reading only · install a local Mandarin voice for synthetic speech
      </span>
    );
  return (
    <button
      className="small voiceLink"
      disabled={state === "Playing…"}
      onClick={async () => {
        set("Playing…");
        const r = clip
          ? await playClip(clip)
          : await pronounce({ sound, simplified: text });
        set(r === "failed" ? "Retry audio" : "");
      }}
    >
      <Icon name="sound" />
      {state ||
        (sound
          ? "Listen"
          : clip
            ? "Listen · synthetic"
            : "Synthetic voice · device")}
    </button>
  );
}
