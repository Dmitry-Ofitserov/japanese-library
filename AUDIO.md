# AUDIO — how word recordings are made (the only correct way)

This is the recipe that produced the November 2026 batch and is **machine-verified
identical** to it (see "Verification"). Do not improvise filters, gain or trimming —
every deviation was rejected by ear (loud/hissy, muffled "barrel", cut-off words).

## Engines

- Japanese: **VOICEVOX**, voice 青山龍星, style ノーマル. Engine installed via
  `winget install HiroshibaKazuyuki.VOICEVOX.CPU` (portable package under
  `%LOCALAPPDATA%\Microsoft\WinGet\Packages\HiroshibaKazuyuki.VOICEVOX.CPU_…\VOICEVOX\vv-engine`).
  Start: `run.exe --host 127.0.0.1 --port 50021 --no-use_gpu` (`--use_gpu` is a flag, no value).
- English: **kokoro** python package (`pip install kokoro soundfile`), voice
  `am_michael`, speed 1.0, model `hexgrad/Kokoro-82M` (cached in HF cache, works offline).
- ffmpeg: `%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe`.

## The chain (exactly this, nothing else)

1. **JA**: `POST /audio_query?text=<word>&speaker=<id>` → set **only** `speedScale = 0.9`
   (do NOT touch prePhonemeLength/postPhonemeLength/volumeScale) → `POST /synthesis` → wav.
2. **EN**: `KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")`, speak the English
   gloss, **join ALL chunks** (`np.concatenate([c[2] for c in pipe(...)]`) — chunks[0]
   alone truncates longer phrases.
3. **Encode both**: `ffmpeg -i wav -c:a libopus -b:a 24k -ac 1 -ar 48000 -application voip out.ogg`.
4. **Gain-match (mandatory)**: raw TTS is ~6–12 dB quieter than the original packs.
   Per clip, measure max volume and apply `highpass=f=70,
   agate=threshold=0.013:ratio=6:attack=8:release=120, volume=<target−max>dB` with
   targets: **Japanese peak −1.0 dB, English peak −4.0 dB** (the original packs'
   levels). Without the agate the amplified noise floor is audible ("white noise").
5. **Tighten (mandatory)**: the original packs are sliced to pure speech — ZERO lead and
   trail silence. Raw TTS output carries 0.15–0.6 s of built-in silence which makes new
   words lag behind the old ones in listening drills (this was the E3 "longer pauses"
   bug). Slice every clip: `silenceremove` at -45 dB keeping ~40 ms head / ~60 ms tail,
   plus 10 ms in / 20 ms out fades (bare cuts click). Update the durations in the index
   afterwards. Scripts: `scratch/e03_gain.py`, `scratch/e03_tighten.py`.
   (Do gain before tightening so the fade keeps its measured level; order in E3 was
   tighten→gain which also works — both were shipped.)
4. **Wire**: append the ja+en pair to `data/audio/index.json`:
   `packs += [jNNNNN.ogg, eNNNNN.ogg]`, `w[word] = [ja_idx, 0.0, ja_dur, en_idx, en_dur]`
   (durations = full file), bump `v`. Script pattern: `scratch/e03_audio_final.py`.

## Verification (run before shipping — BOTH languages, always)

Re-synthesize ~7 words that already have November recordings and compare against the
old files: mean volume within ±1.5 dB, peak within ±2.0 dB, duration identical
(±0.15 s). **Japanese: `scratch/e03_audio_final.py`** (auto-gates the batch),
**English: `scratch/e03_en_verify.py`**. Never ship one language without verifying
the other — both must pass. Then spot-check by ear: `scratch/e03-fetch/ab/ab.html`
(old vs new pairs, served locally).

## Delivery gotchas

- The app fetches `audio/index.json` with `cache:'no-cache'` (since 2026-12-06) —
  before that, GitHub Pages' 10-minute cache made every update invisible and caused
  the "still broken" loop. Never remove that flag.
- Pack cache keys carry a fingerprint of the index entries (`?fp=`), so bumping `v`
  makes devices re-download changed packs automatically.
- The ~0.7 s pause between the Japanese word and its English meaning in listening
  drills is the app's designed recall pause — not an audio defect.
- Subprocess calls that pass Japanese filenames/words must decode ffmpeg output as
  utf-8 with errors='replace' (Windows cp1252 crashes otherwise).

## Word addition policy

How to add vocabulary words (spellings, numbers, notes, verification) — see **WORD_RULES.md** in this folder. It is mandatory and supersedes any habit.
