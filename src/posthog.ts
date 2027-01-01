import posthog from "posthog-js";

// Analytics is optional: posthog-js only starts once the player has allowed it.
let started = false;

export function setAnalyticsConsent(allowed: boolean) {
  if (!allowed) {
    if (started) posthog.opt_out_capturing();
    return;
  }
  if (!started) {
    const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
    const host = import.meta.env.VITE_POSTHOG_HOST;
    if (!token || !host) {
      if (import.meta.env.MODE !== "production") {
        const name = token
          ? "VITE_POSTHOG_HOST"
          : "VITE_POSTHOG_PROJECT_TOKEN";
        console.error(
          `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
        );
      }
      return;
    }
    posthog.init(token, {
      api_host: host,
      defaults: "2026-08-30",
      capture_exceptions: true,
      logs: {
        serviceName: "tuanti-web",
        environment: import.meta.env.MODE,
      },
    });
    started = true;
  }
  if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
  posthog.logger.info("analytics enabled");
}

export default posthog;
