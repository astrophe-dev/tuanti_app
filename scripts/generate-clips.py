"""Generate the synthetic word and sentence clips listed in a manifest.

Usage:
    pip install edge-tts
    node scripts/voice-clips.ts > clips.json
    python scripts/generate-clips.py clips.json

Output goes to content/voice/words and content/voice/lines. Existing files
larger than 1 kB are kept, so the script only fills gaps.
"""

import asyncio
import json
import os
import sys

VOICE = "zh-CN-XiaoxiaoNeural"
ROOT = "content/voice"


async def main(manifest_path: str) -> None:
    import edge_tts

    items = json.load(open(manifest_path, encoding="utf-8"))
    os.makedirs(f"{ROOT}/words", exist_ok=True)
    os.makedirs(f"{ROOT}/lines", exist_ok=True)
    sem = asyncio.Semaphore(4)
    failed: list[str] = []

    async def one(item: dict) -> None:
        out = f"{ROOT}/{item['file']}"
        if os.path.exists(out) and os.path.getsize(out) > 1000:
            return
        async with sem:
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(item["text"], VOICE).save(out)
                    if os.path.getsize(out) > 1000:
                        return
                except Exception:
                    await asyncio.sleep(1.5 * (attempt + 1))
            failed.append(item["file"])

    await asyncio.gather(*(one(item) for item in items))
    print(f"{len(items)} clips, failed: {failed}")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python scripts/generate-clips.py clips.json")
    asyncio.run(main(sys.argv[1]))
