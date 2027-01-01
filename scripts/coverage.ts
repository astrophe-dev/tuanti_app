import { catalogue } from "./content.ts";
const { deck, clips, sounds } = catalogue();
const missing = deck.filter((w) => !w.sound);
console.log(
  `Game: ${sounds.size} distinct two-voice sounds. Review: ${300 - missing.length} with two voices; 0 with one; ${missing.length} without audio. ${clips.size * 2} selected clips.`,
);
console.log(
  "No audio: " + missing.map((w) => `${w.id} ${w.simplified}`).join(" · "),
);
console.log("Game clips: " + [...sounds].join(" "));
