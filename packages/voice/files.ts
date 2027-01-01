// The approved CNS11643 pack uses WAV for these neutral syllables, MP3 otherwise.
const wav = new Set(["ma5", "ba5", "shi5", "de5", "le5", "men5", "ne5"]);
export const filename = (id: string) => id + (wav.has(id) ? ".wav" : ".mp3");
// Every deck word carries either a recorded syllable (sound) or a bundled
// synthetic clip (clip), never both and never neither. Tone training and the
// practice exam still accept recorded syllables only.
export function validateAudio(
  words: { id: number; sound: string | null; clip: string | null }[],
) {
  for (const w of words)
    if (Boolean(w.sound) === Boolean(w.clip))
      throw Error(`Undeclared audio gap or duplicate clip: ${w.id}`);
}
