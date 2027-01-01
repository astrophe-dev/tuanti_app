# HSK Grove — attribution and rights register

## Application and artwork

- HSK Journey contributors (2026), MIT, see `LICENSE`. Source reference: aminejebbar/hsk-journey, main and test/game. Reused and adapted `packages/srs`, IndexedDB transactions, single-channel audio player and content-validation rules. No lesson, remote workflow or mic required.
- Tuántuan: team-provided artwork, exact SVG from `Signature-html.zip` / `Signature.dc.html`. No exported vendor scripts, markup shell or fonts. Permission for project use from Dev A; no standalone redistribution licence supplied. Retain a record of team ownership before public launch.
- Landscape, icons, layout and motion choreography: original to this project. System fonts only, none redistributed. Motion guidance: Animated Explainer Skills, BusyBee3333 (2026), MIT. Used as methodology, no scaffold or implementation files included.
- Community HSK 1 transcription: Dev A's `hsk1-words.csv`, 300 rows. No independent licence attached to glosses or compilation. Local evaluation only until rights are documented or definitions replaced. Do not publish the current deck as-is.

## Audio

數位發展部 — CNS11643中文標準交換碼全字庫(簡稱全字庫), Voice data, [dataset 5961](https://data.gov.tw/dataset/5961), used under the [Open Government Data License 1.0](https://data.gov.tw/license). Selected unedited original MP3 / WAV recordings from Voice.zip, female.zip and male.zip, IDs normalised to explicit tone numbers. The 174 pairs under content/voice travel with the code and are emitted by Vite. The former Opus derivatives from carr-engineering are no longer required. No endorsement. Local OS Mandarin synthesis may be used on demand for unrecorded words and phrases outside tone training and exams. No cloud speech, no stitching, no redistribution of system voices.

- Rain of Sounds: 60 distinct syllable/tone IDs, each with both voices. No single-voice items. In the approved dataset both speakers have identical underlying audio for lu3/lv3 and nu3/nv3, confirmed against the original archive and the encoded payloads. The vowel quality is consistent with ü. Do not teach those recordings as lǔ or nǔ. Wave 4 of Sound-alikes now contrasts wǔ, yǔ, lǚ, nǚ. Genuine lǔ and nǔ remain unavailable; verify with a native speaker before restoring them. A separate ambiguity in the source (e4 and er4 in speaker 1) requires native review for 二; only er4 is used, never e4.
- Games 2 and 3: respectively 14/26 and 9/27 target words have two speakers. No whole-word recording: 不客气、对不起、高兴、没关系、没事、名字、你好、请问、认识、谢谢、再见、中国 (2); 爸爸、弟弟、儿子、哥哥、孩子、好看、家人、姐姐、妈妈、妹妹、男朋友、女儿、女朋友、女士、朋友、漂亮、先生、小朋友 (3). No human clips for composed sentences, personal names, country or nationality bonuses. Free-form aliases are never spoken. The English scenarios are original, not quoted translations. Country names matched against local ICU/CLDR display names; readings cross-checked with pypinyin 0.56 (MIT, verification only). The suffix 人 is word 170; personal phrases are assembled from the supplied words. Check full sentence prosody and country readings with a native speaker. Venue illustrations and cast are original project SVGs.
- Review: 137 single-character entries have two voices for the matched reading; 谁 uses shéi, not an additional recording for shuí. No one-voice entries. All 163 multi-character entries lack human clips. Run `corepack pnpm audio:report` for the exact list of IDs, characters and game clips.
- Resto-Shop: 24/44 words have two speakers. No whole-word clip for 包子、杯子、超市、东西、饭店、好吃、鸡蛋、饺子、面包、面条儿、米饭、牛奶、便宜、苹果、商店、书店、水果、一半、衣服、做饭. Orders use vocabulary tokens and numeric quantities, never synthetic recordings passed off as authentic. Dish illustrations are original SVG.
- Practice exam structure: [Chinese Test Service, Level 1](https://www.chinesetest.cn/HSK/1). Original independent vocabulary exercises only. No official question, illustration, dialogue or examination recording is redistributed.
- Excluded: audio-cmn including the derived word pack. CC BY-SA version and redistribution terms unconfirmed. Do not enable it or substitute another source without approval.

## Dependencies (exact resolution in pnpm-lock.yaml)

- React, React DOM — MIT, UI. ts-fsrs — MIT, spaced repetition. Zod — MIT, schemas. GSAP — [Standard no-charge licence](https://gsap.com/standard-license), not MIT, panda timeline only.
- @clerk/react (login) and @clerk/backend (session verification) — MIT; Clerk service terms apply separately. Wrangler and @cloudflare/workers-types — MIT OR Apache-2.0, Worker development and types.
- Vite (build), csv-parse (build-time content parser), Prettier (format), @types/node, @types/react and @types/react-dom — MIT. TypeScript — Apache-2.0.
- Before publishing, include the complete dependency notices for the final locked browser and Worker bundles, including transitive packages. Neither this register nor the application MIT licence grants rights to external art, data or media.
