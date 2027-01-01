import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { filename, validateAudio } from "../packages/voice/files.ts";
test("undeclared audio gaps stop a build", () =>
  assert.throws(() => validateAudio([{ id: 1, sound: null }]), /Undeclared/));
import { round, stages, goal, history, marked } from "../src/rounds.ts";
test("pinyin mark placement", () =>
  assert.deepEqual(
    ["ma1", "ma2", "ma3", "ma4", "ma5", "lv3", "shui3"].map(marked),
    ["mā", "má", "mǎ", "mà", "ma", "lǚ", "shuǐ"],
  ));
test("each stage has five waves of two-voice playable sounds", () => {
  stages.forEach(({ groups }, stage) => {
    for (const id of groups.join(" ").split(" "))
      for (const voice of [1, 2])
        assert.ok(existsSync(`content/voice/${voice}/${filename(id)}`), id);
    const events = [];
    for (let i = 0; i < goal; i++) {
      const r = round(stage, history(events, stage));
      assert.ok(r.group.includes(r.answer));
      assert.equal(r.wave, Math.floor(i / 12));
      events.push({ kind: "catch", stage, sound: r.answer, result: "hit" });
    }
    assert.equal(history(events, stage).clears, 1);
  });
});
test("misses stay in focus without taking away progress", () => {
  const s = history(
    [{ kind: "catch", stage: 0, sound: "ma3", result: "miss" }],
    0,
  );
  assert.equal(s.solved, 0);
  assert.equal(round(0, s).answer, "ma3");
  assert.ok(s.trouble.has("ma3"));
});
