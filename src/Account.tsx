import { useContext, useState, useEffect } from "react";
import { Session } from "./session";
import posthog from "./posthog";
import {
  adjectives,
  nouns,
  outfits,
  prices,
  type Rank,
  type ActionData,
  type Outfit,
} from "./player";
import panda from "./panda.svg?raw";
export function Mini({ outfit }: { outfit: Outfit }) {
  return (
    <div
      className={"mini outfit " + outfit}
      aria-label={"Panda · " + outfit}
      role="img"
    >
      <img
        alt=""
        src={
          "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(
            panda
              .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ')
              .replace(
                /(<g class="scarf">[\s\S]*?)#ff6b4a/,
                "$1" +
                  {
                    classic: "#ff6b4a",
                    jade: "#158b6f",
                    indigo: "#6551be",
                    amber: "#bf8111",
                    midnight: "#234261",
                  }[outfit],
              ),
          )
        }
      />
    </div>
  );
}
export function Consent() {
  const { profile, request, update } = useContext(Session)!;
  const [error, set] = useState(false);
  if (!profile.tracking)
    return <p>Optional analytics is not configured. No tracking.</p>;
  const choose = async (allow: boolean) => {
    set(false);
    if (!allow) update({ ...profile, consent: 0 });
    try {
      update(await request({ action: "consent", allow }));
    } catch {
      set(true);
    }
  };
  return (
    <div className="consent">
      <p>
        Share anonymous activity counts with PostHog EU? No names or voice.
        Change this anytime.
      </p>
      <button
        className="small"
        aria-pressed={profile.consent === 1}
        onClick={() => void choose(true)}
      >
        Allow
      </button>{" "}
      <button
        className="small"
        aria-pressed={profile.consent === 0}
        onClick={() => void choose(false)}
      >
        Decline
      </button>
      {error && <p role="alert">Couldn’t save this choice. Retry.</p>}
    </div>
  );
}
export default function Studio() {
  const { profile: p, request, update, track } = useContext(Session)!;
  const [rank, setRank] = useState<Rank[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [first, A] = useState(p.nickname?.split(" ")[0] ?? adjectives[0]);
  const [last, B] = useState(p.nickname?.split(" ")[1] ?? nouns[0]);
  const refresh = () =>
    request(undefined, true)
      .then(setRank)
      .catch(() => fail("Leaderboard unavailable. Please retry."));
  useEffect(() => {
    void refresh();
  }, [request]);
  async function act(a: ActionData) {
    setBusy(true);
    fail("");
    try {
      const fresh = await request(a);
      update(fresh);
      if (a.action === "buy") track("purchase");
      if (a.action === "wear")
        posthog.capture("outfit_equipped", { outfit: a.item });
      if (a.action === "profile") {
        if (!a.visible) posthog.capture("leaderboard_left");
        else if (!p.visible) posthog.capture("leaderboard_joined");
      }
      await refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel studio">
      <small>
        {p.points - p.spent} COINS · {p.points} EARNED
      </small>
      <h2>Panda Studio</h2>
      <p>
        Earn a coin for a first-try catch or correct case online. Purchases
        never reduce your rank.
      </p>
      <div className="collection">
        {outfits.options.map((item) => {
          const owned = p.items.includes(item);
          return (
            <button
              key={item}
              disabled={
                busy ||
                p.outfit === item ||
                (!owned && prices[item] > p.points - p.spent)
              }
              onClick={() => void act({ action: owned ? "wear" : "buy", item })}
            >
              <Mini outfit={item} />
              <b>{item}</b>
              {p.outfit === item
                ? "Wearing"
                : owned
                  ? "Wear"
                  : prices[item] + " coins"}
            </button>
          );
        })}
      </div>
      <h3>Leaderboard</h3>
      <p>Choose a nickname, not a real name. Only public players are listed.</p>
      <div className="choices">
        {[adjectives, nouns].map((list, i) => (
          <select
            aria-label={i ? "Animal or object" : "Adjective"}
            value={i ? last : first}
            key={i}
            onChange={(e) => (i ? B : A)(e.target.value)}
          >
            {list.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        ))}
        <button
          className="small"
          disabled={busy}
          onClick={() =>
            void act({
              action: "profile",
              visible: true,
              nickname: first + " " + last,
            })
          }
        >
          {p.visible ? "Update" : "Join"}
        </button>
        {!!p.visible && (
          <button
            className="small"
            disabled={busy}
            onClick={() =>
              void act({
                action: "profile",
                visible: false,
                nickname: p.nickname!,
              })
            }
          >
            Leave
          </button>
        )}
      </div>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="bare"
            onClick={() => {
              fail("");
              void refresh();
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {!rank.length && !error && <p>No public scores yet.</p>}
      {rank.map((r, i) => (
        <div className="rank" key={r.nickname}>
          <b>#{i + 1}</b>
          <Mini outfit={r.outfit} />
          <span>{r.nickname}</span>
          <b>{r.points}</b>
        </div>
      ))}
      <Consent />
    </section>
  );
}
