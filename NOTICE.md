# HSK Grove — attribution and rights register

## Application and artwork

- HSK Journey contributors (2026), MIT, see `LICENSE`. Source reference: aminejebbar/hsk-journey, main and test/game. Reused and adapted `packages/srs`, IndexedDB transactions, single-channel audio player and content-validation rules. No lesson, remote workflow or mic required.
- Tuántuan: team-provided artwork, exact SVG from `Signature-html.zip` / `Signature.dc.html`. No exported vendor scripts, markup shell or fonts. Permission for project use from Dev A; no standalone redistribution licence supplied. Retain a record of team ownership before public launch.
- Landscape, icons, layout and motion choreography: original to this project. System fonts only, none redistributed. Motion guidance: Animated Explainer Skills, BusyBee3333 (2026), MIT. Used as methodology, no scaffold or implementation files included.
- Community HSK 1 transcription: Dev A's `hsk1-words.csv`, 300 rows. No independent licence attached to glosses or compilation. Local evaluation only until rights are documented or definitions replaced. Do not publish the current deck as-is.

## Audio

數位發展部 — CNS11643中文標準交換碼全字庫(簡稱全字庫), Voice data, [dataset 5961](https://data.gov.tw/dataset/5961), used under the [Open Government Data License 1.0](https://data.gov.tw/license). Encoded as 48 kbps Opus by carr-engineering/shenzhen-mandarin-audio, revision `d8e61157fff01222a4752fec1301d1ee3d48d01d`. Files copied without editing from the two Mandarin syllable packs. Original provider is not endorsing this game. Inventory and SHA checks: `scripts/audio.py`. Only the 176 selected pairs are emitted per build. No synthetic speech or added effects. No words made by stitching syllables.

- Rain of Sounds: 60 distinct syllable/tone IDs, each with both voices. No gaps or single-voice items.
- Review: 137 single-character entries have two voices for the matched reading; 谁 uses shéi, not an additional recording for shuí. No one-voice entries. All 163 multi-character entries are text only. Run `corepack pnpm audio:report` for the exact list of IDs, characters and game clips.
- Excluded: audio-cmn including the derived word pack. CC BY-SA version and redistribution terms unconfirmed. Do not enable it or substitute another source without approval.

## Dependencies (exact resolution in pnpm-lock.yaml)

- React, React DOM — MIT, UI. ts-fsrs — MIT, spaced repetition. Zod — MIT, schemas. GSAP — [Standard no-charge licence](https://gsap.com/standard-license), not MIT, panda timeline only.
- @clerk/react (login) and @clerk/backend (session verification) — MIT; Clerk service terms apply separately. Wrangler and @cloudflare/workers-types — MIT OR Apache-2.0, Worker development and types.
- Vite (build), csv-parse (build-time content parser), Prettier (format), @types/node, @types/react and @types/react-dom — MIT. TypeScript — Apache-2.0.
- Before publishing, include the complete dependency notices for the final locked browser and Worker bundles, including transitive packages. Neither this register nor the application MIT licence grants rights to external art, data or media.
