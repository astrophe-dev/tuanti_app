import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
// Ogg serial numbers, comments and CRCs can differ even when all speech is identical.
// Compare the Opus payload, never the container name or its file checksum.
export function speechFingerprint(path: string) {
  const bytes = readFileSync(path);
  const hash = createHash("sha256");
  let offset = 0,
    packets = 0;
  while (offset < bytes.length) {
    if (
      bytes.toString("ascii", offset, offset + 4) !== "OggS" ||
      offset + 27 > bytes.length
    )
      throw Error("Invalid Ogg: " + path);
    const segments = bytes[offset + 26];
    let start = offset + 27 + segments;
    for (let i = 0; i < segments; i++) {
      const size = bytes[offset + 27 + i];
      if (size === undefined || start + size > bytes.length)
        throw Error("Truncated audio: " + path);
      if (packets >= 2) hash.update(bytes.subarray(start, start + size));
      start += size;
      if (size < 255) packets++;
    }
    offset = start;
  }
  if (packets <= 2) throw Error("Empty recording: " + path);
  return hash.digest("hex");
}
export function distinctRecordings(ids: Iterable<string>) {
  const seen = new Map<string, string>();
  for (const voice of [1, 2])
    for (const id of ids) {
      const label = `${voice}/${id}`;
      const hash = speechFingerprint(`public/audio/${label}.opus`);
      const previous = seen.get(hash);
      if (previous) throw Error(`Repeated speech: ${previous} and ${label}`);
      seen.set(hash, label);
    }
}
