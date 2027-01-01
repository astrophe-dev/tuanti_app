import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { filename } from "../packages/voice/files.ts";
export function speechFingerprint(path: string) {
  const data = readFileSync(path);
  const wav = path.endsWith(".wav");
  const header = data.toString("ascii", 0, 4);
  if (
    data.length < 500 ||
    (wav
      ? header !== "RIFF" || data.toString("ascii", 8, 12) !== "WAVE"
      : !header.startsWith("ID3") && data[0] !== 255)
  )
    throw Error(`Invalid voice asset ${path}`);
  let offset = 0;
  if (wav) offset = data.indexOf("data") + 8;
  else if (header.startsWith("ID3"))
    offset = 10 + data.subarray(6, 10).reduce((v, n) => 128 * v + n, 0);
  if (offset < 0 || offset > data.length - 200)
    throw Error("Invalid media header");
  return createHash("sha256").update(data.subarray(offset)).digest("hex");
}
export function distinctRecordings(ids: Iterable<string>) {
  const seen = new Set<string>();
  for (const voice of [1, 2])
    for (const id of ids) {
      if (/^[ln]u[1-4]$/.test(id))
        throw Error("Repeated speech in 5961: " + id);
      const fingerprint = speechFingerprint(
        `content/voice/${voice}/${filename(id)}`,
      );
      if (seen.has(fingerprint)) throw Error("Repeated speech: " + id);
      seen.add(fingerprint);
    }
}
