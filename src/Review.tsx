import { useEffect, useState, useRef } from "react";
import { Icon } from "./Art";
import posthog from "./posthog";
import {
  batch,
  distractors,
  reviews,
  strength,
  type Word,
} from "./reviewLogic";
import { stamp, type Log } from "./events";
import { pronounce, stopAudio } from "../packages/voice";
import { useDeviceVoice } from "./Listen";
import "./review.css";
declare const __DECK__: Word[];
export const deck = __DECK__;
export function Review(log: Log) {
  const [run, set] = useState(0);
  return <Session key={run} {...log} more={() => set(run + 1)} />;
}
function Session({ events, record, more }: Log & { more: () => void }) {
  const [start] = useState(events);
  const [plan, load] = useState<Awaited<ReturnType<typeof batch>>>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    void batch(start, deck)
      .then(load)
      .catch(() => fail(true));
  }, [start]);
  if (!plan)
    return (
      <section className="panel">
        {failed
          ? "Could not load your schedule. Please reopen Review."
          : "Gathering cards…"}
      </section>
    );
  const queue = plan.queue.filter(
    (id) =>
      !reviews(events).some(
        (e) => e.word === id && !start.some((prev) => prev.id === e.id),
      ),
  );
  if (!queue.length)
    return (
      <section className="panel narrow">
        <small>REVIEW • HSK 1</small>
        <h2>{plan.queue.length ? "Batch complete!" : "All caught up"}</h2>
        <p>
          {plan.queue.length
            ? `${plan.queue.length} cards scheduled. Take a break or try another set.`
            : `Next review: ${new Date(plan.next).toLocaleString()}`}
        </p>
        <button className="primary more" onClick={more}>
          {plan.queue.length ? "Next batch" : "Check again"}
        </button>
      </section>
    );
  const word = deck[queue[0] - 1];
  return (
    <section className="panel narrow reviewCard">
      <small>HSK 1 • REVIEW</small>
      <div className="readout">
        <span>
          Card {plan.queue.length - queue.length + 1} of {plan.queue.length}
        </span>
        <span>{Math.min(plan.due, plan.queue.length)} due in this set</span>
      </div>
      <progress
        max={plan.queue.length}
        value={plan.queue.length - queue.length}
      />
      <Card
        key={word.id}
        {...{ events, record, word }}
        batchSize={plan.queue.length}
        last={queue.length === 1}
      />
    </section>
  );
}
function Card({
  events,
  record,
  word,
  batchSize,
  last,
}: Log & { word: Word; batchSize: number; last: boolean }) {
  const [options] = useState(() => distractors(word, deck));
  const [shown, reveal] = useState(false);
  const [sound, setSound] = useState<"ready" | "playing" | "heard" | "failed">(
    "ready",
  );
  const [wrong, miss] = useState(false);
  const locked = useRef(false);
  const local = useDeviceVoice();
  const level = strength(events, word.id);
  const find = level >= 2;
  const listening = find && level % 2 === 0 && !!word.sound;
  const turn = reviews(events).filter((e) => e.word === word.id).length + 1;
  useEffect(() => stopAudio, []);
  async function listen() {
    if (!word.sound && !local) return;
    setSound("playing");
    const result = await pronounce(word);
    if (result !== "cancelled") setSound(result);
  }
  function flip() {
    reveal(true);
    if (!listening && sound !== "playing") void listen();
  }
  function grade(rating: "again" | "hard" | "good" | "easy") {
    if (locked.current || !shown) return;
    locked.current = true;
    record({ ...stamp(), kind: "review", word: word.id, rating, turn });
    posthog.capture("review_card_graded", { rating });
    if (last)
      posthog.capture("review_batch_completed", { card_count: batchSize });
  }
  return (
    <>
      <div className="study">
        {!find || shown ? (
          <>
            <button
              className="hanzi"
              disabled={shown && !word.sound && !local}
              lang="zh-Hans"
              onClick={shown ? () => void listen() : flip}
            >
              {word.simplified}
            </button>
            {shown ? (
              <>
                <strong>{word.pinyin}</strong>
                <p>{word.english}</p>
                {find && (
                  <b>
                    {wrong
                      ? "Compare the sounds, then rate your recall."
                      : "You found it!"}
                  </b>
                )}
              </>
            ) : (
              <>
                {!level && (
                  <button
                    className="hint"
                    disabled={!word.sound && !local}
                    onClick={() => void listen()}
                  >
                    {word.pinyin}
                  </button>
                )}
                <p>Tap the characters to reveal</p>
              </>
            )}
          </>
        ) : (
          <>
            <h2>{listening ? "Which one did you hear?" : word.pinyin}</h2>
            <div className="answers">
              {options.map((w) => (
                <button
                  lang="zh-Hans"
                  key={w.id}
                  disabled={listening && sound !== "heard"}
                  onClick={() => {
                    miss(w.id !== word.id);
                    flip();
                  }}
                >
                  {w.simplified}
                </button>
              ))}
            </div>
          </>
        )}
        {!word.sound && local && <small>Synthetic voice · device only</small>}
        {word.sound || local ? (
          <button
            className="small"
            onClick={() => void listen()}
            disabled={sound === "playing"}
          >
            <Icon name="sound" />
            {sound === "playing"
              ? "Playing…"
              : sound === "failed"
                ? "Retry audio"
                : sound === "heard"
                  ? "Replay"
                  : "Listen"}
          </button>
        ) : (
          <small>Reading only · no local Mandarin voice</small>
        )}
        {sound === "failed" && listening && !shown && (
          <button className="bare" onClick={flip}>
            Reveal instead
          </button>
        )}
      </div>
      <div className="grades">
        {(["again", "hard", "good", "easy"] as const).map((g, i) => (
          <button
            className={"t" + (i + 1)}
            key={g}
            disabled={!shown}
            onClick={() => grade(g)}
          >
            {g}
          </button>
        ))}
      </div>
    </>
  );
}
