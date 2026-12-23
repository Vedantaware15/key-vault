# Key Vault — single-user prototype

A Tauri 2 + React desktop vault. Add a named API key under a built-in or custom provider, search the list, and copy or delete a key without revealing it on screen.

## Try the interface safely

Open the included Key-Vault-Preview.html in a browser for the dummy-only preview. To run it on localhost, install Node.js 22.12+ and run:

```sh
npm ci
npm run demo
```

Open the local address Vite prints. Enter `demo-local-test` to try adding a key. The preview accepts only built-in dummy values and resets on refresh. It never uses an OS credential store. If the clipboard is blocked in your browser, run the preview on the printed localhost address.

## Run the desktop prototype

Install the [Tauri desktop prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS, including Rust. On Windows that means the C++ build tools and WebView2. On Linux use a desktop session with a running, unlocked Secret Service provider such as GNOME Keyring. Then:

```sh
npm ci
npm test
npm run tauri dev
```

For a release binary without an installer, use `npm run tauri build -- --no-bundle`. An account and network service are not needed to use the app. Installer packaging is intentionally disabled until native verification.

## Native verification before using a real key

1. On the target device, save two different dummy values under one provider. Quit fully and reopen. Filter and copy each entry; paste into a temporary local editor to confirm the exact value. Clear the editor and clipboard afterward.
2. Confirm that the OS credential store holds the secrets, and that the app data directory contains only the ID, provider, and key name in the index. Do not put secrets in those names. Check that a locked or unavailable keyring fails without creating a plaintext file.
3. Remove an entry. Confirm that its credential is gone after restarting. Local removal does not revoke the credential at the provider.
4. Repeat on each OS you intend to support. Review clipboard history, cloud clipboard, and clipboard manager settings. This prototype does not exclude entries from clipboard history or clear them automatically.

**Status:** The frontend build and three logic tests passed in the cloud. A headless Chromium run verified save (dummy values), search, provider filtering, copy, removal, and the narrow layout against the standalone preview served on localhost. This is source, not a signed installer, and the native Rust build, real credential store, and restart persistence are not verified on the target platforms. Don't use real keys until you complete the native checks. No telemetry, cloud sync, auth, provider validation, or subscriptions.

The React add form passes the entered value to Rust. Saved values are never returned to the React list. The Rust layer uses the native keyring; there's no plaintext fallback. Someone who can access your running device under your account may be able to access secrets or clipboard data. The local credential store is not portable backup or encrypted sync.

UI components use the shadcn/ui Radix component patterns adapted to a custom visual theme; see [shadcn/ui](https://ui.shadcn.com/) and [Radix Primitives](https://www.radix-ui.com/primitives).

Visual reference for the monochrome revision: [Caelum design](https://github.com/Parth-Jadhav-2004/caelum/blob/dev/DESIGN.md). No artwork or UI code was copied.

Provider marks: [Lobe Icons](https://github.com/lobehub/lobe-icons), bundled locally as monochrome SVGs. See the license in src/assets/provider-logos.
