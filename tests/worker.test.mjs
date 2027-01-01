import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker, { progress } from "../worker/index.ts";
import { stamp } from "../src/events.ts";
const origin = "https:" + "//" + crypto.randomUUID() + ".invalid";
const url = new URL("/api/progress", origin);
const get = () => new Request(url);
function post(event) {
  const body = JSON.stringify({ events: [event] });
  return new Request(url, {
    method: "POST",
    body,
    headers: {
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body)),
    },
  });
}
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("migrations/0001_progress.sql", "utf8"));
const fixture = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      bind(...args) {
        return {
          run: () => stmt.run(...args),
          all: () => ({ results: stmt.all(...args) }),
        };
      },
    };
  },
  batch: (items) => items.map((stmt) => stmt.run()),
};
const sample = { ...stamp(), kind: "review", word: 1, rating: "good", turn: 1 };
test("missing session never reads or writes", async () => {
  for (const req of [get(), post(sample)])
    assert.equal((await worker.fetch(req, { DB: fixture })).status, 401);
});
test("D1 SQL isolates per owner and safely absorbs replay", async () => {
  for (const event of [sample, sample])
    assert.equal((await progress(post(event), fixture, "first")).status, 200);
  const read = async (user) =>
    (await (await progress(get(), fixture, user)).json()).events;
  assert.deepEqual(await read("second"), []);
  const other = { ...sample, rating: "hard" };
  await progress(post(other), fixture, "second");
  assert.deepEqual(await read("second"), [other]);
  assert.deepEqual(await read("first"), [sample]);
});
test("payload contains no owner and rejects unknown fields and invalid word IDs", async () => {
  for (const event of [
    { ...sample, owner: "someone" },
    { ...sample, word: 301 },
  ])
    assert.equal((await progress(post(event), fixture, "first")).status, 400);
});
