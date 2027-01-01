import { z } from "zod";
export const prices = {
  classic: 0,
  jade: 3,
  indigo: 8,
  amber: 14,
  midnight: 22,
};
export const outfits = z.enum([
  "classic",
  "jade",
  "indigo",
  "amber",
  "midnight",
]);
export type Outfit = z.infer<typeof outfits>;
export const adjectives = [
  "Silent",
  "Amber",
  "Velvet",
  "Jade",
  "Silver",
  "Lucky",
  "Brave",
  "Cosmic",
  "Witty",
  "Sleepy",
  "Paper",
  "Midnight",
];
export const nouns = [
  "Panda",
  "Crane",
  "Bamboo",
  "Lotus",
  "Kite",
  "Fox",
  "Moon",
  "Otter",
  "Comet",
  "Tiger",
  "Cloud",
  "Sparrow",
];
export const nickname = z
  .string()
  .refine((s) => adjectives.some((a) => nouns.some((n) => s === a + " " + n)));
export const metrics = z.enum([
  "session",
  "open_game",
  "level",
  "mistake",
  "purchase",
  "exam_start",
  "exam_finish",
  "review",
  "complete",
]);
export type Metric = z.infer<typeof metrics>;
export type Profile = {
  nickname: string | null;
  visible: number;
  outfit: Outfit;
  consent: number | null;
  points: number;
  spent: number;
  items: Outfit[];
  tracking: boolean;
};
export type Rank = { nickname: string; points: number; outfit: Outfit };
export const Action = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("profile"),
    nickname,
    visible: z.boolean(),
  }),
  z.strictObject({ action: z.literal("wear"), item: outfits }),
  z.strictObject({ action: z.literal("buy"), item: outfits }),
  z.strictObject({ action: z.literal("consent"), allow: z.boolean() }),
  z.strictObject({
    action: z.literal("start"),
    game: z.int().min(1).max(4),
    step: z.int().min(0).max(60),
    prompt: z.string().regex(/^[a-z0-9]{1,10}$/),
  }),
  z.strictObject({
    action: z.literal("solve"),
    ticket: z.uuid(),
    choice: z.string().min(1).max(20),
  }),
  z.strictObject({
    action: z.literal("metric"),
    name: metrics,
    session: z.uuid(),
    game: z.int().min(0).max(4),
    level: z.int().min(0).max(9),
  }),
]);
export type ActionData = z.infer<typeof Action>;
export const isNight = (hour: number) => hour >= 19 || hour < 7;
