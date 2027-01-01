import { z } from "zod";
const base = { id: z.uuid(), at: z.iso.datetime() };
export const EventSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base,
    kind: z.literal("service"),
    turn: z.int().positive(),
    clean: z.boolean(),
    bonus: z.int().min(0).max(5),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("scene"),
    game: z.union([z.literal(2), z.literal(3)]),
    turn: z.int().positive(),
    word: z.int().min(1).max(300),
    clean: z.boolean(),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("catch"),
    stage: z.int().min(0).max(3),
    sound: z.string().regex(/^[a-z]{1,8}[1-5]$/),
    result: z.enum(["miss", "hit", "spark"]),
  }),
  z.strictObject({
    ...base,
    kind: z.literal("review"),
    word: z.int().min(1).max(300),
    rating: z.enum(["again", "hard", "good", "easy"]),
    turn: z.int().positive(),
  }),
]);
export type Entry = z.infer<typeof EventSchema>;
export type Log = { events: Entry[]; record: (event: Entry) => void };
export function stamp() {
  return { id: crypto.randomUUID(), at: new Date().toISOString() };
}
export function merge(...groups: Entry[][]) {
  const unique = new Map<string, Entry>();
  for (const e of groups.flat()) {
    const key =
      e.kind === "service"
        ? `service:${e.turn}`
        : e.kind === "scene"
          ? `scene:${e.game}:${e.turn}`
          : e.kind === "review"
            ? `review:${e.word}:${e.turn}`
            : e.id;
    const old = unique.get(key);
    if (!old || e.at < old.at || (old.at === e.at && e.id < old.id))
      unique.set(key, e);
  }
  return [...unique.values()].sort(
    (a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
  );
}
