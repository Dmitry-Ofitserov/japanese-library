# Anime Sentence Library

Study Japanese using timestamped anime dialogue. The built-in library contains JoJo's Bizarre Adventure Part 1 episodes 1–3, the opening, and a 3,000-kanji notebook. Use the timestamps to follow along with an episode in a separate player. The Lines tab plays individual sentences through the browser's Japanese speech voice.

## Run locally

Do not open `index.html` directly from File Explorer. The app fetches its data files, and browsers block those requests from a `file://` page. Serve the folder over localhost instead:

Run these commands from the workspace root in PowerShell.

```powershell
cd app
py -m http.server 8000
```

Open <http://localhost:8000>. Use the same hostname and port to keep the same browser progress. If prompted to sign in, choose **Continue on this device only** to keep a local test separate from your synced account. A Japanese system voice is needed for sentence playback. Git commands run from `app/` or via `git -C app`.

## Study flow

1. **Lines** shows timestamped dialogue, furigana, explanations, and translations. Mark lines learned to add their vocabulary to the learned-word library and update kanji progress.
2. **Words** shows vocabulary with meanings and example lines, plus dedicated views for loanwords and names. Listening drills use recorded Japanese and English clips where available and can fall back to browser speech.
3. **Kanji** tracks the notebook and characters encountered in learned lines. **Review** offers card sessions and grid reviews for blocks of 16 words or 25 kanji. The study day rolls over at 04:00 Moscow time.
4. **+ Episode** creates a personal episode. Add lines manually or import ASS, SSA, SRT, VTT, or plain text containing Japanese dialogue, then fill in readings, notes, and translations. Learned ticks are tied to line numbers, so reordering or deleting lines can shift the ticks onto different text.

## Code map

| Area | Entry points |
| --- | --- |
| Startup and routing | [index.html](index.html) loads classic scripts in order into a shared scope. [23-main.js](js/23-main.js) restores local state, loads the manifest, and starts routing and sync. [21-routing.js](js/21-routing.js) handles hash navigation. |
| Content and vocabulary | [data/index.json](data/index.json) registers the built-in groups. Group files contain the lines. [06-corpus.js](js/06-corpus.js) uses note headwords, [lemmas.json](data/lemmas.json), and [forms.json](data/forms.json) to resolve vocabulary. [08-words-names.js](js/08-words-names.js) derives the learned library. |
| Episode views | [05-lines.js](js/05-lines.js) renders dialogue and tracks learned ticks. [04-speech.js](js/04-speech.js) speaks it. [20-custom.js](js/20-custom.js) handles personal episodes and subtitle imports. |
| Review and reporting | [17-catalog-srs.js](js/17-catalog-srs.js) owns scheduling and review records. [18-review.js](js/18-review.js) runs card sessions. [19-word-reviews.js](js/19-word-reviews.js) runs grid reviews. [15-progress.js](js/15-progress.js) and [16-stats.js](js/16-stats.js) report progress. |
| Storage and audio | [22-db.js](js/22-db.js) handles Firebase sign-in and sync. [14-backup.js](js/14-backup.js) defines backup contents and restore behavior. [09-listening.js](js/09-listening.js) loads, caches, and plays indexed recordings. |

The browser stores local progress in localStorage. Signed-in sessions also use Firestore documents under `users/<uid>/` for progress, reviews, custom episodes, and supported settings. The audio cache uses the separate Cache Storage bucket `asl-audio`; playback also needs the app and audio index to load.

For publishing, see [Deployment](DEPLOY.md). To add built-in content, follow [Vocabulary rules](WORD_RULES.md) and [Audio production](AUDIO.md). The [archived export](../versions/README.md) and [scratch scripts](../scratch/) provide historical context.
