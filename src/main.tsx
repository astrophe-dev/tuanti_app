import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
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
  | "guide";
const routes = ["rain", "intro", "guide"] as const;
const Night = lazy(() => import("./night/Night"));
import { Rain } from "./Rain";
import { Review } from "./Review";
import { Progress } from "./Progress";
import { Journal } from "./store";
import type { Log } from "./events";
import { lazy, Suspense, type ReactNode } from "react";
function App({ account, ...log }: Log & { account?: ReactNode }) {
  const [page, go] = useState<Page>("home");
  const [info, setInfo] = useState("");
  const parent: Record<Page, Page> = {
    home: "home",
    levels: "home",
    world: "levels",
    rain: "world",
    intro: "world",
    guide: "world",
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
        <button className="bare" onClick={() => go(parent[page])}>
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
        {account ?? (
          <button
            className="small"
            onClick={() =>
              setInfo(
                "Sign-in isn’t configured. You can play as a guest. Your progress stays in this browser.",
              )
            }
          >
            <Icon name="user" /> Sign in
          </button>
        )}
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
                HSK <em>Grove</em>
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
              <Panda />
              <i>✦</i>
              <i>✦</i>
            </div>
          </div>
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
                          : i === 2
                            ? "next"
                            : "lock"
                    }
                  />
                </button>
              ))}
            </div>
          </section>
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
      {page === "home" && (
        <footer>
          <button
            className="bare"
            onClick={() =>
              setInfo(
                "Tuántuan by the HSK Grove team. Mandarin syllables: 數位發展部, CNS11643 / dataset 5961, Open Government Data License 1.0, via carr-engineering. Community vocabulary, pending native review.",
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
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const Account = lazy(() => import("./Account"));
createRoot(document.getElementById("root")!).render(
  key ? (
    <Suspense fallback={<main>Opening your grove…</main>}>
      <Account
        publishableKey={key}
        render={(log, account) => <App {...log} account={account} />}
      />
    </Suspense>
  ) : (
    <Journal owner="guest">{(log) => <App {...log} />}</Journal>
  ),
);
