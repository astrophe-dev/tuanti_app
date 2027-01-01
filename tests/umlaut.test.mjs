import test from "node:test";
import assert from "node:assert/strict";
import { history, marked, round, stages } from "../src/rounds.ts";
import { distinctRecordings } from "../scripts/recordings.ts";
import { catalogue } from "../scripts/content.ts";
test("orthography: contrast l/n and preserve the dotless final after j q x y", () => {
  for (const [stem, vowels] of Object.entries({
    lu: "ūúǔùu",
    lv: "ǖǘǚǜü",
    nu: "ūúǔùu",
    nv: "ǖǘǚǜü",
    ju: "ūúǔùu",
    qu: "ūúǔùu",
    xu: "ūúǔùu",
    yu: "ūúǔùu",
  })) {
    [...vowels].forEach((v, i) =>
      assert.equal(marked(stem + (i + 1)), stem[0] + v),
    );
  }
  assert.deepEqual(
    [
      "jv3",
      "qv3",
      "xv3",
      "yv3",
      "liu4",
      "jiu3",
      "xue2",
      "yuan2",
      "yue4",
      "lve4",
    ].map(marked),
    ["jǔ", "qǔ", "xǔ", "yǔ", "liù", "jiǔ", "xué", "yuán", "yuè", "lüè"],
  );
});
test("two independent recordings per playable sound; known duplicate sources cannot re-enter", () => {
  const { clips, deck } = catalogue();
  distinctRecordings(clips);
  for (const id of ["lu3", "nu3"]) {
    assert.ok(!clips.has(id));
    assert.throws(
      () => distinctRecordings([id, id.replace("u", "v")]),
      /Repeated speech/,
    );
  }
  for (const w of deck.filter((w) => w.sound))
    assert.equal(marked(w.sound), w.pinyin.toLowerCase().split("/")[0]);
  assert.equal(deck[151].sound, "nv3");
});
test("wave 4: choice, prompt, retry and feedback keep the same syllable id", () => {
  const group = stages[3].groups[3].split(" ");
  assert.deepEqual(group.map(marked), ["wǔ", "yǔ", "lǚ", "nǚ"]);
  const events = Array.from({ length: 36 }, () => ({
    kind: "catch",
    stage: 3,
    result: "hit",
    sound: "jia1",
  }));
  for (const answer of group) {
    const r = round(3, history(events, 3), () => 0);
    assert.equal(r.answer, answer);
    assert.ok(r.group.includes(answer));
    const missed = { kind: "catch", stage: 3, result: "miss", sound: answer };
    assert.equal(round(3, history([...events, missed], 3)).answer, answer);
    events.push({ ...missed, result: "hit" });
  }
});
