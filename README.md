# Goals

A personal goals list and monthly photo recap. The Next.js website and Android app share the React screens. The Android build bundles them with Vite and runs them in a local WebView without network permission.

## Android

Transfer Goals.apk to your Android device and open it in Files. The app uses device-local IndexedDB. It does not sync with the website. Clearing app storage or uninstalling removes saved entries.

## Development

Run npm ci, then npm run dev for the web version. npm run build checks the Next.js production build.

For Android on Windows, install PowerShell 7, a JDK (tested with 25), Android SDK platform 36 and Build Tools 36.0.0. Set ANDROID_HOME and put the JDK bin directory on PATH. Run npm run android from the project root.

The first build generates a local signing key and password in .signing/. Back up this directory privately and never commit it. Keep the same key and increase the manifest version code for updates. A different key cannot update an existing installation.


## Backup and restore (1.1)

Open the circular arrow in the Goals header. Save backup writes a single unencrypted .goals file with all goals and every year's achievements and original stored photos. Store it privately outside app storage. Restore from file checks the metadata and photo checksums and shows counts before importing. Existing IDs are skipped, including edited items. If storage runs out, free space and retry. The two databases commit independently.
