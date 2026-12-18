# Deployment and progress transfer

## GitHub Pages

The `app/` directory is the Git repository for `Dmitry-Ofitserov/japanese-library`. Previous release checks use <https://dmitry-ofitserov.github.io/japanese-library/>. This checkout keeps the site at the repository root and tracks both the episode JSON and `data/audio/`. GitHub Pages can serve the static files directly.

- [00-config.js](js/00-config.js) sets `AUDIO_BASE` to `data/audio/`. Keep the audio index and its referenced files together when publishing changes.
- If recordings are moved to a separate host such as Cloudflare R2, point `AUDIO_BASE` at that directory with a trailing slash and configure the audio host to allow browser GET requests from the site origin.
- After publishing, load an episode, open Words, and verify a recording loads. For changed audio, follow the versioning and verification steps in [Audio production](AUDIO.md).

## Optional account sync

The app can run with browser-local progress. To provide sync, configure a Firebase web app in [00-config.js](js/00-config.js), enable Email/Password sign-in, and use Firestore. The adapter in [22-db.js](js/22-db.js) expects data under `users/<uid>/` and uses subcollections for learned lines, reviews, custom episodes, and settings. The Firebase project must enforce access to those paths for the matching signed-in user.

## Transfer progress

1. On the old origin, open **Options → Backup → Download backup**.
2. On the destination origin, download a backup of any progress you already have there. Open **Options → Backup → Restore from file…**, select the source backup, and review the import summary before confirming.
3. After restoring, check the episode ticks and the review state. If you want cloud sync, verify the restored data again on a second device signed in to the same account.

The JSON covers learned lines, timestamps, review records, custom episode definitions, and selected settings. The precise fields are defined in [14-backup.js](js/14-backup.js). Browser audio downloads and listening statistics are outside this backup.
