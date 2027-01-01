import { useEffect, useRef, useState } from "react";
import { Icon, Panda } from "./Art";
import posthog from "./posthog";
import { useContext } from "react";
import { useTicket, Session } from "./session";
import { type Log, stamp } from "./events";
import { speak, stopAudio } from "../packages/voice";
import { stages, history, goal, marked, round, tips, waveSize } from "./rounds";
import "./rain.css";
const contours = [
  "M4 9H56",
  "M4 30Q29 27 56 5",
  "M4 15Q25 55 56 5",
  "M4 4L56 33",
  "M27 18H33",
];
function Shape({ tone }: { tone: number }) {
  return (
    <>
      <svg viewBox="0 0 60 40" aria-hidden>
        <path
          d={contours[tone - 1]}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
      {tone === 5 ? "·" : tone}
    </>
  );
}
type Phase =
  "ready" | "playing" | "live" | "retry" | "win" | "error" | "finish";
export function Rain({ events, record }: Log) {
  const [index, select] = useState<number | null>(null);
  const [calm, slow] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  if (index !== null)
    return (
      <Arena
        {...{ events, record, calm, slow }}
        stage={index}
        leave={() => select(null)}
      />
    );
  return (
    <section className="panel stage">
      <small>GAME 01 • HSK 1</small>
      <h2>Rain of Sounds</h2>
      <div className="guide">
        <Panda />
        <p>
          Before words, your ears! <strong>mā</strong> can mean mum.{" "}
          <strong>mǎ</strong> can mean horse. Same syllable, different tune.
          Hear the difference and everything gets easier!
        </p>
      </div>
      <div className="list">
        {stages.map(({ name }, i) => {
          const s = history(events, i);
          const locked = i > 0 && !history(events, i - 1).clears;
          return (
            <button
              key={name}
              disabled={locked}
              className={locked ? "" : s.clears ? "" : "primary"}
              onClick={() => select(i)}
            >
              {i + 1}. {name}
              <span>
                {locked
                  ? "Locked"
                  : s.solved
                    ? `${s.solved} / ${goal}`
                    : s.clears
                      ? `Replay · ${s.clears} cleared`
                      : "~5 min"}
              </span>
              <Icon name={locked ? "lock" : s.clears ? "check" : "play"} />
            </button>
          );
        })}
      </div>
      <Calm {...{ calm, slow }} />
    </section>
  );
}
type Speed = { calm: boolean; slow: (v: boolean) => void };
function Calm({ calm, slow }: Speed) {
  return (
    <label>
      <input
        type="checkbox"
        checked={calm}
        onChange={(e) => slow(e.target.checked)}
      />{" "}
      Calm mode · no clock or motion
    </label>
  );
}
function Arena({
  events,
  record,
  calm,
  slow,
  stage,
  leave,
}: Log & Speed & { stage: number; leave: () => void }) {
  const stats = history(events, stage);
  const [r, set] = useState(() => round(stage, stats));
  const award = useTicket(1, stage, r.answer);
  const session = useContext(Session);
  useEffect(() => {
    session?.track("level", 1, stage + 1);
  }, [stage]);
  const [phase, update] = useState<Phase>("ready");
  const [misses, miss] = useState(0);
  const [message, say] = useState("");
  const timer = useRef<number>(0);
  const start = useRef(0);
  const answered = useRef(true);
  const reduced = misses >= 2;
  const done = phase === "win" || phase === "finish";
  const tone = Number(r.answer.at(-1));
  const choices = reduced
    ? r.group.filter(
        (s) =>
          s === r.answer ||
          s === r.group[(r.group.indexOf(r.answer) + 1) % r.group.length],
      )
    : r.group;
  const guided = r.hint || reduced || done;
  const clue =
    stage === 0
      ? tips[tone - 1]
      : stages[stage].tips[
          Math.min(
            4,
            stages[stage].groups.findIndex((g) =>
              g.split(" ").includes(r.answer),
            ),
          )
        ];
  async function listen(current = r, wrong = false, slower = reduced) {
    answered.current = true;
    update(wrong ? "retry" : "playing");
    const result = await speak(current.answer, slower, current.voice);
    if (result === "cancelled") return;
    if (result === "failed") {
      update("error");
      return;
    }
    start.current = performance.now();
    answered.current = false;
    update("live");
  }
  function choose(sound: string) {
    if (phase !== "live" || answered.current) return;
    answered.current = true;
    const correct = sound === r.answer;
    award(stage === 0 ? sound.slice(-1) : sound);
    if (!correct) session?.track("mistake", 1, stage + 1);
    const bonus = !calm && !misses && performance.now() - start.current < 3500;
    const event = {
      ...stamp(),
      kind: "catch" as const,
      stage,
      sound: r.answer,
      result: !correct
        ? ("miss" as const)
        : bonus
          ? ("spark" as const)
          : ("hit" as const),
    };
    record(event);
    if (!correct) {
      miss(misses + 1);
      say(`${marked(r.answer)} · ${clue}`);
      void listen(r, true, misses >= 1);
      return;
    }
    update("win");
    say(
      bonus ? "Quick catch! +1 star" : misses ? "You found it!" : "Caught it!",
    );
    const next = history([...events, event], stage);
    if (!next.solved)
      posthog.capture("rain_stage_completed", {
        stage: stage + 1,
        calm_mode: calm,
      });
    timer.current = window.setTimeout(
      () => {
        if (!next.solved) {
          update("finish");
          return;
        }
        const upcoming = round(stage, next);
        set(upcoming);
        miss(0);
        say("");
        void listen(upcoming, false, false);
      },
      next.solved % waveSize === 0 ? 1350 : 850,
    );
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      stopAudio();
    },
    [],
  );
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return;
      const sound =
        stage === 0
          ? choices.find((s) => s.endsWith(e.key))
          : choices[Number(e.key) - 1];
      if (sound && /^[1-5]$/.test(e.key)) choose(sound);
      if (
        e.key.toLowerCase() === "r" &&
        ["ready", "live", "error"].includes(phase)
      )
        void listen();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (phase === "finish")
    return (
      <section className="panel narrow">
        <div className="champ">
          <Panda />
        </div>
        <small>STAGE {stage + 1} COMPLETE</small>
        <h2>{goal} sounds caught!</h2>
        <p>
          {stats.sparks} stars to date ·{" "}
          {stages[stage + 1] ? "Next stage unlocked." : "All stages cleared."}
        </p>
        <button className="primary" onClick={leave}>
          See stages <Icon name="next" />
        </button>
      </section>
    );
  const count = phase === "win" && !stats.solved ? goal : stats.solved;
  return (
    <section className="panel arena">
      <div className="hud">
        <button className="bare" onClick={leave}>
          <Icon name="grid" />
          Stages
        </button>
        <b>{stages[stage].name}</b>
        <span>
          <Icon name="star" />
          {stats.sparks}
        </span>
      </div>
      <progress max={goal} value={count} aria-label="Sounds caught" />
      <div className="readout">
        <span>Wave {r.wave + 1} / 5</span>
        <span>{stats.streak} in a row</span>
        <span>
          {count} / {goal}
        </span>
      </div>
      <div className="guide" aria-live="polite">
        <Panda cheer={stats.hits.length} />
        <p>
          {phase === "error"
            ? "Couldn’t play that clip. Tap to retry."
            : message ||
              (r.hint || stage !== 0 ? clue : stages[stage].tips[r.wave])}
        </p>
      </div>
      <div
        className={
          "field " +
          (calm ? "still " : "") +
          (reduced ? "gentle " : "") +
          (phase === "win" ? "won" : "")
        }
      >
        <div className="soundbox">
          <strong aria-live="polite">
            {guided && phase !== "ready"
              ? marked(r.answer)
              : phase === "ready"
                ? "Ready?"
                : phase === "live"
                  ? "Catch it!"
                  : "Listen…"}
          </strong>
          <button
            className="small"
            onClick={() => void listen()}
            disabled={!["ready", "live", "error"].includes(phase)}
          >
            <Icon name="sound" />
            {phase === "ready"
              ? "Start"
              : phase === "error"
                ? "Retry"
                : "Replay"}
          </button>
          {!calm && phase === "live" && !misses && (
            <div className="clock" aria-label="Speed bonus">
              <i />
            </div>
          )}
        </div>
        <div className={"targets n" + choices.length}>
          {choices.map((s, i) => {
            const t = Number(s.at(-1));
            return (
              <div className="float" key={s}>
                <button
                  disabled={phase !== "live"}
                  onClick={() => choose(s)}
                  className={
                    "drop t" +
                    (stage === 0 ? t : i + 1) +
                    (done && s === r.answer ? " caught" : "")
                  }
                  aria-label={stage === 0 ? `Tone ${t}` : marked(s)}
                >
                  {stage === 0 ? (
                    <Shape tone={t} />
                  ) : (
                    <>
                      <kbd>{i + 1}</kbd>
                      {marked(s)}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="controls">
        <Calm {...{ calm, slow }} />
        <span>
          Tap a drop or press 1–{stage === 0 ? r.group.length : choices.length}{" "}
          · R to replay
        </span>
      </div>
    </section>
  );
}
