// Prints the manifest of synthetic word and sentence clips stored under
// content/voice/words and content/voice/lines. Regenerate the audio with:
//   node scripts/voice-clips.ts > .qa/clips.json
//   python scripts/generate-clips.py .qa/clips.json
// Clips are generated with edge-tts (zh-CN-XiaoxiaoNeural), labelled
// "synthetic" in the interface and never used in Rain of Sounds or the exam.
import { catalogue } from "./content.ts";
import { intro, guideIds } from "../src/night/cues.ts";
import { countries, years } from "../src/profile.ts";
const { deck } = catalogue();
const text = (ids: number[]) =>
  ids.map((id) => deck[id - 1].simplified).join("");
const items: { file: string; text: string }[] = [];
for (const w of deck)
  if (w.clip) items.push({ file: w.clip, text: w.simplified });
for (const id of guideIds)
  items.push({
    file: `lines/guide-${id}.mp3`,
    text: text([146, 88, 29, 221, 30, id, 108, 115]) + "？",
  });
for (const { id, before = [], after = [] } of intro)
  if (id !== 91 && (before.length || after.length))
    items.push({
      file: `lines/intro-${id}.mp3`,
      text:
        text([...before, id, ...after]) +
        ([128, 66].includes(id) ? "？" : ""),
    });
for (let n = 10; n <= 99; n++)
  items.push({ file: `lines/age-${n}.mp3`, text: text([221, ...years(n), 199]) });
for (let i = 0; i < countries.length; i++)
  items.push({
    file: `lines/nat-${i}.mp3`,
    text: text([221, 188]) + countries[i][1] + text([170]),
  });
console.log(JSON.stringify(items, null, 1));
