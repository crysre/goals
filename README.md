# Goals

A personal goals list and monthly photo recap. The Next.js website and Android app share the React screens. The Android build bundles them with Vite and runs them in a local WebView with local data storage. Only the native updater needs internet access.

## Android

Transfer Goals.apk to your Android device and open it in Files. The app uses device-local IndexedDB. It does not sync with the website. Clearing app storage or uninstalling removes saved entries.

## Development

Run npm ci, then npm run dev for the web version. npm run build checks the Next.js production build.

For Android on Windows, install PowerShell 7, a JDK (tested with 25), Android SDK platform 36 and Build Tools 36.0.0. Set ANDROID_HOME and put the JDK bin directory on PATH. Run npm run android from the project root.

The first build generates a local signing key and password in .signing/. Back up this directory privately and never commit it. Keep the same key and increase the manifest version code for updates. A different key cannot update an existing installation.


## Backup and restore (1.1)

Open the circular arrow in the Goals header. Save backup writes a single unencrypted .goals file with all goals and every year's achievements and original stored photos. Store it privately outside app storage. Restore from file checks the metadata and photo checksums and shows counts before importing. Existing IDs are skipped, including edited items. If storage runs out, free space and retry. The two databases commit independently.


## Updates (1.2)

Install v1.2 manually over the existing app. On launch or return to the foreground, Goals checks the latest public GitHub release when the last successful check was at least 24 hours ago. For a manual check open Backup & Restore. GitHub receives normal network request metadata, not goals, photos or backups.

For future releases increment the Android version code and numeric version name. Publish a stable release tagged v followed by the version name, with a signed Goals.apk asset. The updater checks the GitHub SHA-256 digest, file size, app ID, version and signing certificate before asking Android to install. Approve installation from Goals when prompted. Keep the original signing key private.
