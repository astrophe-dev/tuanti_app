import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { player, ranks } from "../worker/players.ts";
import worker from "../worker/index.ts";
import { catalogue } from "../scripts/content.ts";
import { paper, phaseAt } from "../src/examLogic.ts";
import { isNight } from "../src/player.ts";
export function fakeDb() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("migrations/0002_players.sql", "utf8"));
  return {
    prepare(q) {
      const stmt = sql.prepare(q);
      const bind = (...args) => ({
        first: () => stmt.get(...args),
        all: () => ({ results: stmt.all(...args) }),
        run: () => ({ meta: stmt.run(...args) }),
      });
      return { bind, ...bind() };
    },
    batch: (s) => s.map((stmt) => stmt.run()),
  };
}
test("server-owned coins: expiry, single use, purchases, opt-in and no leaked identity", async () => {
  const db = fakeDb();
  let now = Date.now();
  const call = (a, owner = "private") => player(db, owner, {}, a, now);
  assert.equal((await call({ action: "buy", item: "jade" }))[0], 409);
  assert.equal(
    (
      await call({
        action: "profile",
        nickname: "me@example.org",
        visible: true,
      })
    )[0],
    400,
  );
  for (let i = 0; i < 5; i++) {
    const [, t] = await call({
      action: "start",
      game: 1,
      step: 0,
      prompt: "ma1",
    });
    now += 2000;
    const solve = { action: "solve", ticket: t.ticket, choice: i ? "1" : "2" };
    assert.equal((await call(solve, "other"))[1].earned, false);
    assert.equal((await call(solve))[1].earned, !!i);
    assert.equal((await call(solve))[1].earned, false);
  }
  assert.equal((await call({ action: "buy", item: "jade" }))[1].spent, 3);
  assert.equal((await call({ action: "buy", item: "jade" }))[0], 409);
  assert.equal((await call({ action: "wear", item: "indigo" }))[0], 403);
  await call({ action: "wear", item: "jade" });
  assert.equal((await ranks(db)).length, 0);
  const profile = { action: "profile", nickname: "Amber Fox", visible: true };
  await call(profile);
  assert.deepEqual(JSON.parse(JSON.stringify(await ranks(db))), [
    { nickname: "Amber Fox", outfit: "jade", points: 4 },
  ]);
  await call({ ...profile, visible: false });
  assert.equal((await ranks(db)).length, 0);
  const [, t] = await call({
    action: "start",
    game: 2,
    step: 0,
    prompt: "147",
  });
  now += 700000;
  assert.equal(
    (await call({ action: "solve", choice: "147", ticket: t.ticket }))[1]
      .earned,
    false,
  );
});
test("anonymous access denied to game modules, audio, progress and player operations", async () => {
  for (const path of [
    "/private/Arcade.js",
    "/audio/1/ma1.mp3",
    "/api/player",
    "/api/progress",
    "/api/ranks",
  ])
    assert.equal(
      (
        await worker.fetch(
          new Request("https:" + "//example.invalid" + path),
          {},
        )
      ).status,
      401,
    );
});
test("analytics is private by default and only accepts allowlisted EU events", async () => {
  const db = fakeDb(),
    env = {
      POSTHOG_HOST: "https:" + "//eu.i.posthog.com",
      POSTHOG_PROJECT_TOKEN: "unit-test",
    };
  const event = {
    action: "metric",
    session: crypto.randomUUID(),
    game: 1,
    level: 1,
    name: "level",
  };
  assert.equal((await player(db, "A", env, event))[0], 403);
  assert.equal(
    (await player(db, "A", env, { ...event, name: "name" }))[0],
    400,
  );
  assert.equal(
    (await player(db, "A", env, { ...event, email: "forbidden" }))[0],
    400,
  );
  await player(db, "A", env, { action: "consent", allow: true });
  assert.equal(
    (
      await player(
        db,
        "A",
        { ...env, POSTHOG_HOST: "https:" + "//invalid.test" },
        event,
      )
    )[0],
    403,
  );
});
test("different papers: 40 distinct prompts, 8 parts, clear audio and four choices", () => {
  const { deck } = catalogue();
  const p = paper(deck);
  assert.notDeepEqual(p, paper(deck));
  assert.equal(new Set(p.map((q) => q.word.id)).size, 40);
  for (const q of p) {
    assert.ok(q.word.sound);
    assert.equal(new Set(q.options.map((w) => w.sound)).size, 4);
    assert.ok(q.options.includes(q.word));
  }
  assert.deepEqual([0, 719, 720, 900, 2100].map(phaseAt), [0, 0, 1, 2, 3]);
  assert.deepEqual([0, 6, 7, 18, 19, 23].map(isNight), [
    true,
    true,
    false,
    false,
    true,
    true,
  ]);
});
