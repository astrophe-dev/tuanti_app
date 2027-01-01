import test from "node:test";
import assert from "node:assert/strict";
import { catalogue } from "../scripts/content.ts";
import { intro, cases, progress, shuffled } from "../src/night/cues.ts";
import { countries, phrases, years, emptyProfile } from "../src/profile.ts";
import { merge, stamp, EventSchema } from "../src/events.ts";
import { strength, batch } from "../src/reviewLogic.ts";
const { deck } = catalogue();
for (const [game, group, route] of [
  [2, "introduction", intro],
  [3, "guide", cases],
]) {
  test(`${group}: all assigned words, unique answers, retries and two complete runs`, async () => {
    const expected = deck.filter((w) => w.game === group).map((w) => w.id);
    assert.deepEqual(
      route.map((r) => r.id).sort((a, b) => a - b),
      expected,
    );
    let log = [];
    for (let i = 0; i < route.length * 2; i++) {
      const { step, turn } = progress(log, game);
      assert.equal(step, i % route.length);
      const cue = route[step];
      const choices = shuffled(game === 2 ? cue.options : cue.roles);
      assert.equal(choices.length, new Set(choices).size);
      if (game === 2) {
        assert.ok(choices.includes(cue.id));
        for (const id of choices) assert.ok(deck[id - 1]);
        if (cue.code)
          assert.ok(
            cue.code.includes(
              [254, 49, 173, 198, 223, 113, 160, 2, 95, 184].indexOf(cue.id) +
                1,
            ),
          );
      }
      const e = EventSchema.parse({
        ...stamp(),
        kind: "scene",
        game,
        turn: turn + 1,
        word: cue.id,
        clean: step !== 3,
      });
      log = merge(log, [e, e, { ...e, id: crypto.randomUUID() }]);
      assert.equal(log.length, i + 1);
      assert.equal(progress(JSON.parse(JSON.stringify(log)), game).turn, i + 1);
    }
    assert.equal(progress(log, game).runs, 2);
    assert.equal(progress(log, game).clean, route.length - 1);
    assert.equal(progress(log, game === 2 ? 3 : 2).turn, 0);
    const { queue } = await batch(log, deck);
    assert.equal(queue[0], route[3].id);
    assert.equal(queue.length, 5);
    assert.ok(queue.every((id) => expected.includes(id)));
    assert.equal(strength(log, queue[0]), 0);
    const review = {
      ...stamp(),
      kind: "review",
      word: queue[0],
      turn: 1,
      rating: "easy",
    };
    assert.equal(strength(merge(log, [review, review]), queue[0]), 1);
    assert.equal(
      (await batch([...log, review], deck)).queue.includes(queue[0]),
      false,
    );
  });
}
test("personal detail never enters an event; age and nationality use dictionary components", () => {
  const make = (n) =>
    years(n)
      .map((id) => deck[id - 1].simplified)
      .join("");
  assert.deepEqual([10, 18, 20, 21, 25, 99].map(make), [
    "十",
    "十八",
    "二十",
    "二十一",
    "二十五",
    "九十九",
  ]);
  assert.throws(() => years(1.5));
  assert.throws(() => years(100));
  assert.equal(
    new Set(Array.from({ length: 90 }, (_, i) => make(10 + i))).size,
    90,
  );
  assert.equal(phrases(emptyProfile, deck).nationality, "中国人");
  assert.equal(
    phrases({ age: 22, alias: "Noa", country: 5 }, deck).reading,
    "Fǎguó rén",
  );
  assert.equal(new Set(countries.map((c) => c[1])).size, countries.length);
  const scene = {
    ...stamp(),
    kind: "scene",
    game: 2,
    turn: 1,
    word: 147,
    clean: true,
  };
  for (const attr of ["country", "age", "alias"])
    assert.equal(
      EventSchema.safeParse({ ...scene, [attr]: "private" }).success,
      false,
    );
});
