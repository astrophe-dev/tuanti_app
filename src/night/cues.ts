import { digits } from "../profile.ts";
import type { Entry } from "../events.ts";
export type Game = 2 | 3;
export type Cue = {
  id: number;
  line: string;
  options: number[];
  before?: number[];
  after?: number[];
  detail: string;
  code?: number[];
};
function say(
  id: number,
  line: string,
  other: number[],
  detail: string,
  before: number[] = [],
  after: number[] = [],
): Cue {
  return { id, line, options: [id, ...other], detail, before, after };
}
// The soundcheck is a sequence of physical numbered faders. The code never depends on private profile data.
function mix(code: number[]): Cue[] {
  return code.map((n, i) => ({
    id: digits[n - 1],
    line: "The stage lights are out of sync. Cue the channels in order.",
    code,
    options: [
      ...new Set([
        n,
        ...code.filter((x) => x !== n),
        ...Array.from({ length: 4 }, (_, k) => ((n + k) % 10) + 1),
      ]),
    ]
      .slice(0, 4)
      .map((x) => digits[x - 1]),
    detail:
      i === code.length - 1
        ? "Lights up. Try not to look surprised."
        : "Channel live.",
  }));
}
export const intro: Cue[] = [
  say(
    147,
    "The lift opens on a rooftop gig. Say hello before the doors close again.",
    [271, 45],
    "Good start. Nobody had to hold the lift.",
  ),
  say(
    166,
    "You need to ask the host a question. Open politely.",
    [241, 120],
    "Now you have their attention.",
  ),
  say(
    128,
    "Ask the host what their name is. Complete the question.",
    [66, 199],
    "“Lin. I’m running the show. In theory.”",
    [146, 91, 182],
  ),
  say(
    91,
    "Your turn. Tell Lin what you’re called.",
    [57, 241],
    "The marker works. The printer does not.",
    [221],
  ),
  say(
    171,
    "Complete “Nice to meet you.” Choose the verb for meeting someone.",
    [165, 91],
    "Lin hands you a badge.",
    [79, 57],
    [146],
  ),
  say(
    57,
    "Now put the feeling back into “Nice to meet you.”",
    [66, 199],
    "“Welcome to the crew. That was the interview.”",
    [79],
    [171, 146],
  ),
  ...mix([3, 8, 1]),
  say(
    199,
    "They ask your age. Add the unit that makes this an age, not a table number.",
    [66, 128],
    "One less mystery on the guest list.",
  ),
  say(
    66,
    "Ask which country Lin is from. Complete the missing noun.",
    [199, 91],
    "“You’ll find it on my pass.”",
    [146, 188, 131],
    [170],
  ),
  say(
    289,
    "Lin’s pass says China. Complete the nationality on the badge.",
    [128, 57],
    "A country followed by 人 describes nationality.",
    [221, 188],
    [170],
  ),
  ...mix([6, 10, 4]),
  say(
    165,
    "Someone holds out a chair. Invite them to sit. Start with “please”.",
    [271, 241],
    "The spare chair turns out to belong to the drummer.",
    [],
    [298],
  ),
  say(
    45,
    "You just sat on the set list. Apologise.",
    [14, 147],
    "At least it wasn’t the guitar.",
  ),
  say(
    120,
    "Lin apologises for the mix-up. Use the three-character “that’s all right”.",
    [121, 241],
    "Nobody’s keeping score. Except the drummer.",
  ),
  say(
    121,
    "Reassure the drummer too. This time use the shorter “it’s nothing”.",
    [120, 14],
    "The drummer nods. Diplomacy works.",
  ),
  ...mix([9, 2, 7, 5]),
  say(
    241,
    "The crew saved you a place by the stage. Thank them.",
    [147, 14],
    "You can see the entire skyline from here.",
  ),
  say(
    14,
    "Lin thanks you for fixing the lights. Say “you’re welcome”.",
    [45, 241],
    "“Same time next week?”",
  ),
  say(
    271,
    "The last train won’t wait for an encore. Say goodbye.",
    [147, 165],
    "The lift is still playing the opening track.",
  ),
];
export type Case = {
  id: number;
  line: string;
  roles: [string, string, string];
  note: string;
};
function request(
  id: number,
  line: string,
  roles: Case["roles"],
  note: string,
): Case {
  return { id, line, roles, note };
}
// Cases that ask a full spoken question built from the deck.
export const guideIds = [123, 58, 92, 31, 154, 143, 156, 87, 3, 114, 48, 153];
// Badges give evidence. People are never identified by guessed gender, age or appearance.
export const cases: Case[] = [
  request(
    123,
    "Have you seen my …?",
    ["Younger sister", "Older sister", "Younger brother"],
    "She has both tickets. Naturally.",
  ),
  request(
    58,
    "My … is holding our seats.",
    ["Older brother", "Younger brother", "Older sister"],
    "Two seats, one very large backpack.",
  ),
  request(
    92,
    "I’m meeting my … by the bar.",
    ["Older sister", "Younger sister", "Mother"],
    "She got here before the band.",
  ),
  request(
    31,
    "My … borrowed my camera.",
    ["Younger brother", "Older brother", "Son"],
    "Found him. And about 400 photos.",
  ),
  request(
    154,
    "My … has the keys to our flat.",
    ["Girlfriend", "Friend", "Boyfriend"],
    "A good night to have spare keys.",
  ),
  request(
    143,
    "Could you find my …?",
    ["Boyfriend", "Brother", "Girlfriend"],
    "He’s been standing under the wrong clock.",
  ),
  request(
    156,
    "I’m here with a …, not a relative.",
    ["Friend", "Daughter", "Father"],
    "They met in the queue for another show.",
  ),
  request(
    87,
    "I left my coat with a …",
    ["Family member", "Stage manager", "Neighbour"],
    "The coat has its own ticket now.",
  ),
  request(
    86,
    "I’m heading back … Who booked the right ride?",
    ["Going home", "Going to work", "Going to school"],
    "The last cab is waiting.",
  ),
  request(
    3,
    "My … still calls every concert a recital.",
    ["Father", "Son", "Mother"],
    "He brought earplugs for everyone.",
  ),
  request(
    114,
    "My … wants a photo with the band.",
    ["Mother", "Daughter", "Father"],
    "She knows all the lyrics.",
  ),
  request(
    48,
    "My … plays bass tonight.",
    ["Son", "Brother", "Daughter"],
    "The family resemblance is mostly in the hair.",
  ),
  request(
    153,
    "My … designed this poster.",
    ["Daughter", "Mother", "Son"],
    "First print run: sold out.",
  ),
  request(
    68,
    "Which guest wrote about their … in the family album?",
    ["My child", "My father", "My friend"],
    "Family photos belong on paper, apparently.",
  ),
  request(
    235,
    "A … left a sketch. Who is collecting it?",
    ["Child’s guardian", "Band’s manager", "Artist’s agent"],
    "The sketch is a remarkably good drum kit.",
  ),
  request(
    119,
    "Who took a photo of my …?",
    ["Cat portrait", "Dog portrait", "Family portrait"],
    "The subject refused to look at the camera.",
  ),
  request(
    64,
    "Which sitter is walking my …?",
    ["Dog walker", "Cat sitter", "Plant sitter"],
    "Already making friends outside.",
  ),
  request(
    104,
    "I need the artist studying the … for a portrait.",
    ["Mouth study", "Hand study", "Eye study"],
    "Three lines and it almost speaks.",
  ),
  request(
    155,
    "Find the host whose title translates as …",
    ["Ms. Lin", "Mr. Lin", "Dr. Lin"],
    "The guest list is organised by title.",
  ),
  request(
    231,
    "Who signed the programme as …?",
    ["Mr. Chen", "Ms. Chen", "Dr. Chen"],
    "A signature, not a legible one.",
  ),
  request(
    142,
    "Match the … label on the casting sheet.",
    ["Male role", "Female role", "Sound crew"],
    "Casting notes, not a guess about a face.",
  ),
  request(
    152,
    "And the … label on the same sheet?",
    ["Female role", "Male role", "Lighting crew"],
    "Look for the dots on the vowel.",
  ),
  request(
    170,
    "Which guest reserved a table for one …?",
    ["One person", "One dog", "One band"],
    "The smallest table has the best view.",
  ),
  request(
    294,
    "Who is talking about where they …?",
    ["I live upstairs", "I work upstairs", "I eat upstairs"],
    "That explains the slippers.",
  ),
  request(
    88,
    "I want to … someone. Who arranged it?",
    ["Meet the artist", "Buy a print", "Hear the band"],
    "The artist is here, ink still on their hands.",
  ),
  request(
    73,
    "Which review says the film was …?",
    ["Good to watch", "Hard to hear", "Too long"],
    "A rare five-star review.",
  ),
  request(
    158,
    "Who called the lights …?",
    ["Beautiful", "Too bright", "Too dim"],
    "You found everyone before the lights went out.",
  ),
];
export function itinerary(game: Game) {
  return game === 2 ? intro : cases;
}
export function progress(events: Entry[], game: Game) {
  const length = itinerary(game).length;
  const done = events.filter(
    (e): e is Extract<Entry, { kind: "scene" }> =>
      e.kind === "scene" && e.game === game,
  );
  const turn = done.reduce((max, e) => Math.max(max, e.turn), 0);
  return {
    length,
    turn,
    step: turn % length,
    runs: Math.floor(turn / length),
    clean: done.filter(
      (e) => e.turn > turn - (turn % length || length) && e.clean,
    ).length,
  };
}
export function shuffled<T>(list: T[], random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
