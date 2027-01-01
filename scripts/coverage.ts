import { catalogue } from "./content.ts";
const { deck, clips, sounds, wordClips, lineClips } = catalogue();
const recorded = deck.filter((w) => w.sound).length;
const synthetic = deck.filter((w) => w.clip).length;
console.log(
  `Game: ${sounds.size} distinct two-voice sounds. Review: ${recorded} with two voices; 0 with one; ${synthetic} with bundled synthetic clips; ${deck.length - recorded - synthetic} without audio. ${clips.size * 2} selected syllable clips, ${wordClips.length} word clips, ${lineClips.length} sentence clips.`,
);
console.log(
  "Synthetic word clips: " +
    deck
      .filter((w) => w.clip)
      .map((w) => `${w.id} ${w.simplified}`)
      .join(" · "),
);
console.log("Game clips: " + [...sounds].join(" "));
