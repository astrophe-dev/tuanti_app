import { useState, useEffect, useContext, useRef } from "react";
import { Panda } from "./Art";
import posthog from "./posthog";
import { Portrait, Skyline } from "./night/Illustration";
import { deck } from "./Review";
import { Listen } from "./Listen";
import { stamp, type Log } from "./events";
import { Session, useTicket } from "./session";
import {
  shifts,
  tickets,
  basket,
  bill,
  serviceProgress,
  serviceAnswer,
} from "./service";
import "./shop.css";
const item = (id: number) => deck[Math.abs(id) - 1];
const title = (id: number) => item(id).simplified;
function Dish({ id }: { id: number }) {
  const drink = [17, 192, 151, 9].includes(id);
  return (
    <svg aria-hidden="true" viewBox="0 0 90 68" className="dish">
      <ellipse cx="45" cy="59" rx="34" ry="5" fill="#1d262b" opacity=".22" />
      {drink ? (
        <>
          <path
            d="M62 21Q87 19 75 40L62 44"
            fill="none"
            stroke="#d5c8ad"
            strokeWidth="6"
          />
          <path fill="#e5d9bb" d="M16 17H66L60 55Q40 63 22 55Z" />
          <ellipse cx="41" cy="18" rx="25" ry="8" fill="#fff8df" />
          <ellipse
            cx="41"
            cy="19"
            rx="21"
            ry="5"
            fill={
              id === 17
                ? "#9c582c"
                : id === 192
                  ? "#96d2e2"
                  : id === 151
                    ? "#fff"
                    : "#655349"
            }
          />
          <path d="M22 39H62" stroke="#25635b" strokeWidth="5" />
        </>
      ) : id === 159 ? (
        <>
          <path
            d="M44 20C8-1 11 59 36 57Q44 53 51 57C77 65 87-2 44 20"
            fill="#ce543b"
          />
          <path d="M44 20Q42 1 65 6Q61 18 44 20" fill="#537b57" />
          <path d="M27 31L31 25" stroke="#ffc6a1" strokeWidth="5" />
        </>
      ) : id === 259 ? (
        <path
          d="M29 7L7 22L19 37L26 31V59H64V31L71 37L83 22L61 7Q45 27 29 7"
          fill="#577998"
          stroke="#284453"
          strokeWidth="3"
        />
      ) : id === 190 ? (
        <>
          <path d="M21 9H66V58H21Z" fill="#237061" />
          <path
            d="M30 9V58M38 20H58M38 26H52"
            stroke="#f6d196"
            strokeWidth="3"
          />
        </>
      ) : (
        <>
          <ellipse cx="45" cy="36" rx="36" ry="17" fill="#9d6250" />
          {id === 84 ? (
            <>
              <ellipse cx="45" cy="31" rx="26" ry="16" fill="#fff" />
              <circle cx="45" cy="29" r="10" fill="#f4a522" />
            </>
          ) : id === 127 ? (
            <g stroke="#ffd478" strokeWidth="4" fill="none">
              {[25, 34, 43, 52, 61].map((x) => (
                <path key={x} d={`M${x} 40q-8-9 0-20t0-15`} />
              ))}
            </g>
          ) : id === 126 ? (
            <path
              d="M13 40Q16 6 51 11T73 40Z"
              fill="#ce853f"
              stroke="#fcd89d"
              strokeWidth="5"
            />
          ) : (
            [24, 45, 65].map((x, i) => (
              <g key={x} transform={`translate(${x},${i === 1 ? 23 : 29})`}>
                <path
                  fill={id === 16 ? "#619869" : "#f9e7c8"}
                  d={
                    id === 90
                      ? "M-17 6Q-1-20 17 6Q0 19-17 6"
                      : "M-14 10Q-20-5 0-13Q18-4 13 10Z"
                  }
                />
                <path d="M-6 1L0-7L6 1" stroke="#c69869" fill="none" />
              </g>
            ))
          )}
          <path
            d="M9 36Q45 47 81 36L64 55Q45 64 26 55Z"
            fill="#165761"
            stroke="#e0b880"
            strokeWidth="3"
          />
        </>
      )}
    </svg>
  );
}
function Ticket({
  id,
  onServe,
  time,
}: {
  id: number;
  onServe: (id: number, solve: (value: string) => void) => void;
  time: number;
}) {
  const solve = useTicket(4, id, String(id));
  const t = tickets[id];
  const [arrived] = useState(time);
  return (
    <button className="order" onClick={() => onServe(id, solve)}>
      <Portrait person={id % 6} />
      <span>
        <small>Seat {t.seat + 1} · Serve</small>
        {[...new Set(t.items)].map((n) => (
          <b lang="zh-Hans" key={n}>
            {n < 0 ? "½ " : ""}
            {title(n)}
            {t.items.filter((x) => x === n).length > 1 ? " ×2" : ""}
          </b>
        ))}
        <progress
          aria-label="Patience"
          value={Math.max(0, 24000 - time + arrived)}
          max={24000}
        />
      </span>
    </button>
  );
}
function Line({
  remaining,
  shift,
  serve,
  calm,
}: {
  remaining: number[];
  shift: number;
  serve: (id: number, bonus: number, clean: boolean) => void;
  calm: boolean;
}) {
  const config = shifts[shift];
  const session = useContext(Session);
  const [tray, plate] = useState<number[]>([]);
  const [pans, heat] = useState<Record<number, number>>({});
  const [time, tick] = useState(0);
  const [paused, pause] = useState(false);
  const [half, cut] = useState(false);
  const [message, say] = useState("The counter is yours.");
  const [lookup, show] = useState<number | null>(null);
  const [mistake, miss] = useState(false);
  const [cash, pay] = useState<number[]>([]);
  const [pending, set] = useState<{
    id: number;
    solve: (s: string) => void;
  } | null>(null);
  const [streak, combo] = useState(0);
  const arrivals = useRef(new Map<number, number>());
  for (const id of remaining.slice(0, shift ? 2 : 1))
    if (!arrivals.current.has(id)) arrivals.current.set(id, time);
  const locked = useRef(false);
  useEffect(() => {
    if (paused || lookup !== null || pending) return;
    const timer = setInterval(() => tick((v) => v + 125), 125);
    return () => clearInterval(timer);
  }, [paused, lookup, pending]);
  function add(n: number) {
    if (tray.length === 3) {
      say("Tray full. Tap an item to take it back.");
      return;
    }
    if (config.hot?.includes(n)) {
      const started = pans[n];
      if (started === undefined || (!calm && time - started > 10500)) {
        heat({ ...pans, [n]: time });
        say(
          started === undefined
            ? "On the stove. Plate it when ready."
            : "Fresh batch on the stove.",
        );
        return;
      }
      if (time - started < 1500) return;
      const next = { ...pans };
      delete next[n];
      heat(next);
    }
    plate([...tray, half ? -n : n]);
    cut(false);
    say("On the tray. Tap a guest to serve.");
  }
  function wrong(note: string) {
    miss(true);
    say(note);
    session?.track("mistake", 4, Math.min(shift + 1, 9));
  }
  function finish(id: number, solve: (value: string) => void) {
    if (locked.current) return;
    locked.current = true;
    const change = cash.reduce((a, b) => a + b, 0);
    if (change !== bill(id).change) {
      locked.current = false;
      wrong("Count the change again. Undo the last coin if needed.");
      return;
    }
    const waited = time - (arrivals.current.get(id) ?? time);
    const nextStreak = mistake || (!calm && waited >= 24000) ? 0 : streak + 1;
    const bonus = mistake
      ? 0
      : Math.min(
          5,
          (calm ? 2 : Math.max(0, 3 - Math.floor(waited / 8000))) *
            Math.max(1, nextStreak),
        );
    combo(nextStreak);
    solve(serviceAnswer(id, tray, change));
    serve(id, bonus, !mistake);
    set(null);
    pay([]);
    plate([]);
    cut(false);
    miss(false);
    say(`Served. +${bonus} tips · streak ${nextStreak}`);
    locked.current = false;
  }
  function deliver(id: number, solve: (value: string) => void) {
    if (pending || paused) return;
    if (basket(tray) !== basket(tickets[id].items)) {
      wrong("Check the guest, portion and quantity. Nothing was wasted.");
      return;
    }
    if (config.cash) {
      set({ id, solve });
      say("Count out the change.");
      return;
    }
    finish(id, solve);
  }
  const tender = pending && bill(pending.id);
  return (
    <>
      <div className="shiftbar">
        <b>{config.name}</b>
        <span>{3 - remaining.length} / 3 served</span>
        <button onClick={() => pause(!paused)}>
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
      {paused ? (
        <div className="lesson">
          <Panda />
          <p>{config.guide}</p>
        </div>
      ) : (
        <>
          <div className="guests" inert={!!pending}>
            <Skyline scene={shift % 3} />
            {remaining.slice(0, shift ? 2 : 1).map((id) => (
              <Ticket
                key={id}
                id={id}
                time={calm ? 0 : time}
                onServe={deliver}
              />
            ))}
          </div>
          <p className="callout" role="status">
            {message}
          </p>
          {pending && tender ? (
            <section className="till">
              <h3>Seat {tickets[pending.id].seat + 1} · Register</h3>
              <p>
                Bill ¥{tender.price} · Paid ¥{tender.paid} · Return ¥
                {cash.reduce((a, b) => a + b, 0)}
              </p>
              <div>
                {[1, 2, 5, 10, 20, 50].map((v) => (
                  <button
                    key={v}
                    onClick={() => pay([...cash, v])}
                    disabled={cash.length >= 50}
                  >
                    ¥{v}
                  </button>
                ))}
                <button
                  disabled={!cash.length}
                  onClick={() => pay(cash.slice(0, -1))}
                >
                  Undo
                </button>
                <button
                  className="confirm"
                  onClick={() => finish(pending.id, pending.solve)}
                >
                  Close bill
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="tray">
                <small>TRAY</small>
                {!tray.length && <span>Empty · 3 spaces</span>}
                {tray.map((n, i) => (
                  <button
                    key={i}
                    onClick={() => plate(tray.filter((_, j) => i !== j))}
                  >
                    {n < 0 ? "½ " : ""}
                    {title(n)} ×
                  </button>
                ))}
                {shift >= 6 && (
                  <button aria-pressed={half} onClick={() => cut(!half)}>
                    ½ Half
                  </button>
                )}
              </div>
              <div className="pantry">
                {config.menu.map((n) => {
                  const age = time - pans[n];
                  const state = Number.isNaN(age)
                    ? config.hot?.includes(n)
                      ? "Cook"
                      : "Plate"
                    : age < 1500
                      ? "Cooking"
                      : age > 10500 && !calm
                        ? "Reheat"
                        : "Ready";
                  return (
                    <button
                      key={n}
                      disabled={state === "Cooking"}
                      onClick={() => add(n)}
                      className={state === "Ready" ? "ready" : ""}
                    >
                      <Dish id={n} />
                      <b lang="zh-Hans">{title(n)}</b>
                      <small>{state}</small>
                      {state === "Cooking" && (
                        <progress max={1500} value={age} />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <div className="lexicon">
            {[...new Set([...config.vocab, ...config.menu])].map((id) => (
              <button
                aria-pressed={lookup === id}
                key={id}
                onClick={() => show(lookup === id ? null : id)}
              >
                {title(id)}
              </button>
            ))}
          </div>
          {lookup && (
            <div className="studyNote">
              <span>
                {item(lookup).pinyin} · {item(lookup).english}
              </span>
              <Listen text={title(lookup)} sound={item(lookup).sound} />
              <button onClick={() => show(null)}>Close</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
export default function Shop({
  events,
  record,
  review,
  exit,
}: Log & { review: () => void; exit: () => void }) {
  const state = serviceProgress(events);
  const [mode, set] = useState<"brief" | "play" | "end">("brief");
  const [calm, slow] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const { track } = useContext(Session)!;
  const config = shifts[state.shift];
  const score = events
    .filter(
      (e): e is Extract<typeof e, { kind: "service" }> =>
        e.kind === "service" &&
        e.turn > state.base - (mode === "end" ? tickets.length : 0),
    )
    .reduce((sum, e) => sum + e.bonus, 0);
  function serve(id: number, bonus: number, clean: boolean) {
    if (!state.remaining.includes(id)) return;
    record({
      ...stamp(),
      kind: "service",
      turn: state.base + id + 1,
      clean,
      bonus,
    });
    if (state.remaining.length === 1) {
      const last = state.shift === shifts.length - 1;
      set(last ? "end" : "brief");
      posthog.capture("service_shift_completed", {
        shift: state.shift + 1,
        relaxed_mode: calm,
      });
      if (last) track("complete", 4);
      window.scrollTo(0, 0);
    }
  }
  return (
    <section className="diner">
      <div className="shiftbar">
        <small>04 / Resto-Shop</small>
        <b>
          {mode === "end" ? 39 : state.served} of 39 · {score} tips
        </b>
      </div>
      {mode === "brief" ? (
        <>
          <div className="awning">
            <Skyline scene={state.shift % 3} />
            <h2>{config.name}</h2>
            <small>
              SHIFT {state.shift + 1} / {shifts.length}
            </small>
          </div>
          <div className="lesson">
            <Panda />
            <p>
              {config.guide} Tap a word below the counter to check it. Tips are
              for speed, not spendable coins.
            </p>
          </div>
          <div className="newMenu">
            {config.vocab.map((n) => (
              <div key={n}>
                <b>{title(n)}</b>
                <span>
                  {item(n).pinyin} · {item(n).english}
                </span>
                <Listen text={title(n)} sound={item(n).sound} />
              </div>
            ))}
          </div>
          <div className="shiftbar">
            <label>
              <input
                type="checkbox"
                checked={calm}
                onChange={(e) => slow(e.target.checked)}
              />{" "}
              Relaxed · no cooling
            </label>
            <button
              className="confirm"
              onClick={() => {
                set("play");
                track("level", 4, Math.min(state.shift + 1, 9));
              }}
            >
              Open counter
            </button>
          </div>
        </>
      ) : mode === "end" ? (
        <div className="closing">
          <h2>Last table served.</h2>
          <p>
            39 orders · {score} tips. The kitchen is closed. The words are yours
            to keep.
          </p>
          <button className="confirm" onClick={review}>
            Review
          </button>
          <button onClick={() => set("brief")}>Play again</button>
          <button onClick={exit}>Level map</button>
        </div>
      ) : (
        <Line
          key={state.shift}
          remaining={state.remaining}
          shift={state.shift}
          serve={serve}
          calm={calm}
        />
      )}
    </section>
  );
}
