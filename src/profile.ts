import type { Word } from "./reviewLogic.ts";
// Names cross-checked with ICU region names and the local pypinyin dictionary.
// Keep the bonus outside the 300-card deck and outside the event journal.
export const countries = [
  ["Australia", "澳大利亚", "Àodàlìyà", "Australian"],
  ["Belgium", "比利时", "Bǐlìshí", "Belgian"],
  ["Brazil", "巴西", "Bāxī", "Brazilian"],
  ["Canada", "加拿大", "Jiānádà", "Canadian"],
  ["China", "中国", "Zhōngguó", "Chinese"],
  ["France", "法国", "Fǎguó", "French"],
  ["Germany", "德国", "Déguó", "German"],
  ["India", "印度", "Yìndù", "Indian"],
  ["Italy", "意大利", "Yìdàlì", "Italian"],
  ["Japan", "日本", "Rìběn", "Japanese"],
  ["Mexico", "墨西哥", "Mòxīgē", "Mexican"],
  ["Netherlands", "荷兰", "Hélán", "Dutch"],
  ["New Zealand", "新西兰", "Xīnxīlán", "New Zealander"],
  ["Portugal", "葡萄牙", "Pútáoyá", "Portuguese"],
  ["Singapore", "新加坡", "Xīnjiāpō", "Singaporean"],
  ["South Korea", "韩国", "Hánguó", "South Korean"],
  ["Spain", "西班牙", "Xībānyá", "Spanish"],
  ["Switzerland", "瑞士", "Ruìshì", "Swiss"],
  ["United Kingdom", "英国", "Yīngguó", "British"],
  ["United States", "美国", "Měiguó", "American"],
] as const;
export const digits = [254, 49, 173, 198, 223, 113, 160, 2, 95, 184];
export function years(age: number) {
  if (!Number.isInteger(age) || age < 10 || age > 99)
    throw Error("Choose an age between 10 and 99");
  const tens = Math.floor(age / 10),
    units = age % 10;
  return [
    ...(tens === 1 ? [] : [digits[tens - 1]]),
    184,
    ...(units ? [digits[units - 1]] : []),
  ];
}
export type Profile = {
  alias: string;
  age: number | null;
  country: number | null;
};
export const emptyProfile: Profile = { alias: "", age: null, country: null };
export function phrases(profile: Profile, deck: Word[]) {
  const pick = (i: number) => deck[i - 1];
  const country = countries[profile.country ?? 4];
  const age = years(profile.age ?? 23);
  const suffix = pick(170);
  const alias = profile.alias.trim() || "Alex";
  return {
    alias,
    age: profile.age ?? 23,
    countryIndex: profile.country ?? 4,
    years: age.map((n) => pick(n).simplified).join(""),
    ageReading: age.map((n) => pick(n).pinyin).join(" "),
    country: country[0],
    place: country[1],
    placeReading: country[2],
    nationality: country[1] + suffix.simplified,
    reading: country[2] + " " + suffix.pinyin,
    english: country[3],
  };
}
