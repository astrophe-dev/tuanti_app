import { useState, useEffect } from "react";
import { useContext } from "react";
import { Provider, Session, type Requester } from "./session";
import type { Profile } from "./player";
import Studio, { Consent } from "./Account";
import Exam from "./Exam";
import { Icon, Panda, Valley } from "./Art";
import "./style.css";
const levels = ["1", "2", "3", "4", "5", "6", "7–9"];
const games = [
  "Rain of Sounds",
  "Introduce Yourself",
  "The Guide",
  "Resto-Shop",
  "Delivery",
  "Busy Day",
  "Switchboard",
  "Grand Festival",
];
type Page =
  | "home"
  | "levels"
  | "world"
  | "rain"
  | "review"
  | "progress"
  | "intro"
  | "studio"
  | "exam"
  | "shop"
  | "guide";
const routes = ["rain", "intro", "guide", "shop"] as const;
const Shop = lazy(() => import("./Shop"));
const Night = lazy(() => import("./night/Night"));
import { Rain } from "./Rain";
import { Review } from "./Review";
import { Progress } from "./Progress";
import { Journal } from "./store";
import type { Log } from "./events";
import { lazy, Suspense, type ReactNode } from "react";
function App({ account, ...log }: Log & { account?: ReactNode }) {
  const [page, go] = useState<Page>("home");
  const { profile, track } = useContext(Session)!;
  useEffect(() => {
    if (page === "review") track("review");
    if (page === "world") track("level", 0, 1);
    const index = routes.findIndex((p) => p === page);
    if (index >= 0) track("open_game", index + 1);
  }, [page, track]);
  const [info, setInfo] = useState("");
  const parent: Record<Page, Page> = {
    home: "home",
    levels: "home",
    world: "levels",
    rain: "world",
    intro: "world",
    guide: "world",
    shop: "world",
    studio: "home",
    exam: "world",
    review: "home",
    progress: "home",
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
  }, [page]);
  return (
    <>
      <Valley />
      <header>
        <button
          className="bare"
          onClick={() =>
            page === "home"
              ? setInfo(
                  "Play a game, review the words you have met, or open your progress map. Visit Studio to dress Tuántuan. The HSK 1 practice exam waits at the end of the bamboo trail.",
                )
              : go(parent[page])
          }
        >
          {page === "home" ? (
            <>
              <Icon name="leaf" /> Mandarin Arcade
            </>
          ) : (
            <>
              <Icon name="back" /> Back
            </>
          )}
        </button>
        <div className="wallet">
          <button
            className="small"
            onClick={() => go(page === "studio" ? "home" : "studio")}
          >
            <Icon name="star" />
            {profile.points - profile.spent} ·{" "}
            {page === "studio" ? "Home" : "Studio"}
          </button>
          {account}
        </div>
      </header>
      <main
        key={page}
        tabIndex={-1}
        className={page === "guide" ? "nightGuide" : page}
      >
        {page === "home" ? (
          <div className="lobby">
            <section>
              <h1>
                Tuan<em>ti</em>
              </h1>
              <p>Grow your Mandarin, one game at a time.</p>
              <nav>
                <button className="primary" onClick={() => go("levels")}>
                  <Icon name="play" />
                  Play
                </button>
                <button onClick={() => go("review")}>
                  <Icon name="book" />
                  Review
                </button>
                <button onClick={() => go("progress")}>
                  <Icon name="grid" />
                  Progress map
                </button>
              </nav>
            </section>
            <div className="islet">
              <div className="ground" />
              <div className={"outfit " + profile.outfit}>
                <Panda />
              </div>
              <i>✦</i>
              <i>✦</i>
            </div>
          </div>
        ) : page === "studio" ? (
          <Studio />
        ) : page === "exam" ? (
          <Exam />
        ) : page === "levels" ? (
          <section className="panel narrow">
            <small>PLAY</small>
            <h2>Choose your level</h2>
            <div className="list">
              {levels.map((l, i) => (
                <button
                  key={l}
                  disabled={i !== 0}
                  className={!i ? "primary" : ""}
                  onClick={() => go("world")}
                >
                  HSK {l} <span>{i ? "Coming soon" : "300 words"}</span>
                  <Icon name={i ? "lock" : "next"} />
                </button>
              ))}
            </div>
          </section>
        ) : page === "world" ? (
          <section className="panel">
            <small>HSK 1 • 8 GAMES</small>
            <h2>The bamboo trail</h2>
            <div className="trail">
              {games.map((game, i) => (
                <button
                  key={game}
                  disabled={i >= routes.length}
                  className={!i ? "primary" : ""}
                  onClick={() => go(routes[i])}
                >
                  <b>{i + 1}</b>
                  {game}
                  <Icon
                    name={
                      i === 0
                        ? "rain"
                        : i === 1
                          ? "user"
                          : i === 2 || i === 3
                            ? "next"
                            : "lock"
                    }
                  />
                </button>
              ))}
            </div>
            <div className="examEntry">
              <small>HSK 1 EXAM</small>
              <button onClick={() => go("exam")}>
                <Icon name="check" />
                Practice exam
                <span>40 questions · 35 min</span>
              </button>
            </div>
          </section>
        ) : page === "shop" ? (
          <Suspense fallback={<p>Opening the kitchen…</p>}>
            <Shop
              {...log}
              review={() => go("review")}
              exit={() => go("world")}
            />
          </Suspense>
        ) : page === "rain" ? (
          <Rain {...log} />
        ) : page === "intro" || page === "guide" ? (
          <Suspense
            fallback={<section className="panel">Opening the venue…</section>}
          >
            <Night
              key={page}
              {...log}
              game={page === "intro" ? 2 : 3}
              review={() => go("review")}
              trail={() => go("world")}
            />
          </Suspense>
        ) : page === "review" ? (
          <Review {...log} />
        ) : (
          <Progress events={log.events} />
        )}
      </main>
      {page === "home" && profile.tracking && profile.consent === null && (
        <Consent />
      )}
      {page === "home" && (
        <footer>
          <button
            className="bare"
            onClick={() =>
              setInfo(
                "Tuántuan by the Tuanti team. Mandarin syllables: 數位發展部, CNS11643 / dataset 5961, Open Government Data License 1.0, via carr-engineering. Community vocabulary, pending native review.",
              )
            }
          >
            Credits
          </button>
        </footer>
      )}
      {info && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => setInfo("")}
        >
          <p>{info}</p>
          <form method="dialog">
            <button>Close</button>
          </form>
        </dialog>
      )}
    </>
  );
}
export default function Arcade({
  owner,
  token,
  initial,
  request,
  account,
}: {
  owner: string;
  token: () => Promise<string | null>;
  initial: Profile;
  request: Requester;
  account: ReactNode;
}) {
  return (
    <Provider initial={initial} request={request}>
      <Journal owner={owner} token={token}>
        {(log) => <App {...log} account={account} />}
      </Journal>
    </Provider>
  );
}
