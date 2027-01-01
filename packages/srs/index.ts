// Spaced repetition: review events to FSRS cards.
// Pure code: the same events always produce the same cards on every machine
// (fuzzing is disabled), so the server can recompute card state from the
// append-only event log (TECH_SPEC section 6).
import { DefaultScheduler, Rating } from "ts-fsrs";
import type { Entry } from "../../src/events.ts";
type Skill = "recognition";
type EventRating = Extract<Entry, { kind: "review" }>["rating"];
type ReviewEvent = {
  id: string;
  item_id: string;
  skill: Skill;
  occurred_at: string;
  rating: EventRating;
};

export type SrsCardState = "new" | "learning" | "review" | "relearning";

/** One card per item and skill, serialisable for D1. */
export interface SrsCard {
  itemId: string;
  skill: Skill;
  /** Next due date, ISO 8601. */
  due: string;
  /** Time of the last review, ISO 8601, or null for a new card. */
  lastReview: string | null;
  state: SrsCardState;
  /** ts-fsrs schedule status (for example `new`, `learning`, `review`). */
  scheduleStatus: string;
  stability: number;
  stabilityFast: number;
  difficulty: number;
  scheduledDays: number;
  learningStep: number;
  reps: number;
  lapses: number;
}

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
type ReviewFn = (input: { card: FsrsCard; grade: number; now: Date }) => {
  card: FsrsCard;
};

/**
 * Card shape used inside this module. ts-fsrs 6 publishes a union of FSRS-6
 * and FSRS-7 card types and its newCard() type omits `stabilityFast`, while at
 * runtime every FSRS-7 card carries it; this interface is the common shape.
 */
interface FsrsCard {
  readonly cardId: string | number;
  readonly stability: number;
  readonly stabilityFast: number;
  readonly difficulty: number;
  readonly dueAt: Date;
  readonly lastReviewAt: Date | null;
  readonly reps: number;
  readonly lapses: number;
  readonly scheduledDays: number;
  readonly learningStep: number;
  readonly state: number;
  readonly scheduleStatus: string;
}

/** Silent rating (TECH_SPEC section 6) mapped to the FSRS grades. */
const GRADES = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const satisfies Record<EventRating, number>;

const STATE_NAMES: Record<number, SrsCardState> = {
  0: "new",
  1: "learning",
  2: "review",
  3: "relearning",
};

/** Stable card identity: one card per item and skill. */
export function cardKey(itemId: string, skill: Skill): string {
  return `${itemId}:${skill}`;
}

let schedulerPromise: Promise<Scheduler> | null = null;

/** One shared scheduler; fuzzing is off so replays are deterministic. */
function getScheduler(): Promise<Scheduler> {
  schedulerPromise ??= DefaultScheduler({ enableFuzz: false });
  return schedulerPromise;
}

function toSrsCard(itemId: string, skill: Skill, card: FsrsCard): SrsCard {
  return {
    itemId,
    skill,
    due: card.dueAt.toISOString(),
    lastReview: card.lastReviewAt ? card.lastReviewAt.toISOString() : null,
    state: STATE_NAMES[card.state] ?? "new",
    scheduleStatus: card.scheduleStatus,
    stability: card.stability,
    stabilityFast: card.stabilityFast,
    difficulty: card.difficulty,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
  };
}

/**
 * Replay review events in time order and return the FSRS card of every
 * (item, skill) pair. Duplicate event ids are ignored; events with the same
 * timestamp are ordered by id so the result never depends on input order.
 */
export async function eventsToCards(
  events: readonly ReviewEvent[],
): Promise<SrsCard[]> {
  const scheduler = await getScheduler();
  // ts-fsrs 6 types review() over a union of card versions; our FsrsCard is the common runtime shape.
  const review = scheduler.review.bind(scheduler) as unknown as ReviewFn;
  const ordered = [...events].sort((a, b) => {
    const delta = Date.parse(a.occurred_at) - Date.parse(b.occurred_at);
    return delta !== 0 ? delta : a.id.localeCompare(b.id);
  });

  const seen = new Set<string>();
  const cards = new Map<
    string,
    { itemId: string; skill: Skill; card: FsrsCard }
  >();
  for (const event of ordered) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    const key = cardKey(event.item_id, event.skill);
    const now = new Date(event.occurred_at);
    const existing = cards.get(key);
    const fresh: FsrsCard = {
      ...(scheduler.newCard({ now }) as unknown as FsrsCard),
      cardId: key,
    };
    const current = existing?.card ?? fresh;
    const { card } = review({
      card: current,
      grade: GRADES[event.rating],
      now,
    });
    cards.set(key, { itemId: event.item_id, skill: event.skill, card });
  }

  return [...cards.values()]
    .map((entry) => toSrsCard(entry.itemId, entry.skill, entry.card))
    .sort((a, b) =>
      cardKey(a.itemId, a.skill).localeCompare(cardKey(b.itemId, b.skill)),
    );
}

/** Cards due at or before `now`, earliest due first. */
export function dueCards(
  cards: readonly SrsCard[],
  now: Date = new Date(),
): SrsCard[] {
  const time = now.getTime();
  return cards
    .filter((card) => Date.parse(card.due) <= time)
    .sort(
      (a, b) =>
        Date.parse(a.due) - Date.parse(b.due) ||
        cardKey(a.itemId, a.skill).localeCompare(cardKey(b.itemId, b.skill)),
    );
}
