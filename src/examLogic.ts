import { shuffled } from "./night/cues.ts";
import type { Word } from "./reviewLogic.ts";
// Explicit recording allowlist: matched against the provider's Bopomofo index and dictionary.
const eligible = [
  1, 2, 6, 13, 17, 21, 25, 42, 46, 50, 64, 71, 77, 79, 95, 99, 104, 106, 109,
  112, 113, 116, 117, 118, 119, 131, 136, 142, 146, 149, 152, 160, 162, 164,
  167, 169, 173, 180, 184, 188, 190, 192, 198, 199, 209, 219, 221, 223, 234,
  240, 242, 251, 253, 254, 267, 269, 279, 299,
];
export const cuts = [720, 900, 2100];
export function phaseAt(seconds: number) {
  return cuts.filter((n) => n <= seconds).length;
}
export function paper(deck: Word[]) {
  const pool = eligible.map((id) => deck[id - 1]);
  if (pool.some((w) => !w?.sound)) throw Error("Unverified recording");
  return shuffled(pool)
    .slice(0, 40)
    .map((word, i) => {
      const alternatives = shuffled(
        pool.filter(
          (w) => w.sound !== word.sound && w.english !== word.english,
        ),
      ).slice(0, 3);
      return {
        word,
        voice: Math.random() < 0.5 ? 1 : 2,
        options: shuffled([word, ...alternatives]),
        part: Math.floor(i / 5),
      };
    });
}
