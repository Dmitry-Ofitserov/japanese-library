# Word audio production

The listening and review views use the recordings indexed in [data/audio/index.json](data/audio/index.json). Episode sentence playback uses the browser speech voice. See [Vocabulary rules](WORD_RULES.md) before generating audio for new entries.

## Produce a Japanese and English pair

1. Generate Japanese clips with VOICEVOX, voice 青山龍星, style ノーマル. Request the audio query, set `speedScale` to 0.9, and send it to synthesis with the other voice settings at their defaults.
2. Generate English clips with Kokoro, model `hexgrad/Kokoro-82M`, voice `am_michael`, speed 1.0. Concatenate all output chunks so longer glosses stay intact.
3. Encode both as mono Opus in Ogg, 48 kHz, 24 kbps, with the VoIP application profile.
4. Gain-match each clip against the original packs. The episode 3 processing used `highpass=f=70` and `agate=threshold=0.013:ratio=6:attack=8:release=120`, with peak targets of −1.0 dB for Japanese and −4.0 dB for English.
5. Trim built-in silence using the episode 3 reference settings of −45 dB, with about 40 ms of head padding, 60 ms of tail padding, and fades of 10 ms in and 20 ms out. Measure the final encoded duration before updating the index.

## Verify and publish

- Verify both languages against the original packs. The documented comparison tolerances are ±1.5 dB mean volume, ±2.0 dB peak, and ±0.15 seconds for equivalent clips. Listen for clipped speech, hiss, trailing silence, and inconsistent loudness. Check the transition between old and new recordings in a drill. The default recall pause between Japanese and English is intentional.
- Historical scripts under [scratch/](../scratch/) are partial references. `e03_audio_final.py` can overwrite Japanese packs and the audio index and skips the later gain and trim stages. `e03_en_verify.py` compares raw encoded English and checks loudness only. Use staged output when adapting these scripts.
- For a new standalone pair, append both files to `packs` and set `w[word] = [jaPackIndex, 0, jaDuration, enPackIndex, enDuration]` using seconds. Existing Japanese packs can use a nonzero offset. Increment the index version `v` as part of the change.
- The app revalidates the audio index with `cache: 'no-cache'` and includes the index version in its Cache Storage keys. Verify playback after reloading the published page. [Listening implementation](js/09-listening.js)
