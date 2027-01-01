import { useState, useEffect } from "react";
import { deck } from "./Review";
import { strength, encounters } from "./reviewLogic";
import type { Entry } from "./events";
import { stopAudio, pronounce } from "../packages/voice";
import { useDeviceVoice } from "./Listen";
import "./wall.css";
import Zoom from "./Zoom";
const sizes = [300, 200, 500, 1000, 1600, 1800, 5600];
export function Progress({ events }: { events: Entry[] }) {
  const [pick, set] = useState(0);
  const local = useDeviceVoice();
  const [error, warn] = useState(false);
  useEffect(() => stopAudio, []);
  const encountered = encounters(events);
  const values = deck.map((w) => strength(events, w.id));
  const known = values.filter((x) => x >= 2).length;
  const word = deck[pick];
  function show(i: number) {
    set(i);
    warn(false);
    stopAudio();
    const w = deck[i];
    if (w.sound || w.clip || local)
      void pronounce(w).then((r) => warn(r === "failed"));
  }
  return (
    <section className="panel wall">
      <small>PROGRESS MAP</small>
      <h2>Your word grove</h2>
      <p>
        Two remembered reviews turn a word green. Pinch, scroll or tap + to
        reveal characters. Shift + wheel scrolls the grid.
      </p>
      {encountered.size > 0 && (
        <p>{encountered.size} encountered in play · pale mint before recall</p>
      )}
      <button
        className="selected"
        disabled={!word.sound && !word.clip && !local}
        onClick={() => show(pick)}
      >
        <strong lang="zh-Hans">{word.simplified}</strong>
        <span>
          {word.pinyin} · {word.english}
          <br />
          <small>
            {error
              ? "Retry audio"
              : word.sound
                ? "Tap to listen"
                : word.clip
                  ? "Tap to listen · synthetic"
                  : local
                    ? "Synthetic voice · device only"
                    : "Reading only · no local Mandarin voice"}
          </small>
        </span>
      </button>
      <div className="browse">
        <button
          className="small"
          disabled={!pick}
          onClick={() => show(pick - 1)}
        >
          Previous
        </button>
        <b>{pick + 1} / 300</b>
        <button
          className="small"
          disabled={pick === 299}
          onClick={() => show(pick + 1)}
        >
          Next
        </button>
      </div>
      {sizes.map((size, i) => (
        <article key={i}>
          <div className="readout">
            <b>
              HSK {i === 6 ? "7–9" : i + 1} · {size.toLocaleString("en")} words
            </b>
            <span>
              {i
                ? "0% known · Coming soon"
                : `${known} / 300 · ${+(known / 3).toFixed(1)}% known`}
            </span>
          </div>
          {i ? (
            <svg
              role="img"
              aria-label={`${size} future words`}
              viewBox={`0 0 1000 ${size / 10}`}
            >
              <defs>
                <pattern
                  id={"s" + i}
                  width="10"
                  height="10"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="8" height="8" rx="1.6" fill="#c8d1c8" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#s${i})`} />
            </svg>
          ) : (
            <Zoom>
              <div className="pixels">
                {values.map((v, n) => (
                  <button
                    key={n}
                    title={deck[n].simplified}
                    aria-label={`${deck[n].simplified}, ${v} recall points`}
                    tabIndex={pick === n ? 0 : -1}
                    aria-pressed={pick === n}
                    data-known={v >= 3}
                    lang="zh-Hans"
                    onClick={() => show(n)}
                    style={{
                      background: [
                        encountered.has(n + 1) ? "#9bdec3" : "#dbe2c9",
                        "#a0d988",
                        "#48af66",
                        "#107359",
                      ][Math.min(3, v)],
                    }}
                  >
                    {deck[n].simplified}
                  </button>
                ))}
              </div>
            </Zoom>
          )}
        </article>
      ))}
    </section>
  );
}
