# WORD_RULES — how to add words (mandatory, never deviate)

## The one rule

**The same word in two different spellings is ONE word.** 捕まる and つかまる are the
same word: add ONE library entry (words key = the form written in the line, prefer the
kanji spelling as the canonical key), and cover every other written form through the
**heads mapping**: `heads["つかまった (捕まった)"] = [["捕まる", "つかまっ"]]`.
The second spelling "occurs" in the line via the head mapping — never as its own entry.

## Number words

Never add plain numbers or counters (the words for one, two, three, a hundred, a thousand, and their counting forms) …
They are excluded from the coverage audit (`NUM_WORD` filter in
`scratch/e03_coverage_audit.py`).

**Exception — number words that are unique lexical combinations stay in:**
二度と (never again), 十分 (enough), 一緒 (together), 三日月 (crescent moon),
一途 (single-minded), 千々 (to pieces). The test: does the number fuse into a word
whose meaning is not just counting? If you can replace the number and keep the sense,
it's a counter — leave it out.

## The mandatory pipeline (every episode, every batch)

1. **Dedupe**: `python tools/word_dedupe.py` (dry run) then `--apply`. Finds kana
   words that duplicate kanji entries (matched by declared reading, verified by
   gloss similarity) and collapses them — the kanji entry survives, head wirings
   remap. Genuine homophones (same reading, different meanings — e.g. the word
   for person vs the word for thing) are kept as separate entries.
2. **Coverage audit**: `scratch/e03_coverage_audit.py` (adapt episode paths) — every
   jiten-deck word appearing in a line must be a note in that line or already in the
   library. Result must be **0** (after filters: name fragments, sub-words of covered
   compounds, 1–2-kana grammar debris, number words).
3. **Spelling-variant scan**: `scratch/e03_variant_scan.py` — must report 0 pairs
   (pre-existing backlog: 11 pairs from the original corpus, needs store migration,
   Dmitry's decision — do not add new ones to this list).
4. **Both languages verified** before any audio push — Japanese AND English gates
   (see AUDIO.md). One language verified is not shipped.
5. **Audio pipeline**: synth (JA: VOICEVOX speedScale 0.9; EN: kokoro, join ALL
   chunks) → opus 24k voip → **gain-match** (JA peak −1.0 dB, EN peak −4.0 dB, with
   agate — raw TTS is ~6–12 dB quieter than the original packs) → **tighten** (slice
   to speech, zero lead/trail silence, fades on cuts) → durations into the index.
   Scripts: `scratch/e03_audio_final.py`, `scratch/e03_tighten.py`, `scratch/e03_gain.py`.

## The forbidden mistakes (all shipped in E3 on 2026-12-06/07, all fixed, none may recur)

1. Quiet recordings (raw TTS ~6–12 dB too quiet)
2. White crispy noise at clip ends (ungated amplified noise floor)
3. Cut-off mid-sentence voiceovers (−40 dB over-trim without fades)
4. Prolonged pauses between readings (built-in TTS silence not sliced)
5. Loudness mismatch JA vs EN vs original packs
6. A jiten word in a line without a note (外国)
7. The same word added twice in two spellings (捕まる/つかまる)
8. Plain number words added as vocabulary (一つ, 三つ)

## Verification habit

After every fix: measure, don't guess — volumedetect / ebur128 / silencedetect /
spectrograms — and compare against the ORIGINAL packs (`j00000`-era files), which are
the loudness and slicing reference Dmitry's ear is calibrated to. The November batch
had the same silence defect as raw TTS — it is NOT a valid loudness reference.
