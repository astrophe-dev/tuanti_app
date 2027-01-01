import type { ExecutionContext } from "@cloudflare/workers-types";
import { PostHog } from "posthog-node";
import type { MetricsEnv } from "./players.ts";

// Operational logs only: fixed messages and route names, never user data.
export function serviceLog(
  env: MetricsEnv & { APP_ENV?: string },
  ctx: ExecutionContext | undefined,
  level: "warn" | "error",
  message: string,
  attributes: { route: string; method: string },
) {
  const { POSTHOG_PROJECT_TOKEN: token, POSTHOG_HOST: host } = env;
  if (!token || !host) {
    if (env.APP_ENV !== "production") {
      const name = token ? "POSTHOG_HOST" : "POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
      );
    }
    return;
  }
  try {
    const client = new PostHog(token, {
      host,
      logs: { serviceName: "tuanti-worker", environment: env.APP_ENV },
    });
    client.logger[level](message, attributes);
    // Delivery continues after the response; it never delays or fails it.
    ctx?.waitUntil(client.shutdown(2000).catch(() => {}));
  } catch {
    /* logging must not break the request */
  }
}
