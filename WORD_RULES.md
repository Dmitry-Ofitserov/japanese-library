# Vocabulary rules

## Word identity

Keep one library entry per lexical word. For new entries, prefer the standard kanji spelling where appropriate. When a word already has a canonical key, keep that key so spelling updates preserve review history. Map alternative spellings and inflected forms to the canonical key through `heads` in [lemmas.json](data/lemmas.json). Each mapping can include the actual surface text from the line. Distinct words with the same reading keep separate entries.

Exclude plain numbers and ordinary counters from new vocabulary. Include lexicalized expressions whose meaning depends on the whole expression, such as “never again” and “crescent moon.”

Use the episode subdeck in Jiten as the source for episode vocabulary. Exclude direct English loanwords, proper names, and fragments that have no independent lexical meaning. Check the subtitle context when Jiten's reading or sense differs from the dialogue.

Run `node tools/audit-review-translations.mjs` from `app/` to flag shared short translations for manual review. Keep the approved short translations under `short` and explanations about usage under `usage` in `data/lemmas.json`.

## Before publishing a vocabulary batch

1. From the workspace root, run `python app/tools/word_dedupe.py` to review likely duplicates. The default is a dry run. The `--apply` option changes library mappings and audio metadata, so review the surviving keys first.
2. Adapt [the episode 3 coverage audit](../scratch/e03_coverage_audit.py) for the episode and its Jiten deck. Account for each flagged candidate as a note, an existing entry, or a legitimate exclusion. The script filters names, fragments, and plain numbers, and its output still needs review for contextual meaning.
3. Run `python scratch/e03_variant_scan.py` from the workspace root for spelling candidates. Review each pair by reading and meaning. The pass criterion is zero confirmed new duplicates. Shared readings can legitimately appear in the report.
4. Prepare and verify both languages before publishing new recordings. See [Audio production](AUDIO.md) for synthesis, loudness, trimming, and playback checks.

The legacy episode 3 coverage script compares the annotations against the series-wide Jiten deck and reports 17 candidates. The spelling scan reports three same-reading pairs, and the dedupe dry run proposes zero automatic collapses. These reports are triage inputs for the existing corpus.
