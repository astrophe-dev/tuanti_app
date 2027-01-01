import { useEffect, useRef, useState } from "react";
import { Panda, Icon } from "../Art";
import { useContext } from "react";
import { Session, useTicket } from "../session";
import { deck } from "../Review";
import { stopAudio } from "../../packages/voice";
import { Listen } from "../Listen";
import { stamp, type Log } from "../events";
import {
  countries,
  digits,
  emptyProfile,
  phrases,
  type Profile,
} from "../profile";
import { intro, cases, guideIds, progress, shuffled, type Game } from "./cues";
import { Portrait, Skyline } from "./Illustration";
import "./night.css";

type Props = Log & { game: Game; review: () => void; trail: () => void };
type Card = ReturnType<typeof phrases>;
const personNames = ["Lin", "Sam", "Jo", "Ren", "Kim", "Lou"];
const word = (id: number) => deck[id - 1];
const text = (ids: number[]) => ids.map((n) => word(n).simplified).join("");
const reading = (ids: number[]) => ids.map((n) => word(n).pinyin).join(" ");
function Welcoming({
  game,
  start,
  step,
  runs,
}: {
  game: Game;
  start: (p: Profile) => void;
  step: number;
  runs: number;
}) {
  const [profile, set] = useState(emptyProfile);
  const label = step
    ? `Resume · ${step + 1}`
    : runs
      ? "Play again"
      : game === 2
        ? "Join the crew"
        : "Take the shift";
  return (
    <div className="nightEntry">
      <div className="cover">
        <Skyline scene={game === 2 ? 0 : 1} />
        <Portrait person={game === 2 ? 0 : 1} />
        <span className="venue">
          GROVE FM &nbsp; / &nbsp; {game === 2 ? "18:30" : "21:45"}
        </span>
      </div>
      <div className="copy">
        <small>HSK 1 &nbsp; / &nbsp; GAME 0{game}</small>
        <h2>{game === 2 ? "Introduce Yourself" : "The Guide"}</h2>
        {game === 2 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              start(profile);
            }}
          >
            <p>
              One rooftop show. A missing stagehand. Say hello, fix the lights
              and make a little noise.
            </p>
            <div className="bio">
              <label>
                Stage name
                <input
                  maxLength={18}
                  value={profile.alias}
                  onChange={(e) => set({ ...profile, alias: e.target.value })}
                  placeholder="Alex"
                  autoComplete="off"
                />
              </label>
              <label>
                Age
                <input
                  type="number"
                  inputMode="numeric"
                  min="10"
                  max="99"
                  step="1"
                  placeholder="23"
                  value={profile.age ?? ""}
                  onChange={(e) =>
                    set({
                      ...profile,
                      age: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </label>
              <label>
                Country for practice
                <select
                  value={profile.country ?? ""}
                  onChange={(e) =>
                    set({
                      ...profile,
                      country:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                >
                  <option value="">Use the sample · China</option>
                  {countries.map(([name], i) => (
                    <option key={name} value={i}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="muted">
              All optional. Use a character or yourself. Details stay in this
              scene, never in your save.
            </p>
            <button className="primary">
              {label} <Icon name="next" />
            </button>
          </form>
        ) : (
          <>
            <p>
              The show is over. Somehow, nobody left with the people they came
              with. Read each request and find the right guest in the crowd.
            </p>
            <div className="tip">
              <Panda />
              <p>
                Read the Chinese clue. Tap it for help, then pick one of three
                guests by their pass, not their face. Use 1–3 or tap. Try again
                if needed, then choose Continue to save.
              </p>
            </div>
            <button className="primary" onClick={() => start(emptyProfile)}>
              {label}
              <Icon name="next" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
function Pass({ card }: { card: Card }) {
  const [turn, set] = useState(false);
  return (
    <div className="pass">
      <small>BACKSTAGE &nbsp; / &nbsp; {card.alias}</small>
      <div>
        <b lang="zh-Hans">
          {text([221, 91])}
          {card.alias}
        </b>
        <span>
          {reading([221, 91])} {card.alias}
        </span>
      </div>
      <div>
        <b lang="zh-Hans">
          {text([221])}
          {card.years}
          {text([199])}
        </b>
        <span>
          {reading([221])} {card.ageReading} {reading([199])}
        </span>
      </div>
      <div>
        <b lang="zh-Hans">
          {text([221, 188])}
          {card.nationality}
        </b>
        <span>
          {reading([221, 188])} {card.reading}
        </span>
      </div>
      <Listen
        text={text([221]) + card.years + text([199])}
        clip={`lines/age-${card.age}.mp3`}
      />
      <Listen
        text={text([221, 188]) + card.nationality}
        clip={`lines/nat-${card.countryIndex}.mp3`}
      />
      <button className="bonus" onClick={() => set(!turn)} aria-pressed={turn}>
        <small>Personal bonus · flip</small>
        {turn ? (
          <span>
            {card.country} · {card.english}
            <br />
            {card.placeReading} · {card.reading}
          </span>
        ) : (
          <b lang="zh-Hans">
            {card.place} → {card.nationality}
          </b>
        )}
      </button>
    </div>
  );
}
function Recap({
  game,
  card,
  clean,
  length,
  again,
  review,
  trail,
}: {
  game: Game;
  card: Card;
  clean: number;
  length: number;
  again: () => void;
  review: () => void;
  trail: () => void;
}) {
  return (
    <div className="wrapup">
      <div className="copy">
        <small>GAME 0{game} &nbsp; / &nbsp; COMPLETE</small>
        <h2>{game === 2 ? "You’re on the list." : "Nobody left behind."}</h2>
        <p>
          {length} words encountered · {clean} first tries without help. New
          words are waiting in Review, after any due cards.
        </p>
        <div className="endLinks">
          <button className="primary" onClick={review}>
            <Icon name="book" /> Review
          </button>
          <button onClick={again}>Play again</button>
          <button onClick={trail}>Level map</button>
        </div>
      </div>
      {game === 2 ? (
        <Pass card={card} />
      ) : (
        <div className="cover">
          <Skyline scene={2} />
          <Portrait person={4} />
        </div>
      )}
    </div>
  );
}
function Sound({ id }: { id: number }) {
  const w = word(id);
  return <Listen text={w.simplified} sound={w.sound} clip={w.clip} />;
}
function Gloss({ id }: { id: number }) {
  const w = word(id);
  return (
    <div className="nightGloss">
      <div>
        <b lang="zh-Hans">{w.simplified}</b> <strong>{w.pinyin}</strong>
        <p>{w.english}</p>
      </div>
      <Sound id={id} />
    </div>
  );
}
function sentence(index: number, card: Card, solved: boolean) {
  const { id, before = [], after = [] } = intro[index];
  const start = id === 199 ? text([221]) + card.years : text(before);
  const ending = id === 91 ? card.alias : text(after);
  return (
    <div className="sentence" lang="zh-Hans">
      {start}
      <span className={solved ? "filled" : "gap"}>
        {solved ? word(id).simplified : "＿"}
      </span>
      {ending}
      {[128, 66].includes(id) ? "？" : ""}
    </div>
  );
}
function IntroArt({
  step,
  card,
  solved,
}: {
  step: number;
  card: Card;
  solved: boolean;
}) {
  const { id, code } = intro[step];
  return (
    <div className="stageArt">
      <Skyline />
      <span className="venue">
        GROVE FM &nbsp; / &nbsp; {code ? "LIGHT DESK" : "ROOFTOP"}
      </span>
      {code ? (
        <div className="rack">
          {code.map((n, i) => {
            const active = code.findIndex((v) => v === numberIndex(id));
            return (
              <div
                key={n}
                className={
                  i < active || (i === active && solved)
                    ? "lit"
                    : i === active
                      ? "current"
                      : ""
                }
              >
                <span>{n}</span>
                <i />
                <b>
                  {i === active && !solved
                    ? "NOW"
                    : String(i + 1).padStart(2, "0")}
                </b>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <Portrait person={step < 12 ? 0 : 3} />
          <div className="artCaption">
            {step < 12 ? "Lin · host" : "Ren · drummer"}
          </div>
        </>
      )}
      {id === 199 && <div className="tag">{card.age} years old</div>}
    </div>
  );
}
function numberIndex(id: number) {
  return digits.indexOf(id) + 1;
}

function Booth({
  step,
  card,
  game,
  advance,
  last,
}: {
  step: number;
  card: Card;
  game: Game;
  advance: (clean: boolean) => void;
  last: boolean;
}) {
  const isIntro = game === 2;
  const cue = intro[step];
  const request = cases[step];
  const id = isIntro ? cue.id : request.id;
  const [slots] = useState(() => shuffled(isIntro ? cue.options : [0, 1, 2]));
  useEffect(() => stopAudio, []);
  const [missing, setMissing] = useState<number[]>([]);
  const [found, solve] = useState(false);
  const [help, reveal] = useState(false);
  const sent = useRef(false);
  const target = isIntro ? id : 0;
  const session = useContext(Session);
  const award = useTicket(game, step, String(id));
  const scene = Math.floor(step / 9);
  const location = isIntro
    ? cue.code
      ? "Soundcheck"
      : step < 9
        ? "Guest list"
        : step < 15
          ? "Pass office"
          : "Backstage"
    : ["Departure lounge", "Photo gallery", "Screening room"][scene];
  const show = found || help || missing.length > 1;
  function next() {
    if (!found || sent.current) return;
    sent.current = true;
    advance(!missing.length && !help);
  }
  function choose(value: number) {
    if (found || missing.includes(value)) return;
    award(isIntro ? String(value) : request.roles[value]);
    if (value !== target) session?.track("mistake", game);
    if (value === target) solve(true);
    else setMissing([...missing, value]);
  }
  useEffect(() => {
    function hotkey(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const value = slots[Number(e.key) - 1];
      if (value !== undefined && /^[1-4]$/.test(e.key)) choose(value);
    }
    window.addEventListener("keydown", hotkey);
    return () => window.removeEventListener("keydown", hotkey);
  });
  const result = found
    ? isIntro
      ? cue.detail
      : request.note
    : missing.length
      ? isIntro
        ? `${word(missing.at(-1)!).simplified} · ${word(missing.at(-1)!).english}`
        : "Different pass. Try another guest."
      : "";
  const guideQuestion = guideIds.includes(id);
  return (
    <div className={"booth " + (isIntro ? "music" : "search")}>
      {isIntro ? (
        <IntroArt {...{ step, card, solved: found }} />
      ) : (
        <div className="crowd">
          <Skyline scene={scene} />
          <div className="people">
            {slots.map((option, k) => {
              const who = (step * 2 + k + scene) % 6;
              return (
                <button
                  key={option}
                  className={found && option === target ? "matched" : ""}
                  onClick={() => choose(option)}
                  disabled={found || missing.includes(option)}
                >
                  <Portrait person={who} />
                  <span>
                    <small>
                      {k + 1} / {personNames[who]}
                    </small>
                    {request.roles[option]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <section className="script">
        <small>
          {location} · {step + 1} / {isIntro ? intro.length : cases.length}
        </small>
        <progress
          value={step + Number(found)}
          max={isIntro ? intro.length : cases.length}
          aria-label="Scene progress"
        />
        {isIntro ? (
          <>
            <h3>{cue.line}</h3>
            {cue.code ? (
              <p className="channel">
                Channel <b>{numberIndex(id)}</b> / 10
              </p>
            ) : (
              sentence(step, card, found)
            )}
            <div className="tiles">
              {slots.map((n, i) => (
                <button
                  key={n}
                  onClick={() => choose(n)}
                  className={found && n === target ? "matched" : ""}
                  disabled={found || missing.includes(n)}
                >
                  <span>{i + 1}</span>
                  <b lang="zh-Hans">{word(n).simplified}</b>
                </button>
              ))}
            </div>
            {id === 199 && (
              <p className="readingLine">
                {word(221).pinyin} {card.ageReading}{" "}
                {found ? word(199).pinyin : "…"}
              </p>
            )}
          </>
        ) : (
          <>
            <h3>{request.line}</h3>
            {[0, 1, 2, 3, 4, 8, 13, 18, 22, 23, 24, 25].includes(step) && (
              <div className="tip grammar">
                <Panda />
                <p>
                  {
                    (
                      {
                        0: "我的 means “my”. Put the person who owns something before 的, then the relationship.",
                        1: "见到 means to meet or see someone. The person you’re looking for comes after the verb.",
                        2: "了 marks the event here. 吗 turns the statement into a yes-or-no question.",
                        3: "Brother terms distinguish age. Look for 弟弟 for a younger brother, 哥哥 for an older one.",
                        4: "朋友 means friend. 男朋友 and 女朋友 usually mean a romantic partner.",
                        8: "家 can mean home or family. The ride is a clue to which meaning fits.",
                        13: "孩子 can refer to one child or several. The situation tells you how many.",
                        18: "Titles like 女士 or 先生 follow the family name in Chinese.",
                        22: "人 means person. A number normally needs a measure word before a person.",
                        23: "住 describes living or staying somewhere. Look for a place, not a job.",
                        24: "见 is the action of seeing or meeting. Look for a meeting, not an object.",
                        25: "好看 can describe something that looks good or a film worth watching.",
                      } as Record<number, string>
                    )[step]
                  }
                </p>
              </div>
            )}
            <div className="question" lang="zh-Hans">
              {guideQuestion && text([146, 88, 29, 221, 30])}
              <button onClick={() => reveal(true)} disabled={show}>
                {word(id).simplified}
              </button>
              {guideQuestion && text([108, 115]) + "？"}
            </div>
          </>
        )}
        {!isIntro && guideQuestion && (
          <Listen
            text={text([146, 88, 29, 221, 30, id, 108, 115]) + "？"}
            clip={`lines/guide-${id}.mp3`}
          />
        )}
        {isIntro &&
          found &&
          id !== 91 &&
          id !== 199 &&
          !!(cue.before?.length || cue.after?.length) && (
            <Listen
              text={
                text([...(cue.before ?? []), id, ...(cue.after ?? [])]) +
                ([128, 66].includes(id) ? "？" : "")
              }
              clip={`lines/intro-${id}.mp3`}
            />
          )}
        <div className="response" aria-live="polite">
          {result && <p>{result}</p>}
          {show ? (
            <Gloss id={id} />
          ) : (
            <button className="peek" onClick={() => reveal(true)}>
              Show the word & reading
            </button>
          )}
        </div>
        {found ? (
          <button className="primary onward" onClick={next}>
            {last
              ? isIntro
                ? "Make my pass"
                : "Finish the shift"
              : "Continue"}{" "}
            <Icon name="next" />
          </button>
        ) : (
          <p className="muted">
            {isIntro ? "Choose a tile" : "Pick a guest"} · keys 1–{slots.length}
          </p>
        )}
      </section>
    </div>
  );
}

export default function Night({ game, events, record, review, trail }: Props) {
  const [mode, set] = useState<"welcome" | "play" | "pass" | "end">("welcome");
  const [profile, save] = useState(emptyProfile);
  const card = phrases(profile, deck);
  const stats = progress(events, game);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [mode, stats.turn]);
  const pending = useRef(true);
  function advance(clean: boolean) {
    const last = stats.step === stats.length - 1;
    // Do not mark a complete run until all three personal lines have been assembled.
    if (last && game === 2 && mode === "play") {
      pending.current = clean;
      set("pass");
      return;
    }
    const item = (game === 2 ? intro : cases)[stats.step];
    record({
      ...stamp(),
      kind: "scene",
      game,
      turn: stats.turn + 1,
      word: item.id,
      clean,
    });
    if (last) set("end");
  }
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="night"
      aria-label={game === 2 ? "Introduce Yourself" : "The Guide"}
    >
      {mode === "welcome" ? (
        <Welcoming
          game={game}
          start={(p) => {
            save(p);
            set("play");
          }}
          {...stats}
        />
      ) : mode === "play" ? (
        <Booth
          key={stats.turn}
          step={stats.step}
          game={game}
          card={card}
          advance={advance}
          last={stats.step === stats.length - 1}
        />
      ) : mode === "pass" ? (
        <Finale card={card} finish={() => advance(pending.current)} />
      ) : (
        <Recap
          game={game}
          card={card}
          clean={stats.clean}
          length={stats.length}
          again={() => {
            save(emptyProfile);
            set("welcome");
          }}
          review={review}
          trail={trail}
        />
      )}
    </div>
  );
}
function Finale({ card, finish }: { card: Card; finish: () => void }) {
  const [line, change] = useState(0);
  const sentences = [
    {
      prompt: `My name is ${card.alias}.`,
      parts: [word(221).simplified, word(91).simplified, card.alias],
      reading: `${reading([221, 91])} ${card.alias}`,
    },
    {
      prompt: `I’m ${card.age} years old.`,
      parts: [word(221).simplified, card.years, word(199).simplified],
      reading: `${reading([221])} ${card.ageReading} ${reading([199])}`,
    },
    {
      prompt: `Nationality · ${card.english}`,
      parts: [
        word(221).simplified,
        word(188).simplified,
        card.place,
        word(170).simplified,
      ],
      reading: `${reading([221, 188])} ${card.reading}`,
    },
  ];
  return (
    <div className="nightEntry">
      <Pass card={card} />
      <Arrange
        key={line}
        {...sentences[line]}
        line={line}
        next={() => (line === 2 ? finish() : change(line + 1))}
      />
    </div>
  );
}
function Arrange({
  parts,
  prompt,
  reading,
  line,
  next,
}: {
  parts: string[];
  prompt: string;
  reading: string;
  line: number;
  next: () => void;
}) {
  const [rack] = useState(() => {
    const list = shuffled(parts);
    if (list.join("") === parts.join("")) list.push(list.shift()!);
    return list;
  });
  const [used, pick] = useState<number[]>([]);
  const [wrong, warn] = useState(false);
  const complete = used.length === parts.length;
  return (
    <section className="script">
      <small>Mic check · {line + 1} / 3</small>
      <h3>{prompt}</h3>
      <p>Build your introduction in order. Use the pass if you get stuck.</p>
      <div className="sentence" lang="zh-Hans">
        {used.map((i) => rack[i]).join("")}
        {!complete && "＿"}
      </div>
      <div className="tiles">
        {rack.map((piece, i) => (
          <button
            lang="zh-Hans"
            key={i}
            disabled={used.includes(i)}
            onClick={() => {
              const correct = piece === parts[used.length];
              warn(!correct);
              if (correct) pick([...used, i]);
            }}
          >
            {piece}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {complete ? reading : wrong ? "Check the next word on your pass." : ""}
      </p>
      {complete && (
        <button className="primary onward" onClick={next}>
          {line === 2 ? "Finish" : "Next line"}
          <Icon name="next" />
        </button>
      )}
    </section>
  );
}
