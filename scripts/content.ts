import { parse } from "csv-parse/sync";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { z } from "zod";
import { stages, marked } from "../src/rounds.ts";
import { intro, guideIds } from "../src/night/cues.ts";
import { countries } from "../src/profile.ts";
import { distinctRecordings } from "./recordings.ts";
import { filename, validateAudio } from "../packages/voice/files.ts";
const pools = {
  introduction: 26,
  guide: 27,
  shop: 44,
  delivery: 39,
  switchboard: 37,
  "busy-day": 43,
  festival: 22,
  "shared-grammar": 62,
};
const row = z.strictObject({
  id: z.coerce.number().int().positive(),
  simplified: z.string().min(1),
  pinyin: z.string().min(1),
  english: z.string().min(1),
  game: z.string(),
});
function pair(id: string) {
  return [1, 2].every((n) => existsSync(`content/voice/${n}/${filename(id)}`));
}
export function catalogue() {
  const words = z
    .array(row)
    .length(300)
    .parse(
      parse(readFileSync("content/hsk1-words.csv"), {
        columns: true,
        bom: true,
        skip_empty_lines: true,
      }),
    );
  if (
    new Set(words.map((w) => w.simplified)).size !== 300 ||
    words.some((w, i) => w.id !== i + 1)
  )
    throw Error("Duplicate or displaced word");
  for (const [name, n] of Object.entries(pools))
    if (words.filter((w) => w.game === name).length !== n)
      throw Error("Unexpected assignment: " + name);
  const sounds = new Set(
    stages.flatMap((stage) => stage.groups.flatMap((g) => g.split(" "))),
  );
  for (const id of sounds)
    if (!pair(id)) throw Error(`Missing game audio: ${id}`);
  const lookup = new Map<string, string>();
  for (const file of readdirSync("content/voice/1")) {
    const id = file.replace(/\.(mp3|wav)$/, "");
    if (!/^[a-z]+[1-5]$/.test(id) || !pair(id)) continue;
    lookup.set(marked(id), id);
  }
  const deck = words.map((w) => {
    const sound =
      w.simplified.length === 1
        ? (lookup.get(w.pinyin.toLowerCase().normalize("NFC").split("/")[0]) ??
          null)
        : null;
    return { ...w, sound, clip: sound ? null : `words/${w.id}.mp3` };
  });
  const wordClips = readdirSync("content/voice/words")
    .filter((f) => /^\d+\.mp3$/.test(f))
    .map((f) => `words/${f}`);
  const lineClips = readdirSync("content/voice/lines")
    .filter((f) => /^[a-z0-9-]+\.mp3$/.test(f))
    .map((f) => `lines/${f}`);
  const expectedWords = new Set(
    deck.flatMap((w) => (w.clip ? [w.clip] : [])),
  );
  if (
    wordClips.length !== expectedWords.size ||
    wordClips.some((c) => !expectedWords.has(c))
  )
    throw Error("Word clip set does not match the words without recordings");
  const expectedLines = new Set([
    ...guideIds.map((id) => `lines/guide-${id}.mp3`),
    ...intro
      .filter(
        ({ id, before = [], after = [] }) =>
          id !== 91 && (before.length || after.length),
      )
      .map(({ id }) => `lines/intro-${id}.mp3`),
    ...Array.from({ length: 90 }, (_, i) => `lines/age-${i + 10}.mp3`),
    ...countries.map((_, i) => `lines/nat-${i}.mp3`),
  ]);
  if (
    lineClips.length !== expectedLines.size ||
    lineClips.some((c) => !expectedLines.has(c))
  )
    throw Error("Sentence clip set does not match the scripts");
  const clips = new Set([
    ...sounds,
    ...deck.flatMap((w) => (w.sound ? [w.sound] : [])),
  ]);
  validateAudio(deck);
  distinctRecordings(clips);
  return { deck, clips, sounds, wordClips, lineClips };
}
