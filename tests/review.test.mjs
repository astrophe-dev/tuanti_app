import test from "node:test";
import assert from "node:assert/strict";
import { catalogue } from "../scripts/content.ts";
import { batch, distractors, strength } from "../src/reviewLogic.ts";
import { merge, stamp } from "../src/events.ts";
import { eventsToCards } from "../packages/srs/index.ts";
const { deck } = catalogue();
test("only five new cards and no competing pronunciations", async () => {
  assert.equal((await batch([], deck)).queue.length, 5);
  for (const w of deck) {
    const options = distractors(w, deck);
    assert.equal(new Set(options.map((x) => x.pinyin)).size, 4);
    assert.ok(options.includes(w));
  }
});
test("reload, duplicate tab, rating progression and FSRS due order", async () => {
  const e = { ...stamp(), kind: "review", word: 1, rating: "good", turn: 1 };
  const log = merge([e, e], [{ ...e, id: crypto.randomUUID() }]);
  assert.equal(log.length, 1);
  assert.equal(strength(log, 1), 1);
  assert.equal(strength([...log, { ...e, turn: 2, rating: "again" }], 1), 0);
  assert.equal(
    (await batch(log, deck, new Date(Date.now() + 365 * 86400000))).queue[0],
    1,
  );
});
test("all four grades schedule deterministically", async () => {
  for (const rating of ["again", "hard", "good", "easy"]) {
    const event = {
      id: crypto.randomUUID(),
      item_id: "1",
      skill: "recognition",
      rating,
      occurred_at: new Date().toISOString(),
    };
    const [card] = await eventsToCards([event, event]);
    assert.equal(card.reps, 1);
    assert.ok(card.due > event.occurred_at);
    assert.deepEqual([card], await eventsToCards([event]));
  }
});
