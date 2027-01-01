import { createClerkClient } from "@clerk/backend";
import type { D1Database, ExecutionContext } from "@cloudflare/workers-types";
import { z } from "zod";
import { EventSchema } from "../src/events.ts";
import { player, ranks, type MetricsEnv } from "./players.ts";
import { serviceLog } from "./logs.ts";
type Env = MetricsEnv & {
  ASSETS: { fetch: (r: Request) => Promise<Response> };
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
    (!req.headers.has("Cookie") && !req.headers.has("Authorization"))
  )
    return null;
  const client = createClerkClient({ secretKey, publishableKey });
  const auth = await client.authenticateRequest(req, {
    acceptsToken: "session_token",
    authorizedParties: [origin],
  });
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
  async fetch(req: Request, env: Env, ctx?: ExecutionContext) {
    const path = new URL(req.url).pathname;
    const asset = path.startsWith("/private/") || path.startsWith("/audio/");
    if (
      !asset &&
      !["/api/progress", "/api/player", "/api/ranks"].includes(path)
    )
      return reply(404);
    if (
      req.headers.has("Origin") &&
      req.headers.get("Origin") !== env.APP_ORIGIN
    )
      return reply(403);
    const owner = await session(req, env).catch(() => null);
    if (!owner) return reply(401);
    if (asset) {
      if (!["GET", "HEAD"].includes(req.method)) return reply(405);
      const response = await env.ASSETS.fetch(req);
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "private, no-store");
      return new Response(response.body, { status: response.status, headers });
    }
    if (req.headers.get("X-Profile") !== owner) return reply(403);
    try {
      if (path === "/api/ranks")
        return req.method === "GET"
          ? reply(200, await ranks(env.DB))
          : reply(405);
      if (path === "/api/player") {
        if (req.method === "GET")
          return reply(...(await player(env.DB, owner, env)));
        if (req.method !== "POST") return reply(405);
        const size = Number(req.headers.get("Content-Length"));
        if (!(size > 0 && size <= 1024)) return reply(413);
        if (req.headers.get("Content-Type") !== "application/json")
          return reply(415);
        const body = await req.json().catch(() => null);
        if (!body) return reply(400);
        const result = await player(env.DB, owner, env, body);
        // 502 means PostHog rejected a forwarded activity event.
        if (result[0] === 502)
          serviceLog(env, ctx, "warn", "activity forward rejected", {
            route: path,
            method: req.method,
          });
        return reply(...result);
      }
      return await progress(req, env.DB, owner);
    } catch {
      serviceLog(env, ctx, "error", "api request failed", {
        route: path,
        method: req.method,
      });
      return reply(503);
    }
  },
};
