# HSK Grove — game platform

Supersedes the chapter/lesson design. The English client is a collection of independent games. Choose a level, follow the HSK 1 trail, or open Review or the word wall independently. HSK 1 has 300 community words; 62 shared-grammar items span games 2–8. No vocabulary scores for ear training. No microphone, tracing, telemetry or artificial voice.

React + strict TypeScript and a Vite static build. Direct SVG animation, accessible native buttons, mobile layout and reduced motion from day one. Package boundaries: voice playback, pure FSRS scheduling, schema-validated content and progress, UI. Local-first IndexedDB. Clerk session identity scopes all D1 reads and writes; no server-side game decisions.

Games 2 and 3 live in one lazy-loaded venue module with scoped styles. A scene event carries a game number, an increasing turn, a deck ID and a first-try flag plus event identity and date. Replaying the same turn cannot inflate mastery. Encounters change the new-card priority and first-contact tint only; FSRS ratings are always learner actions. Optional character data exists only in the current game component, never the journal or API. The final introduction is committed only when all three lines are assembled. Reopening before that resumes at the last word with a fresh role.
