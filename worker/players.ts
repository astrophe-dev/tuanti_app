import type { D1Database } from "@cloudflare/workers-types";
import { Action, prices, type ActionData } from "../src/player.ts";
import { stages } from "../src/rounds.ts";
import { ticketKey } from "../src/service.ts";
import { cases, intro } from "../src/night/cues.ts";
export type MetricsEnv = {
  POSTHOG_HOST?: string;
  POSTHOG_PROJECT_TOKEN?: string;
};
function ingestion(env: MetricsEnv) {
  try {
    const url = new URL(env.POSTHOG_HOST ?? "");
    if (
      url.protocol === "https:" &&
      url.host === "eu.i.posthog.com" &&
      env.POSTHOG_PROJECT_TOKEN
    )
      return new URL("/i/v0/e/", url.origin);
  } catch {
    /* consent UI remains offline until configured */
  }
}
export function expected(game: number, step: number, prompt: string) {
  if (game === 4 && prompt === String(step)) return ticketKey(step);
  if (game === 1) {
    const group = stages[step]?.groups;
    if (!group?.some((row) => row.split(" ").includes(prompt))) return;
    return step === 0 ? prompt.slice(-1) : prompt;
  }
  if (game === 2 && intro[step]) return String(intro[step].id);
  if (game === 3 && cases[step]) return cases[step].roles[0];
}
export async function player(
  db: D1Database,
  owner: string,
  env: MetricsEnv,
  input: unknown = null,
  now = Date.now(),
): Promise<[number, unknown]> {
  const stmt = (sql: string, ...args: (number | string)[]) =>
    db.prepare(sql).bind(...args);
  await stmt("INSERT OR IGNORE INTO players(owner) VALUES(?)", owner).run();
  const url = ingestion(env);
  if (input === null) {
    const profile = await stmt(
      "SELECT nickname,visible,outfit,consent,points,spent FROM balances WHERE owner=?",
      owner,
    ).first();
    const items = await stmt(
      "SELECT item FROM wardrobe WHERE owner=?",
      owner,
    ).all<{ item: string }>();
    return [
      200,
      {
        ...profile,
        items: ["classic", ...items.results.map((x) => x.item)],
        tracking: !!url,
      },
    ];
  }
  const parsed = Action.safeParse(input);
  if (!parsed.success) return [400, {}];
  const a: ActionData = parsed.data;
  switch (a.action) {
    case "consent":
      await stmt(
        "UPDATE players SET consent=? WHERE owner=?",
        Number(a.allow),
        owner,
      ).run();
      break;
    case "profile": {
      const result = await stmt(
        "UPDATE OR IGNORE players SET nickname=?, visible=? WHERE owner=?",
        a.nickname,
        Number(a.visible),
        owner,
      ).run();
      if (!result.meta.changes)
        return [409, { message: "That nickname is taken. Pick another pair." }];
      break;
    }
    case "buy": {
      const price = prices[a.item];
      if (!price) return [400, {}];
      const order = await stmt(
        "INSERT OR IGNORE INTO wardrobe(owner,item,cost) SELECT owner,?,? FROM balances WHERE owner=? AND points-spent>=?",
        a.item,
        price,
        owner,
        price,
      ).run();
      if (!order.meta.changes)
        return [409, { message: "Already owned or not enough coins." }];
      break;
    }
    case "wear": {
      const result = await stmt(
        "UPDATE players SET outfit=? WHERE owner=? AND (?='classic' OR EXISTS (SELECT 1 FROM wardrobe WHERE owner=? AND item=?))",
        a.item,
        owner,
        a.item,
        owner,
        a.item,
      ).run();
      if (!result.meta.changes) return [403, {}];
      break;
    }
    case "start": {
      const answer = expected(a.game, a.step, a.prompt);
      if (!answer) return [400, {}];
      const ticket = crypto.randomUUID();
      await stmt(
        "INSERT OR REPLACE INTO challenges(owner,game,ticket,answer,issued) VALUES(?,?,?,?,?)",
        owner,
        a.game === 4 ? 100 + a.step : a.game,
        ticket,
        answer,
        now,
      ).run();
      return [200, { ticket }];
    }
    case "solve": {
      // A ticket is consumed even on a wrong choice. D1 batches are atomic. Progress uploads never mint coins.
      const [award] = await db.batch([
        stmt(
          `INSERT OR IGNORE INTO earnings(owner,ticket,game,earned)
 SELECT owner,ticket,CASE WHEN game>=100 THEN 4 ELSE game END,? FROM challenges WHERE owner=? AND ticket=? AND answer=? AND issued BETWEEN ? AND ?
 AND NOT EXISTS(SELECT 1 FROM earnings WHERE owner=? AND earned>?)
 AND (SELECT count(*) FROM earnings WHERE owner=? AND earned>=?)<240`,
          now,
          owner,
          a.ticket,
          a.choice,
          now - 600000,
          now - 350,
          owner,
          now - 1200,
          owner,
          now - 86400000,
        ),
        stmt(
          "DELETE FROM challenges WHERE owner=? AND ticket=?",
          owner,
          a.ticket,
        ),
      ]);
      return [200, { earned: award.meta.changes === 1 }];
    }
    case "metric": {
      if (
        !url ||
        !(await stmt(
          "SELECT 1 FROM players WHERE owner=? AND consent=1",
          owner,
        ).first())
      )
        return [403, {}];
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(3500),
        body: JSON.stringify({
          api_key: env.POSTHOG_PROJECT_TOKEN,
          event: a.name,
          distinct_id: a.session,
          properties: {
            $process_person_profile: false,
            $geoip_disable: true,
            game: a.game,
            level: a.level,
          },
        }),
      });
      return [res.ok ? 200 : 502, {}];
    }
  }
  return player(db, owner, env);
}
export async function ranks(db: D1Database) {
  return (
    await db
      .prepare(
        "SELECT nickname,outfit,points FROM balances WHERE visible=1 AND nickname IS NOT NULL ORDER BY points DESC,nickname LIMIT 50",
      )
      .all()
  ).results;
}
