import { eventsToCards, dueCards } from "../packages/srs/index.ts";
import type { Entry } from "./events.ts";
import { tickets, shifts } from "./service.ts";
export function encounters(events: Entry[]) {
  const priority = new Map<number, number>();
  for (const e of events) {
    if (e.kind === "scene") priority.set(e.word, e.clean ? 1 : 0);
    if (e.kind === "service") {
      const ticket = tickets[(e.turn - 1) % tickets.length];
      for (const id of [
        ...ticket.items.map(Math.abs),
        ...shifts[ticket.shift].vocab,
      ])
        priority.set(id, Math.min(priority.get(id) ?? 1, e.clean ? 1 : 0));
    }
  }
  return priority;
}
export type Word = {
  id: number;
  simplified: string;
  pinyin: string;
  english: string;
  game: string;
  sound: string | null;
  clip: string | null;
};
export function reviews(events: Entry[]) {
  return events.filter(
    (e): e is Extract<Entry, { kind: "review" }> => e.kind === "review",
  );
}
export function strength(events: Entry[], id: number) {
  return reviews(events)
    .filter((e) => e.word === id)
    .reduce(
      (n, e) =>
        e.rating === "again"
          ? 0
          : e.rating === "hard"
            ? Math.max(0, n - 1)
            : n + 1,
      0,
    );
}
export async function batch(events: Entry[], words: Word[], now = new Date()) {
  const cards = await eventsToCards(
    reviews(events).map((e) => ({
      id: e.id,
      item_id: String(e.word),
      skill: "recognition",
      occurred_at: e.at,
      rating: e.rating,
    })),
  );
  const seen = new Set(cards.map((c) => Number(c.itemId)));
  const due = dueCards(cards, now).map((c) => Number(c.itemId));
  const queue = encounters(events);
  const fresh = words
    .filter((w) => !seen.has(w.id))
    .sort((a, b) => (queue.get(a.id) ?? 2) - (queue.get(b.id) ?? 2));
  return {
    queue: [...due, ...fresh.map((w) => w.id)].slice(0, 5),
    due: due.length,
    next: cards.map((c) => c.due).sort()[0],
    remaining: fresh.length,
  };
}
export function distractors(word: Word, words: Word[]) {
  const pronunciations = new Set(word.pinyin.toLowerCase().split("/"));
  const answers = [word];
  const pool = words.filter(
    (w) => w.id !== word.id && w.english !== word.english,
  );
  while (pool.length && answers.length < 4) {
    const [option] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    const sounds = option.pinyin.toLowerCase().split("/");
    if (!sounds.some((s) => pronunciations.has(s))) {
      answers.splice(
        Math.floor(Math.random() * (answers.length + 1)),
        0,
        option,
      );
      sounds.forEach((s) => pronunciations.add(s));
    }
  }
  return answers;
}
