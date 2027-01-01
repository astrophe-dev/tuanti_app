import { writeFileSync, mkdirSync } from "node:fs";
mkdirSync(".qa", { recursive: true });
import { catalogue } from "./content.ts";
import { intro, guideIds } from "../src/night/cues.ts";
import { countries, years } from "../src/profile.ts";
const { deck, clips, sounds, wordClips, lineClips } = catalogue();
const text = (ids: number[]) =>
  ids.map((id) => deck[id - 1].simplified).join("");
const rows: string[][] = [];
for (const w of deck)
  if (!w.sound)
    rows.push([
      "Mot " + w.id + " · " + w.game,
      w.simplified,
      w.pinyin,
      "Pas de prise humaine ; clip synthétique embarqué (voix neuronale, généré hors ligne).",
      "Clip audio/" + w.clip,
    ]);
const sentences = new Set<string>();
for (const { id, before = [], after = [] } of intro)
  if (id !== 91 && (before.length || after.length))
    sentences.add(
      text([...before, id, ...after]) + ([128, 66].includes(id) ? "？" : ""),
    );
for (const id of guideIds)
  sentences.add(text([146, 88, 29, 221, 30, id, 108, 115]) + "？");
for (let n = 10; n <= 99; n++) sentences.add(text([221, ...years(n), 199]));
for (const [name, place, reading] of countries) {
  sentences.add(text([221, 188]) + place + text([170]));
  if (place !== "中国")
    rows.push([
      "Pays · " + name,
      place,
      reading,
      "Bonus sans prise dédiée",
      "Dans la phrase uniquement",
    ]);
  rows.push([
    "Nationalité",
    place + text([170]),
    reading + " " + deck[169].pinyin,
    "Bonus sans prise dédiée",
    "Dans la phrase uniquement",
  ]);
}
for (const sentence of sentences)
  rows.push([
    "Phrase",
    sentence,
    "—",
    "Aucune prise humaine ; clip synthétique embarqué (voix neuronale, généré hors ligne).",
    "Clip audio/lines/…mp3",
  ]);
rows.push(
  [
    "Phrase personnalisée",
    text([221, 91]) + "[alias]",
    "—",
    "L’alias est libre et peut être un nom.",
    "Lecture seule · confidentialité",
  ],
  [
    "Variante · 181",
    "谁",
    "shuí",
    "La carte utilise shéi.",
    "Lecture de la variante uniquement",
  ],
);
for (const syllable of ["lǔ", "nǔ"])
  rows.push([
    "Syllabe exclue",
    syllable,
    "—",
    "Doublon de la voyelle ü dans les deux voix.",
    "Retirée de Rain of Sounds",
  ]);
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tuanti · Audit audio</title><style>body{font:16px/1.55 system-ui;background:#f9f7ef;color:#193c37;margin:4vw}h1{font:clamp(28px,5vw,55px) Georgia}table{border-collapse:collapse;width:100%}th,td{padding:12px;text-align:left;border-bottom:1px solid #a8bcb0}th{background:#164941;color:white;position:sticky;top:0}td:nth-child(2){font-size:22px}input{font:inherit;padding:10px;margin:10px 0;width:min(85%,430px)}section{overflow:auto;max-height:69vh}tr:nth-child(even){background:#e8efe8}</style><h1>Tuanti · Registre audio</h1><p>Sur 300 mots : 137 à deux voix, 163 avec un clip synthétique embarqué. Les ${sounds.size} sons jouables de Rain ont deux prises. ${clips.size * 2} fichiers de syllabes, ${wordClips.length} clips de mots et ${lineClips.length} clips de phrases. Aucun son jouable de Rain n’est synthétisé ; les clips synthétiques sont libellés dans l’interface.</p><p>${sentences.size} phrases fixes ou paramétrées distinctes, plus le modèle à nom libre. Le tableau porte sur le chinois pédagogique, pas sur les consignes anglaises. Le contrôle technique ne remplace pas l’écoute native, notamment pour 二 (voix 1).</p><input aria-label="Filtrer" placeholder="Filtrer par mot, numéro, jeu ou motif"><output></output><section><table><thead><tr><th>Catégorie</th><th>Élément</th><th>Pinyin source</th><th>Pourquoi</th><th>Repli</th></tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((s) => "<td>" + esc(s) + "</td>").join("") + "</tr>").join("")}</tbody></table></section><script>const field=document.querySelector('input');function filter(){let i=0;for(const row of document.querySelectorAll('tbody tr')){row.hidden=!row.textContent.toLowerCase().includes(field.value.toLowerCase());if(!row.hidden)i++}document.querySelector('output').textContent=' '+i+' lignes'}field.oninput=filter;filter()</script></html>`;
writeFileSync(".qa/tuanti-audio.html", html);
console.log(rows.length, sentences.size);
