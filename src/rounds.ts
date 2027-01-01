import type { Entry } from "./events.ts";
export const waveSize = 12;
export const goal = 5 * waveSize;
export const stages = [
  {
    name: "The tones",
    tips: [
      "Follow the pitch: level, rise, dip, fall.",
      "Now trust your ears. A rise ends higher than it starts.",
      "New voice, new syllable. Listen for the same shapes.",
      "A light dot marks the short, neutral tone.",
      "Mix them up. Catch the contour, not the speaker.",
    ],
    groups: [
      "ma1 ma2 ma3 ma4",
      "ba1 ba2 ba3 ba4",
      "shi1 shi2 shi3 shi4",
      "ma1 ma2 ma3 ma4 ma5",
      "ba1 ba2 ba3 ba4 ba5",
      "shi1 shi2 shi3 shi4 shi5",
    ],
  },
  {
    name: "Vowels & finals",
    tips: [
      "Follow the glide: ai ends near i, ao near u.",
      "Listen to the last part: an stops in front, ang farther back.",
      "Same tone, new ending. Hear the space in ang.",
      "Listen for the nasal tail: in or ing?",
      "Watch for the final g. It changes the sound, not the pitch.",
    ],
    groups: [
      "mai3 mao3 mei3 mi3",
      "an1 ang1 en1 eng1",
      "ban1 bang1 pan1 pang1",
      "yin1 ying1",
      "jian1 jiang1 xian1 xiang1",
    ],
  },
  {
    name: "Consonants",
    tips: [
      "Listen at the start. P has more air than b.",
      "T has a stronger puff than d.",
      "K releases more air than g. H has a breathy scrape.",
      "Q has a puff of air. X is a continuous hiss.",
      "Zh, ch and sh start with the tongue farther back.",
    ],
    groups: [
      "ba1 pa1 ma1 fa1",
      "da1 ta1 na1 la1",
      "ge1 ke1 he1",
      "ji1 qi1 xi1",
      "zhi1 chi1 shi1",
    ],
  },
  {
    name: "Sound-alikes",
    tips: [
      "J starts near the front; zh farther back.",
      "Q and ch both release air. Hear where the hiss starts.",
      "X sounds lighter than sh.",
      "Wǔ has u. Yǔ, lǚ and nǚ have the front, rounded ü sound. After j, q, x or y, omit the dots.",
      "Z, c and s start farther forward than zh, ch and sh.",
    ],
    groups: [
      "jia1 zha1",
      "qia1 cha1",
      "xia1 sha1",
      // Dataset 5961 duplicates lv3 as lu3 and nv3 as nu3 for both speakers.
      // Keep the actual ü recordings. Contrast with genuine u and dotted/undotted ü.
      "wu3 yu3 lv3 nv3",
      "zi1 zhi1 ci1 chi1",
      "si1 shi1",
    ],
  },
];
export const tips = [
  "Stay high and level.",
  "Slide upward.",
  "Dip low, then turn up in isolation.",
  "Drop quickly from high to low.",
  "Short and light. Its pitch depends on context.",
];
export function marked(id: string) {
  const text = id
    .slice(0, -1)
    .replace(/^([jqxy])v/, "$1u")
    .replace(/^([ln])v/, "$1ü");
  const vowel = text.includes("a")
    ? "a"
    : text.includes("e")
      ? "e"
      : text.includes("ou")
        ? "o"
        : [...text].reverse().find((c) => "iouü".includes(c))!;
  const mark = ["", "\u0304", "\u0301", "\u030c", "\u0300", ""][
    Number(id.at(-1))
  ];
  return text.replace(vowel, (vowel + mark).normalize("NFC"));
}
export function history(events: Entry[], stage: number) {
  const log = events.filter(
    (e): e is Extract<Entry, { kind: "catch" }> =>
      e.kind === "catch" && e.stage === stage,
  );
  const hits = log.filter((e) => e.result !== "miss");
  const solved = hits.length % goal;
  const trouble = new Map<string, number>();
  let streak = 0;
  for (const e of log) {
    trouble.set(
      e.sound,
      Math.max(0, (trouble.get(e.sound) ?? 0) + (e.result === "miss" ? 3 : -1)),
    );
    streak = e.result === "miss" ? 0 : streak + 1;
  }
  return {
    log,
    hits,
    solved,
    streak,
    trouble,
    wave: Math.floor(solved / waveSize),
    clears: Math.floor(hits.length / goal),
    sparks: hits.filter((e) => e.result === "spark").length,
  };
}
export function round(
  stage: number,
  state: ReturnType<typeof history>,
  random = Math.random,
) {
  const { solved, wave, trouble, log } = state;
  const groups = stages[stage].groups.map((s) => s.split(" "));
  const pool =
    stage === 0
      ? wave < 3
        ? groups.slice(0, wave + 1)
        : groups.slice(3)
      : groups.slice(0, wave === 4 ? groups.length : wave + 1);
  const last = log.at(-1);
  const retry =
    last?.result === "miss" && groups.some((g) => g.includes(last.sound));
  const weak = [...trouble]
    .filter(
      ([s, n]) =>
        n > 0 && groups.some((g) => g.includes(s)) && s !== last?.sound,
    )
    .sort((a, b) => b[1] - a[1]);
  const focus = retry
    ? last!.sound
    : solved % 4 === 3
      ? weak[0]?.[0]
      : undefined;
  const current =
    stage === 0
      ? pool[wave < 3 ? pool.length - 1 : solved % pool.length]
      : pool[wave === 4 && pool.length > 5 ? 4 + (solved % 2) : wave];
  const group =
    groups.find((g) => focus && g.includes(focus)) ??
    (solved % waveSize < (stage === 3 && wave === 4 ? 8 : 6)
      ? current
      : pool[Math.floor(random() * pool.length)]);
  const fresh = group.filter(
    (s) => !log.some((e) => e.sound === s && e.result !== "miss"),
  );
  const options = fresh.length ? fresh : group.filter((s) => s !== last?.sound);
  const answer = focus ?? options[Math.floor(random() * options.length)];
  return {
    answer,
    group,
    hint: fresh.includes(answer) || retry,
    wave,
    voice: random() < 0.5 ? 1 : 2,
  };
}
