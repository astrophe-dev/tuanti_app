import test from "node:test";
import assert from "node:assert/strict";
import { catalogue } from "../scripts/content.ts";
import {
  tickets,
  shifts,
  serviceProgress,
  bill,
  ticketKey,
  serviceAnswer,
} from "../src/service.ts";
import { expected } from "../worker/players.ts";
import { encounters, batch } from "../src/reviewLogic.ts";
import { stamp, merge, EventSchema } from "../src/events.ts";
test("39 orders from all 44 words are feasible, resumable, validated and scheduled", async () => {
  const { deck } = catalogue();
  let events = [];
  const ids = deck.filter((w) => w.game === "shop").map((w) => w.id);
  assert.deepEqual(
    shifts.flatMap((s) => s.vocab).sort((a, b) => a - b),
    ids,
  );
  for (let k = 0; k < tickets.length; k++) {
    const p = serviceProgress(events);
    const n = p.remaining[Math.min(p.remaining.length - 1, k % 2)];
    const ticket = tickets[n],
      config = shifts[ticket.shift];
    assert.equal(p.shift, ticket.shift);
    assert.ok(
      ticket.items.length <= 3 &&
        ticket.items.every(
          (i) => config.menu.includes(Math.abs(i)) && (i > 0 || p.shift >= 6),
        ),
    );
    assert.ok(ticketKey(n).length <= 20);
    const { paid, price } = bill(n);
    assert.equal(
      expected(4, n, String(n)),
      serviceAnswer(n, ticket.items.slice().reverse(), paid - price),
    );
    assert.notEqual(expected(4, n, String(n)), serviceAnswer(n, [], 0));
    const event = EventSchema.parse({
      ...stamp(),
      kind: "service",
      turn: n + 1,
      clean: true,
      bonus: 5,
    });
    events = merge(events, [event, event]);
    assert.equal(events.length, k + 1);
  }
  assert.equal(serviceProgress(events).run, 1);
  assert.ok(ids.every((n) => encounters(events).has(n)));
  assert.ok(
    (await batch(events, deck)).queue.every((id) => encounters(events).has(id)),
  );
});
