# Key Vault: product scope and Codex handoff

## Start here

I’m providing the latest `Key-Vault-Prototype.zip` alongside this file. Extract the ZIP and open that folder in a new Codex chat on Windows. Work from the existing source, not a rewrite. **The next milestone is a verified Windows desktop build and local credential-storage flow.** Read the included README and inspect the project before making changes.

## Product and design

Developers can generate an API key on a provider’s site, save it in the app under a recognizable name, and find and copy it later instead of digging through messages or creating another key. The app should work for one person, offline and without an account. It is a vault, not a CRM, and does not create or validate provider keys.

- Keep **Tauri 2 + React/TypeScript + Rust**. The current UI is React with JSX in parts; don’t migrate files to TypeScript merely for this milestone.
- Keep the approved **warm charcoal** palette, large fingerprint motif, monochrome logos, and visible keyboard focus. Do not revert to pure black.
- The built-in providers are OpenAI, Anthropic, OpenRouter, Hugging Face, and DeepSeek. Allow custom providers, multiple named keys per provider, search, masked display, copy, and removal.
- Desktop target: Windows first, then macOS and Linux. Cross-platform support does not mean accounts or device sync are required for the first release.

## What exists and what is verified

| Part | Status |
| --- | --- |
| `Key-Vault-Preview.html` | Standalone browser preview with fictional data. Accepts only built-in dummy values; changes reset on refresh. |
| React UI | Build and unit tests passed. Chromium checks covered provider filtering, keyboard search, masked entry, dummy-only save, clipboard copy, removal, narrow layout, and no outbound requests in the preview. |
| `src-tauri/` | Desktop source and native keyring calls are present. **The Rust/Tauri build, Windows Credential Manager behavior, and restart persistence have not been verified.** No signed installer exists. |
| Accounts, sync, subscription, expiry reminders | Not part of the current build. Do not start them in this milestone. |

The preview is not proof of native storage. In browser-only mode use `demo-local-test`, `demo-local-sandbox`, or `demo-local-staging`. A native test must go through the desktop executable, not the React demo.

## First milestone: Windows verification

1. Confirm the Windows prerequisites locally: compatible Node and Rust, Microsoft C++ Build Tools, and WebView2. Use the [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/#windows) and report what is missing rather than guessing.
2. From the extracted folder, run `npm ci`, `npm test`, and `npm run tauri dev`. Fix only blockers needed for this milestone. If possible, also verify `npm run tauri build -- --no-bundle` and launch the resulting local release binary. A build is not an installer.
3. Using **dummy values only**, create two differently named entries under one provider. Add one custom provider, search by label, and confirm that the correct copied values land in a local test editor. Quit the app completely, restart it, and repeat the copy test.
4. Confirm saves go to the intended Windows Credential Manager entries. Check the app data index and logs for the dummy values; they should contain no raw keys. Confirm the list command returns metadata only. If the credential store is unavailable or a save fails, show an error and never fall back to plaintext.
5. Remove one entry. Verify that its stored credential and its list entry are gone, and that the other entry still works after restarting. Removing a saved copy does not revoke a provider key. Clear the dummy values from the test editor and clipboard afterward.
6. Review Windows clipboard history and cloud clipboard behavior. The prototype does **not** currently promise to exclude keys from clipboard history. Do not claim the product is ready for real credentials until the native checks and this behavior are understood.

### Guardrails

- Do not use, request, log, upload, or commit real keys. No cloud service, accounts, sync, billing, provider API calls, telemetry, or background clipboard monitoring in this milestone.
- Keep the webview local and allow only the commands the vault needs. Rust owns storage and copy; React gets labels and provider data when listing entries, not saved secret values. The add form necessarily handles the newly pasted value briefly.
- Preserve unrelated edits. Don’t publish, deploy, push, or install global prerequisites without my approval. Keep design changes out unless needed for a usability or accessibility fix.
- Finish by listing changed files, commands run, checks that passed, and anything that remains unverified. Don’t infer Windows success from the browser preview.

## Complete product scope

### Who we are building for and why

Start with developers who create and reuse keys for several projects, environments or AI providers. The first use case came from a developer who saved keys in a private chat, then had to hunt through messages or create new keys. The product should replace that everyday workaround with a provider-organized vault that is faster to use and keeps credentials out of chat.

The difference is **fast retrieval for this specific job**, not “we invented password storage.” People already have password managers, provider dashboards, and team secret managers. A developer should choose this app because it gets them to the right key quickly without onboarding, accounts, or a complicated workspace setup. It is not a production deployment secret manager, a shared team vault, or an API provider console.

### User journeys and release gates

| Release | User can do | Gate before calling it ready |
| --- | --- | --- |
| Windows prototype | Open the app offline, save a named credential, close it, reopen it, and copy the right value. | Complete the native Windows checklist above; use fictional keys only until storage and clipboard behavior are understood. |
| Private local beta | Install the app, add several keys under a provider or a custom provider, search, edit labels, replace an old key, and remove a key. Optional expiry is a date the user enters, not live provider verification. | Verify clean installs, upgrades, restart persistence, error handling, keyboard navigation, and both successful and unavailable-keyring cases. Keep the offline core usable without an account. |
| Cross-platform local release | Use the same interaction on Windows, macOS, and a documented Linux desktop such as Ubuntu with Secret Service available. | Test WebView layout and clipboard behavior per OS, verify native credential permissions, validate signed packages/updates where applicable, and publish clear support limits. Check macOS signing and notarization before wider distribution. |
| Opt-in encrypted sync beta | Sign in on a second laptop, approve it or use a recovery method, and resume with the same keys. Work offline and sync changes when connectivity returns. | Review the design before real credentials. Test conflicting edits, deletion, offline changes, recovery after losing the old device, and revocation of future access. Never claim device removal can erase secrets already copied or downloaded. |
| Paid plan experiment | Keep the local vault usable for free without a per-key limit. Try two synced devices free and a higher device limit on Pro. | Only add billing once people actually want sync and return to the product. Enforce device limits server-side. Pricing and the exact device cap are hypotheses, not commitments. |

### Stack and architecture

- **Desktop shell:** Tauri 2 for the window, native integration, and distribution. Package and test each OS separately.
- **UI:** React 19 and Vite with the existing JSX and custom CSS. New typed UI modules can use TypeScript where useful. Continue the existing shadcn-inspired Radix pattern for dialogs, buttons, and inputs; do not reinitialize the project just to change the design library.
- **Vault core:** Rust for validated commands, credential-store integration, local indexing, and explicit copy/delete actions. Keep core behavior testable behind a storage interface so it can be reused by another UI or a future CLI. The current Rust dependency uses the OS credential store: Windows Credential Manager, macOS Keychain, and Linux Secret Service where supported. These paths are not interchangeable or automatically verified.
- **Local data:** Store saved values in the OS credential store. Store only non-secret entry metadata such as stable ID, provider, and label in the index. Never put credentials in labels, logs, crash reports, URL parameters, localStorage, or analytics. No plaintext fallback when the OS store is locked or missing. Keep recovery and error states explicit; a corrupt index should not be silently overwritten.
- **Later sync:** Candidate starting point is Supabase Auth + Postgres, not a deployed dependency. Separate sign-in from vault unlock. Encrypt on the client before sending anything; keep provider names and key labels out of server-visible payloads where practical. Store encrypted records, account/device mappings and version metadata; authorize rows per account. Work from a reviewed encryption and recovery design, not homemade cryptography. Synchronize changed records instead of requiring a fresh full vault on every action. Start with one managed backend and measure before adding infrastructure.
- **Boundaries:** Bundle the UI locally, use a restrictive content policy and narrow desktop command permissions, and keep the renderer from getting saved secrets for list/search. Avoid remote content, background clipboard monitoring, and automatic clipboard capture. A future shortcut may read only when the user explicitly invokes it and confirms the save. Leave environment injection, browser integration, team sharing, and provider integrations out until the basic vault proves useful.

### Quality bar and what impact means

- **Usability:** A first-time user can add two keys under one provider and retrieve the right one without a walkthrough. No labels or states that imply a key is validated by its provider. Make credentials masked by default and make copy feedback unmistakable.
- **Trust:** No raw key values in files outside the approved store, UI lists, or network requests. No unexpected telemetry or upload. Explain what the OS clipboard can retain and what happens on a lost or unavailable device.
- **Distribution:** Make installation and updating unsurprising, document supported environments and verification steps, and keep status honest if an OS is untested. Include a short dummy-key demo and clear security limitations in the release README.
- **Evidence of impact:** Start with five developers, including the first person who raised the problem. Ask them to use it in their usual workflow for a week. Compare time to find a named key with their normal workaround; ask whether they used it again on a different day and whether it replaced the chat or notes workaround. Gather feedback directly without collecting their labels, keys, or clipboard contents.
- **Decision after beta:** Improve retrieval and reliability before adding features. Separate installation failures, storage failures, missed retrievals, and lack of repeat use. If people never need it across devices, don’t build sync merely to justify a paid tier.

### How to work through the roadmap

Treat the release gates as sequential. Start with the native Windows verification checklist, report the result, and keep fixes focused. Do not implement accounts, sync, subscriptions, or the later roadmap in the first Codex pass. Preserve the approved UI and the existing browser preview, and do not publish or deploy the project without approval.
