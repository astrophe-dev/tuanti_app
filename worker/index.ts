import { createClerkClient } from "@clerk/backend";
import type { D1Database } from "@cloudflare/workers-types";
import { z } from "zod";
import { EventSchema } from "../src/events.ts";
type Env = {
  DB: D1Database;
  APP_ENV: "development" | "production";
  APP_ORIGIN?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_PUBLISHABLE_KEY?: string;
};
const reply = (status: number, data: unknown = {}) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
async function session(req: Request, env: Env) {
  const {
    APP_ORIGIN: origin,
    CLERK_SECRET_KEY: secretKey,
    CLERK_PUBLISHABLE_KEY: publishableKey,
  } = env;
  if (!origin || !secretKey || !publishableKey || !env.DB) return null;
  const live = env.APP_ENV === "production";
  if (
    (live && !origin.startsWith("https:")) ||
    !publishableKey.startsWith(live ? "pk_live_" : "pk_test_") ||
    !secretKey.startsWith(live ? "sk_live_" : "sk_test_")
  )
    return null;
  if (
    new URL(req.url).origin !== origin ||
    !/^Bearer [^\s]+$/.test(req.headers.get("Authorization") ?? "")
  )
    return null;
  const client = createClerkClient({ secretKey, publishableKey });
  const auth = await client.authenticateRequest(
    new Request(req.url, {
      headers: { Authorization: req.headers.get("Authorization")! },
    }),
    { acceptsToken: "session_token", authorizedParties: [origin] },
  );
  if (!auth.isAuthenticated) return null;
  const { userId, sessionId, sessionClaims } = auth.toAuth();
  return userId && sessionId && sessionClaims?.azp === origin ? userId : null;
}
const submission = z.strictObject({
  events: z.array(EventSchema).min(1).max(40),
});
export async function progress(
  request: Request,
  db: D1Database,
  owner: string,
) {
  if (request.method === "GET") {
    const cursor = new URL(request.url).searchParams.get("after") ?? "0";
    if (!/^\d{1,15}$/.test(cursor)) return reply(400);
    const { results } = await db
      .prepare(
        "SELECT seq, payload FROM progress_events WHERE owner = ? AND seq > ? ORDER BY seq LIMIT 200",
      )
      .bind(owner, Number(cursor))
      .all<{ seq: number; payload: string }>();
    return reply(200, {
      events: results.map((row) => JSON.parse(row.payload)),
      after: results.at(-1)?.seq ?? Number(cursor),
      more: results.length === 200,
    });
  }
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    return reply(415);
  const length = Number(request.headers.get("Content-Length"));
  if (!Number.isInteger(length) || length < 1 || length > 16384)
    return reply(413);
  const input = submission.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400);
  await db.batch(
    input.data.events.map((e) =>
      db
        .prepare(
          "INSERT INTO progress_events(owner,event_id,payload) VALUES (?,?,?) ON CONFLICT(owner,event_id) DO NOTHING",
        )
        .bind(owner, e.id, JSON.stringify(e)),
    ),
  );
  return reply(200, { saved: true });
}
export default {
  async fetch(req: Request, env: Env) {
    if (new URL(req.url).pathname !== "/api/progress") return reply(404);
    if (
      req.headers.has("Origin") &&
      req.headers.get("Origin") !== env.APP_ORIGIN
    )
      return reply(403);
    const owner = await session(req, env).catch(() => null);
    if (!owner) return reply(401);
    if (req.headers.get("X-Profile") !== owner) return reply(403);
    try {
      return await progress(req, env.DB, owner);
    } catch {
      return reply(503);
    }
  },
};
