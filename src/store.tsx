import { useState, useEffect, useRef, type ReactNode } from "react";
import { getAllEntries, KV_STORE, putRecord } from "./idb";
import { merge, EventSchema, type Log, type Entry } from "./events";
import { z } from "zod";
import posthog from "./posthog";
const page = z.strictObject({
  events: z.array(EventSchema).max(200),
  more: z.boolean(),
  after: z.int().nonnegative(),
});
export type Token = () => Promise<string | null>;
export function Journal({
  owner,
  token,
  children,
}: {
  owner: string;
  token?: Token;
  children: (log: Log) => ReactNode;
}) {
  const [events, set] = useState<Entry[] | null>(null);
  const [warning, warn] = useState("");
  const [syncError, status] = useState(false);
  const path = `${owner}/`;
  const channel = useRef<BroadcastChannel | null>(null);
  const credential = useRef(token);
  credential.current = token;
  useEffect(() => {
    let live = true;
    const receive = (e: MessageEvent) => {
      const valid = EventSchema.safeParse(e.data);
      if (valid.success) set((prev) => merge(prev ?? [], [valid.data]));
    };
    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("grove:" + owner);
      channel.current.onmessage = receive;
    }
    getAllEntries<Entry>(KV_STORE, path)
      .then((items) => {
        const local = items.map((row) => EventSchema.parse(row.value));
        if (live) set((prev) => merge(local, prev ?? []));
      })
      .catch(() => {
        if (live) {
          warn("Storage unavailable. This session may not be saved.");
          set([]);
        }
      });
    return () => {
      live = false;
      channel.current?.close();
    };
  }, [owner, path]);
  function record(event: Entry) {
    set((prev) => merge(prev ?? [], [event]));
    void putRecord(KV_STORE, event, path + event.id)
      .then(() => channel.current?.postMessage(event))
      .catch(() =>
        warn("Save failed. Keep this tab open and check browser storage."),
      );
  }
  const latest = useRef(events);
  latest.current = events;
  const ready = !!events && !!token;
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const { signal } = controller;
    let cursor = 0,
      busy = false,
      failing = false;
    const known = new Set<string>();
    async function api(route: string, body?: Entry[]) {
      const jwt = await credential.current?.();
      if (!jwt) throw Error("signed out");
      const response = await fetch("/api/progress" + route, {
        method: body ? "POST" : "GET",
        credentials: "omit",
        signal,
        headers: {
          Authorization: `Bearer ${jwt}`,
          "X-Profile": owner,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify({ events: body }) : undefined,
      });
      if (!response.ok) throw Error("sync unavailable");
      return response.json();
    }
    async function sync() {
      if (busy || signal.aborted) return;
      busy = true;
      let phase = "pull";
      try {
        let more = true;
        while (more) {
          const result = page.parse(await api("?after=" + cursor));
          const incoming = result.events.filter((e) => !known.has(e.id));
          await Promise.all(
            incoming.map((e) => putRecord(KV_STORE, e, path + e.id)),
          );
          if (signal.aborted) return;
          incoming.forEach((e) => known.add(e.id));
          if (incoming.length) set((prev) => merge(prev ?? [], incoming));
          cursor = result.after;
          more = result.more;
        }
        phase = "push";
        const pending = latest.current?.filter((e) => !known.has(e.id)) ?? [];
        for (let i = 0; i < pending.length; i += 40) {
          const group = pending.slice(i, i + 40);
          await api("", group);
          group.forEach((e) => known.add(e.id));
        }
        status(false);
        if (failing) posthog.logger.info("progress sync recovered");
        failing = false;
      } catch {
        if (!signal.aborted) {
          status(true);
          // Log once per outage, not on every retry.
          if (!failing) posthog.logger.warn("progress sync failed", { phase });
          failing = true;
        }
      } finally {
        busy = false;
      }
    }
    void sync();
    const clock = setInterval(sync, 15000);
    window.addEventListener("online", sync);
    window.addEventListener("focus", sync);
    return () => {
      controller.abort();
      clearInterval(clock);
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", sync);
    };
  }, [owner, path, ready]);
  return (
    <>
      {warning && <aside role="alert">{warning}</aside>}
      {syncError && (
        <aside role="status">Sync paused. Retrying automatically.</aside>
      )}
      {events ? children({ events, record }) : <main>Opening your grove…</main>}
    </>
  );
}
