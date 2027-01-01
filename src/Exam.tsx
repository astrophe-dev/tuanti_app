import { useState, useContext, useEffect, useRef } from "react";
import posthog from "./posthog";
import { deck } from "./Review";
import { Session } from "./session";
import { speak, stopAudio } from "../packages/voice";
import { cuts, phaseAt, paper } from "./examLogic";
import type { Word } from "./reviewLogic";
const labels = ["Listening", "Answer transfer", "Reading", "Results"];
export default function Exam() {
  const { track } = useContext(Session)!;
  const [sheet, make] = useState(() => paper(deck));
  const [index, go] = useState(0);
  const [elapsed, time] = useState(0);
  const [start, begin] = useState(0);
  const [answers, save] = useState<Record<number, number>>({});
  const [heard, unlock] = useState<Record<number, boolean>>({});
  const [feedback, set] = useState("");
  const phase = phaseAt(elapsed);
  const q = sheet[index];
  const end = phase === 2 ? 39 : 19;
  const left = Math.max(0, (cuts[phase] ?? 0) - elapsed);
  const attempt = useRef({ start, phase, answers });
  attempt.current = { start, phase, answers };
  useEffect(
    () => () => {
      const { start, phase, answers } = attempt.current;
      if (start && phase < 3)
        posthog.capture("exam_abandoned", {
          section: labels[phase],
          answered_count: Object.keys(answers).length,
        });
    },
    [],
  );
  useEffect(() => {
    if (!start || phase === 3) return;
    const t = setInterval(
      () => time(Math.floor((Date.now() - start) / 1000)),
      500,
    );
    return () => clearInterval(t);
  }, [phase, start]);
  useEffect(() => {
    go(phase === 2 ? 20 : 0);
    if (phase === 3) track("exam_finish");
  }, [phase]);
  useEffect(() => {
    set("");
    return stopAudio;
  }, [index, phase]);
  function next() {
    const seconds = cuts[phase];
    begin(Date.now() - seconds * 1000);
    time(seconds);
  }
  const score = (from: number) =>
    sheet
      .slice(from, from + 20)
      .filter((x, i) => answers[from + i] === x.word.id).length;
  const label = (w: Word) =>
    [
      w.simplified,
      w.english,
      w.pinyin,
      w.simplified,
      w.english,
      w.simplified,
      w.pinyin,
      w.simplified,
    ][q.part];
  return (
    <section className="paper">
      <small>HSK 1 · Independent practice test</small>
      {!start ? (
        <>
          <h2>Mandarin proficiency</h2>
          <p>
            40 questions · 35 minutes. Listening (12 min), answer transfer (3
            min), reading (20 min). Four parts of five questions per section.
          </p>
          <p>
            This vocabulary practice paper uses verified word–recording matches,
            not official questions, dialogues or a certified score. Headphones
            recommended. Leaving the page ends the attempt.
          </p>
          <button
            onClick={() => {
              track("exam_start");
              begin(Date.now());
            }}
          >
            Begin test
          </button>
        </>
      ) : phase === 3 ? (
        <>
          <h2>Results · {score(0) + score(20)} / 40</h2>
          <p>
            Listening {score(0)}/20 · Reading {score(20)}/20
          </p>
          <h3>Corrections</h3>
          {sheet.map(({ word }, n) =>
            answers[n] === word.id ? null : (
              <p key={n}>
                {n + 1}.{" "}
                {answers[n]
                  ? `Your answer: ${deck[answers[n] - 1].simplified}`
                  : "Unanswered"}{" "}
                → <b>{word.simplified}</b> · {word.pinyin} · {word.english}
              </p>
            ),
          )}
          <button
            onClick={() => {
              make(paper(deck));
              go(0);
              save({});
              unlock({});
              begin(0);
              time(0);
            }}
          >
            New paper
          </button>
        </>
      ) : (
        <>
          <div className="readout">
            <b>
              {labels[phase]} · Part {(q.part % 4) + 1}
            </b>
            <time>
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </time>
          </div>
          <h3>Question {index + 1} of 40</h3>
          <p>
            {
              [
                "Match the sound to the character.",
                "Choose the meaning you heard.",
                "Identify the pinyin.",
                "Recognise the spoken character.",
                "Select the meaning.",
                "Choose the character for this meaning.",
                "Match the reading.",
                "Choose the written word.",
              ][q.part]
            }
          </p>
          {phase === 0 ? (
            <button
              disabled={feedback === "Playing…"}
              onClick={async () => {
                set("Playing…");
                const result = await speak(q.word.sound!, false, q.voice);
                if (result === "heard") {
                  unlock((prev) => ({ ...prev, [index]: true }));
                  set("");
                } else if (result === "failed") set("Playback failed · retry");
              }}
            >
              {feedback || (heard[index] ? "Replay" : "Play recording")}
            </button>
          ) : phase === 2 ? (
            <h2>
              {q.part === 5
                ? q.word.english
                : q.part === 7
                  ? q.word.pinyin
                  : q.word.simplified}
            </h2>
          ) : (
            <p>Check your answers. No further playback.</p>
          )}
          <div className="examOptions">
            {q.options.map((w, i) => (
              <button
                key={w.id}
                disabled={phase < 2 && !heard[index]}
                aria-pressed={answers[index] === w.id}
                onClick={() => save({ ...answers, [index]: w.id })}
              >
                {"ABCD"[i]} · {label(w)}
              </button>
            ))}
          </div>
          <div className="indexGrid">
            {Array.from(
              { length: 20 },
              (_, i) => i + (phase === 2 ? 20 : 0),
            ).map((n) => (
              <button
                aria-label={"Question " + (n + 1)}
                aria-current={n === index}
                aria-pressed={!!answers[n]}
                key={n}
                onClick={() => go(n)}
              >
                {n + 1}
              </button>
            ))}
          </div>
          {index < end ? (
            <button onClick={() => go(index + 1)}>Next</button>
          ) : (
            <button onClick={next}>
              {phase === 0
                ? "Transfer answers"
                : phase === 1
                  ? "Start reading"
                  : "Submit paper"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
