"""Install only approved recordings matching the pinned tree, without extracting arbitrary ZIP paths."""
import hashlib, subprocess, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cache = root / '.qa'
cache.mkdir(exist_ok=True)
repo = 'carr-engineering/shenzhen-mandarin-audio'
revision = 'd8e61157fff01222a4752fec1301d1ee3d48d01d'
index = cache / 'clips.tsv'
if not index.exists():
    result = subprocess.check_output(['gh','api',f'repos/{repo}/git/trees/{revision}?recursive=1','--jq','.tree[] | select(.path|startswith("mandarin_syllables_voice")) | [.path,.sha] | @tsv'])
    index.write_bytes(result)
entries = dict(line.split() for line in index.read_text().splitlines())
for num in (1, 2):
    name = f'mandarin-syllables-voice{num}-opus-48k.zip'
    if not (cache/name).exists():
        subprocess.run(['gh','release','download','-R',repo,'-p',name,'-D',str(cache)],check=True)
    dest = root / 'public' / 'audio' / str(num)
    dest.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(cache/name) as pack:
        count = 0
        for path, oid in entries.items():
            if not path.startswith(f'mandarin_syllables_voice{num}_opus_48k/') or not path.endswith('.opus'): continue
            data = pack.read(path)
            if not data.startswith(b'OggS') or hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest() != oid:
                raise ValueError(f'Unexpected audio: {path}')
            (dest / Path(path).name).write_bytes(data)
            count += 1
        if count != 1467: raise ValueError('Incomplete syllable set')
        print(f'Voice {num}: {count} pinned clips')
