# Changelog

All notable changes to SnapCtrl are documented here. Each release on
[GitHub Releases](https://github.com/NaturalDevCR/snap-ctrl/releases) also
carries auto-generated notes with the full commit list.

> **Convention**: version bumps and changelog entries go in the same PR. When you tag, you also document.

### Unreleased

- **Added**: Speakers without a saved name show the ID set with `snapclient --hostID`. SnapCtrl ignores IDs that look generated, such as MAC addresses and UUIDs. Turn off **Use speaker ID as name** in Application Settings to show hostnames instead.
- **Added**: An **Activity** view in Server Information shows recent changes, their previous and new values, and the device behind them. It appears only when the Snapcast server supports `Server.GetActivityLog`. With a passcode enabled, it also needs the new **Allow the activity log** permission.
- **Added**: **Identify this device** adds a name you choose to the changes made from this browser. It is off by default.
- **Fixed**: Saving a speaker's latency no longer saves its default name as a custom name.

### v0.13.1

- **Fixed**: SnapCtrl keeps the reverse proxy's address when you retry a connection. If an older version saved the site's address with an extra `:1780` and that address fails, SnapCtrl tries the site's WebSocket and saves the working address. Browser PINs, permissions, and preferences are preserved.
- **Fixed**: Previously working connections keep retrying after a server restart or an extended outage. A delayed close from a replaced WebSocket no longer interrupts the new connection.

### v0.13.0

- **Added**: The optional **Focus** interface. Pick a zone from a searchable list to see its source, volume, mute, and speaker controls. Phones show the list and detail on separate screens. The audio matrix and browser player have dedicated views.
- **Added**: Notes for zones and speakers, available directly in Focus and in the shared settings or speaker details. Notes are saved in the current browser and scoped to each Snapcast server and entity.

### v0.12.0

- **Changed**: Classic and Studio use the saved zone order by default. Choose **Playing first** in the Sort zones menu to prioritize active zones for the current session.
- **Added**: An optional **Audio matrix** in Classic and Studio. The matrix shows source-to-zone connections and lets you change a zone's source by dragging on desktop or using its source selector on any device.
- **Permissions**: The matrix is disabled by default. Enable **Allow the audio matrix** in Application Settings or in **Change Permissions** when passcode protection is enabled. The matrix uses the existing zone visibility and source selection permissions.

### v0.11.0

- **Changed**: Studio speaker controls now open in a dedicated dialog instead of expanding inside each zone card. The dialog appears as a bottom sheet on phones and a centered dialog on larger screens, with its own scrolling to keep zone cards compact.
- **Preserved**: Individual speaker volume, mute confirmation, volume linking, information and settings remain available, respecting device permissions and the selected language and palette.
- **Accessibility**: Keyboard focus stays inside the dialog and returns to its opener when closed, with a fallback to the speaker button if linking changes the card controls. Nested settings and confirmations appear above the speaker dialog and close independently.
- **Validation**: 202 tests, TypeScript checks, standard and Home Assistant builds, plus browser verification at 320, 390 and 1440px in English and Spanish.

### v0.10.0

- **Added**: Activity-prioritized zones in both Classic and Studio: playing, unmuted zones first; muted zones next; idle, unavailable and unknown-source zones last.
- **Changed**: Each activity block preserves the saved custom zone order, with the existing alphabetical fallback for zones without a saved position. The list updates as stream status or mute state changes, without modifying the saved order.
- **Preserved**: Manage zones keeps the stable manual order for editing. Hidden/empty-zone filtering and temporary browser-zone handling continue to work as before.

### v0.9.0

- **Added**: Optional **Studio** interface, enabled from the header or Settings → Interface. The existing interface remains the default and is labeled Classic. Each browser remembers its choice.
- **Added**: A compact, unified zone dashboard with source selection, direct volume and mute controls, expandable speaker controls, search by zone/source/speaker, playback filters, zone management and the existing advanced settings. On phones, collapsed Studio cards are about 160px tall; there is no hero banner or separate source/speaker navigation.
- **Added**: Four Studio palettes — **Midnight** (default), **Ocean**, **Aurora** and **Ember** — each with light and dark variants. Playing zones have a highlighted edge, tinted surface and animated equalizer; muted and unavailable zones have distinct icons and borders. Animations respect reduced-motion preferences.
- **Added**: **English / Español** language choices in Settings, with immediate, persistent translations in both interfaces, including dialogs, confirmations and accessibility labels. User-configured names are preserved. Source selectors display an explicit **Source / Origen** label.
- **Changed**: Every explicit mute action (zone, speaker, all zones and browser playback) requires confirmation in a styled, accessible app dialog. Cancel, Escape or a backdrop tap leaves audio unchanged. Unmuting remains immediate.
- **Changed**: Explicit source changes require the same designed confirmation flow, including the browser player and source changes saved from zone settings. Pending actions re-check the current server, target and permissions before applying a confirmed change.
- **Fixed**: Switching interfaces or resizing the window preserves one browser-player instance and its playback, avoiding unintended temporary-speaker deletion and the associated "Delete speaker: Internal error" notification.
- **Changed**: New Midnight audio-wave app icon, with dedicated favicon, Apple touch, standard PWA and maskable Android exports.
- **Fixed**: The Home Assistant Docker build's default release version matches the add-on version instead of downloading the old v0.3.3 package when no build override is supplied.
- **Validation**: 192 tests, TypeScript checks, standard and Home Assistant builds, plus browser verification with 17 zones at 320–1440px, both languages, all palettes, confirmation cancellation and repeated interface changes.

### v0.8.3

- **Fixed**: The volume −/+ buttons actually step by 1% now on installs that updated from before v0.8.2. The default changed in v0.8.2, but a value saved by an earlier version stayed in local storage and kept overriding it; that stored value is now migrated once on load.

### v0.8.2

- **Changed**: A zone card's source icon now tints to match the zone's own state (playing, idle, unavailable), so a grid of zones shows at a glance which one is active and on what, without reading text.
- **Changed**: Picking a different source now asks for confirmation first, naming the zone, its current source and the new one, before switching.
- **Changed**: The volume-summary row on a zone card is now labeled **Volume**, making clear it opens per-speaker volume control for that zone.
- **Changed**: Pinch and double-tap zoom are disabled app-wide. Accidental zoom was breaking touch navigation; this trades away zoom for anyone who relied on it.
- **Changed**: The volume −/+ buttons now move 1% per tap by default, instead of 5%.

### v0.8.1

- **Fixed**: Tab and Shift+Tab now stay inside the open dialog, sheet or prompt, including when one is stacked on another, and Tab returns to it if focus is lost.
- **Fixed**: Slider fills line up with the thumb near 0 and 100.
- **Fixed**: The exponent sliders show a filled track, and the Zone settings one starts at the global exponent when the zone has no value of its own, instead of at the slider's midpoint.
- **Fixed**: In dark mode, a switch's off track is no longer brighter than its on track. Switches now show a focus outline for keyboard use only.
- **Fixed**: The mobile overflow menu closes when the screen crosses the phone layout width, for example on rotation. **Refresh status** keeps it open with the spinner until the refresh finishes.
- **Fixed**: Toasts stay clear of the right safe area on phones in landscape, and the page clears a landscape notch without cutting the header background.
- **Fixed**: On short landscape screens the header scrolls away instead of covering a third of the page.
- **Fixed**: The glow behind a playing zone fades out smoothly instead of ending in a hard edge.
- **Fixed**: The hint in the Volume & speakers sheet no longer names a label that's hidden on phones.
- **Changed**: Disabled name fields look disabled, and disabled speaker checkboxes show a not-allowed cursor.
- **Changed**: Permission rows, recent host chips and the Change Permissions and Lock Now buttons use one hover fill.

### v0.8.0

SnapCtrl now has one interface. Upgrading changes what every device shows, so read the first item before you update shared or wall-mounted devices.

- **Removed**: The Classic layout, the **Layout** picker in App Settings, and the **Allow Changing Layout** permission. Every device now uses this UI, including devices that were locked to Classic.
- **Changed**: A visual redesign across the whole app: one set of color, surface and border tokens in light and dark mode, and settings dialogs that open as bottom sheets on phones. Status colors now mean state only: green for playing, red for muted or unavailable, neutral for idle. A zone's tile shows playback only, and a muted zone's tile rests like an idle one.
- **Changed**: The app now says **zone**, **speaker** and **source** instead of group, client and stream. This includes settings, permissions and notifications, so *Allow Stream Selection* is now *Allow Source Selection*, and *Show Group Settings* is now *Show Zone Settings*. Saved permissions carry over unchanged.
- **Changed**: Zone settings and speaker settings now have labeled **Cancel** and **Save** buttons, and deleting a zone is a labeled button.
- **Changed**: The Browser Player's controls are larger and now sit on one row.
- **Fixed**: Larger touch targets across the app, with the mobile toolbar collapsed into an overflow menu.
- **Fixed**: A zone with no visible speakers can still be muted, and when a zone's speakers are hidden on this device, it says so instead of calling the zone empty.
- **Fixed**: A zone on a source this device isn't allowed to pick can now switch to its one allowed source.
- **Fixed**: Phone layouts: Zone settings rows no longer overlap at 375px, toasts stay on screen, the passcode screen scrolls on short screens, and sheets account for mobile browser bars and the iPhone home indicator.
- **Fixed**: Dark mode no longer shows white native checkboxes, and switches are visible when off.
- **Fixed**: The Server Info button has an accessible name.

### v0.7.1

- **Fixed**: The app could get permanently stuck disconnected (requiring a manual page reload) if its very first connection attempt failed — for example when the Snapcast server or Home Assistant add-on was still restarting after a zone/config change. It now retries with backoff like any other dropped connection instead of giving up after one failed attempt.

### v0.7.0

Simple layout refinements based on feedback from v0.6.0:

- **Changed**: The source is now always picked from one full-width button on each zone card: current source, source count, "Change". It opens the source picker (a bottom sheet on phones, a dialog on larger screens, with search above 8 sources) at every screen size, instead of inline source chips.
- **Changed**: Zone volume works the same way as in the classic view: it exists only while the zone has **linked** speakers and moves only those. Without linked speakers, the zone can still be muted, and the sheet explains how to link speakers.
- **Changed**: Volume controls moved off the cards into a **Volume & speakers** sheet (bottom sheet on phones, dialog on larger screens). It has the source button, zone mute and volume, and each speaker's volume, mute and Link. Cards are now compact: zone header, source button, a mute button, and a button that opens the sheet (it shows the zone volume level when speakers are linked). Wide screens now fit 3 cards per row.
- **Added**: Everything from the classic view is now available in the Simple layout, subject to the same permissions. Speaker info (tap the speaker's name), speaker settings (*Show Client Settings*), zone settings (*Show Group Settings*), and a show/hide empty groups toggle sit next to create group, filter and refresh.
- **Removed**: The v0.6.0 behavior where an unlinked zone's slider moved every speaker.

### v0.6.0

- **Added**: A new **Simple** layout, built for everyday use by people who don't know Snapcast. Each zone is one card with everything inline: tappable source chips (with an icon and a stable accent color per source), one big zone volume slider, a large mute button, and an expandable speaker list with per-speaker volume, mute and **Link** toggles. Linked speakers move together with the zone volume and keep their relative offsets. With no speakers linked, the zone slider moves every speaker (the classic view hides its master slider in that case). Zones with more than 5 sources show 3 quick picks (the current source first, then the ones playing now) plus a "+N more" button. It opens a source picker (a bottom sheet on phones, a dialog on larger screens) with search once there are more than 8 sources. On phones, a long source list shows as one full-width "Change" button, so a card never turns into rows of chips. It also has a "Mute all" action, a live "N playing now" summary, and animations: staggered card entrance, an equalizer and ambient glow while a zone plays, smooth panel expansion, and press feedback. All of it respects `prefers-reduced-motion`.
- **Added**: A **Layout** picker (Simple / Classic) in App Settings. The classic view is unchanged and stays the default, and the choice is saved per device.
- **Added**: An "Allow Changing Layout" permission. Turn it off to lock a shared or wall-mounted device to its current layout. The Simple view follows every existing permission: the source is shown read-only without *Stream Selection*, sliders and mute are disabled (with an explanation) without *Volume Adjustments*, Link toggles are hidden without *Client Linking*, zone settings, create group and filter follow their visibility permissions, and only allowed groups, sources and clients are listed.
- **Changed**: The App Settings dialog now scrolls when it doesn't fit the screen.

### v0.5.2

- **Fixed**: The Zone Control dialog's group mute button only appeared inside the Master Volume block, which is only rendered when the group has volume-linked clients — groups without links had no way to mute/unmute from the dialog. The button now lives in the dialog header and is always available. ([#40](https://github.com/NaturalDevCR/snap-ctrl/issues/40))
- **Changed**: Muted groups are now visually obvious beyond the mute button itself — the dialog shows a "Muted" badge next to the group name, the header icon tints red, and the Master Volume block (when shown) gets a red-tinted background/border.

### v0.5.1

- **Fixed**: The `.custom-scrollbar` utility (Group Filter, Permissions, group/create client pickers, Zone Control) never actually rendered a visible scrollbar anywhere — its rules didn't override the global scrollbar-hiding `display: none`, and it was defined as component-scoped CSS in a couple of places despite Vue's scoped styles not crossing component boundaries, so most components using the class had no matching style at all. Content-heavy lists silently had no indication there was more below the fold. Moved to a single global rule (now including the `display` override) and applied the class to the lists that were missing it.
- **Fixed**: Toast notifications had no `aria-live` region — the app's only feedback for async failures (a failed volume change, a delete that didn't go through) was invisible to screen reader users.
- **Fixed**: `TimeProvider`'s `pendingRequests` map grew unbounded for any TimeMessage whose response never arrived, and wasn't cleared on an AudioContext swap — a slow memory leak for a Browser Player session left running for hours or days, and a latent risk of mixing two different context timelines into one sync calculation after a reset.
- **Changed**: PWA manifest (standalone + HA addon) no longer locks orientation to portrait — the layout is already responsive, and a tablet wall-mounted in landscape (a common way to run a whole-house audio panel) would otherwise be forced into portrait once installed. Also fixed `background_color`/`theme_color` to match the app's actual dark theme instead of a leftover white/purple from an earlier design, avoiding a white flash on launch.
- **Removed**: unused `vue-router` dependency and `src/stores/counter.ts` (default Pinia scaffold, zero references) — dead weight, not used anywhere in the app.

### v0.5.0

- **Removed**: The Home Assistant Lovelace custom card (`snap-ctrl-card`), added in v0.4.0. `src-card/`, `vite.config.card.ts`, `hacs.json`, the `pnpm build:card` script, and the release workflow's card build/publish steps are gone. The HA **addon** (`addon/`) is unaffected — this only removes the separate standalone dashboard card.
- **Fixed**: The Browser Player's audio-stream WebSocket (`/stream`) was never proxied by the HA addon's nginx config — only `/jsonrpc` was — so in-browser playback silently failed under the addon. The relative-URL host resolution used for `/jsonrpc` (and the `beforeunload` cleanup beacon) is now applied consistently to `/stream` as well.
- **Fixed**: The main JSON-RPC WebSocket never reconnected on tab wake — only on its own `onclose`, which mobile browsers often don't fire promptly after the device sleeps. The UI could sit on stale "Connected" state until manually reloaded. Now reconnects/re-syncs on `visibilitychange`, `online`, and `focus`.
- **Fixed**: Lock Mode had no way to re-engage once unlocked — `auth.lock()` had no UI trigger and there was no idle timeout, so a passcode-protected instance stayed unlocked indefinitely after first entry. Added a "Lock Now" action in App Settings.
- **Changed**: Volume sliders now throttle their network dispatch per client (trailing-edge — the released value is always what's sent) instead of firing `Client.SetVolume` on every `input` tick. The optimistic local UI update is unchanged (still instant); this only reduces request volume against the Snapcast server, which matters more the more clients/devices are adjusting volume concurrently.
- **Fixed**: Icon-only buttons across ~15 components had no accessible name. Most were wrapped in `Tooltip`, which only ever appeared on `:hover` — no touch, no keyboard — so screen-reader and touch/keyboard users had no label at all for those controls. `Tooltip` now stamps its text on as `aria-label` and also shows on focus; the few icon-only buttons not wrapped in `Tooltip` got `aria-label` directly.
- **Fixed**: The empty "No groups found" state claimed the Snapcast server might not be running even when the real cause was every group being hidden by this device's own filters. Now distinguishes the two cases.
- **Docs**: Corrected a README claim that per-source volume memory syncs across devices — it's per-browser `localStorage`, not server-synced. Only live playback state (current volume/mute/stream) is actually shared across devices, via the Snapcast server itself.

### v0.4.2

- **Fixed**: The Lovelace card's config editor (host/port/title/zone filter) rendered completely empty in the dashboard's card-configuration dialog. It built its fields with `<ha-textfield>`, which isn't guaranteed to be registered yet in that context — an undefined custom element takes zero visible space instead of erroring. Replaced with plain `<input>` elements, which have no such dependency.

### v0.4.1

- **Added**: HACS support for the Lovelace card. Add `https://github.com/NaturalDevCR/snap-ctrl` as a custom repository (category Dashboard) and HACS installs and registers `snap-ctrl-card.js` automatically — no manual `www/` copy or Resources entry needed. The release workflow now publishes `snap-ctrl-card.js` as a standalone asset for this. Manual install remains available as a fallback.
- **Docs**: Clarified that the card has its own configuration form in the "Add Card" picker (host/port/title/zone_filter) — no YAML editing required.

### v0.4.0

- **Added**: Home Assistant Lovelace custom card (`<snap-ctrl-card>`) — a standalone dashboard card for volume/mute/group controls, installable independently of the HA addon (new `pnpm build:card` target, single self-contained `dist-card/snap-ctrl-card.js`). Connects directly to the Snapcast server over WebSocket, styled via Home Assistant's CSS custom properties, with a visual config editor (host/port/title/zone_filter). See the "Home Assistant Lovelace Card" section in the README for manual install steps.
- **Added**: `src/services/snapcastClient.ts` — the WebSocket connect/reconnect/JSON-RPC-request logic previously inline in the Pinia store is now a shared, framework-agnostic module used by both the app and the new card, restoring a 10-second connect timeout along the way.
- **Fixed**: `setHost()` now disconnects a live client when the host actually changes, instead of leaving it silently reconnecting to the old host while the store reports the new one.
- **Fixed**: The app's WebSocket connection now correctly times out after 10 seconds against an unreachable-but-routable host, instead of hanging until the OS-level TCP timeout.

### v0.3.5

- **Fixed**: Deleting a client or emptying a group now updates the UI immediately. Snapserver does not echo `Server.OnUpdate` back to the session that made the request, so the full server status returned by `Server.DeleteClient` / `Group.SetClients` is now applied locally (previously the response was discarded and the UI stayed stale until a manual reload).
- **Fixed**: Removing an orphaned client that was already deleted (by another session, or a pending `beforeunload` cleanup) no longer surfaces a spurious `Client not found` error toast — it is treated as already-deleted and the status is refreshed.
- **Fixed**: A `Client.OnConnect` notification for an unknown client now triggers a full status refresh so brand-new clients appear without reloading.
- **Fixed**: Deleting a group whose last offline client was just removed no longer calls `Group.SetClients` on a group the server already auto-removed.
- **Refactored**: `App.vue` decomposed from ~1,720 to ~600 lines. New standalone components: `ConnectionPanel` (host form + HA proxy info), `ZoneGrid` (zones toolbar, group cards, empty state, group filter), and `GroupSettingsModal`. New shared utils with tests: `stream-status.ts` and `group-volume.ts`. Dead code removed (unused drag handlers and helpers).
- **Refactored**: The Snapcast JSON-RPC protocol is now typed (`src/types/snapcast-rpc.ts`, discriminated union of all notifications); `handleMessage` is checked at compile time.
- **Changed**: New `logger` utility — debug/info logs are stripped from production builds; warnings and errors always pass through.
- **Changed**: JSON-RPC request timeout is configurable per call, default raised from 5s to 10s.
- **CI**: Workflows use pnpm 11 to match the new `pnpm-workspace.yaml` (`allowBuilds`); the HA addon version is kept in sync with the app version.

### v0.3.4

- **Fixed**: Robust browser player client cleanup lifecycle. An in-flight guard prevents concurrent cleanup attempts for the same client ID, cleanup retries wait for server status to load before executing, the client's existence on the server is checked before attempting deletion, and internal errors from `Server.DeleteClient` are retryable (up to 2 retries) instead of terminal.

### v0.3.3

- **Fixed**: Browser Player cleanup now survives closed tabs and interrupted control WebSockets. Pending cleanup is retried after reconnect, duplicate cleanup instances are avoided, and stale temporary browser-player groups can be cleared from the UI even when Snapcast rejects `Server.DeleteClient` with an internal error.

### v0.3.2

- **Changed**: Passcode authentication is now opt-in. Fresh installs open directly to the app, and users can enable `Require Passcode` from Application Settings when they want local access controls.
- **Improved**: The first connection screen now treats `localhost:1780` as a default guess, then asks for the Snapcast server IP address or hostname if that guess fails. The screen includes clearer guidance, host suggestions, and no longer shows the disconnected `No groups found` empty state.
- **Fixed**: Initial connection failures no longer trigger the reconnect loop. Automatic reconnect still works after a connection has succeeded at least once, but setup failures now wait for the user to correct the host.

### v0.3.1

- **Security**: `Content-Security-Policy` is now sent as a response header from the HA addon nginx (and should be configured the same way in any other reverse proxy). The CSP via `<meta>` is kept as a fallback for direct static hosting, but `frame-ancestors` has been removed from the meta tag because per the CSP spec it is silently ignored there. The bundled `addon/nginx.conf` now emits the full policy (including `frame-ancestors 'self'`), plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: strict-origin-when-cross-origin`. The README's Security Notes section documents the deployment-time requirement.

### v0.3.0

- **Refactored**: `App.vue` decomposed from 2 521 to 1 460 lines (–42%). Five inline modals extracted into standalone components (`GroupFilterModal`, `ClientDetailsModal`, `ClientSettingsModal`, `AppSettingsModal`, `CreateGroupModal`). Drag-and-drop / custom ordering / visibility / browser-player filtering logic moved into a reusable `useZoneOrder` composable. The `formatLastSeen` helper moved to `src/utils/last-seen.ts` and is now covered by unit tests.
- **Performance**: WASM audio decoders (FLAC, Opus, Vorbis) are now loaded via dynamic `import()` so they ship as separate chunks. The initial JS bundle dropped from 787 kB to 81 kB; FLAC, Opus, and Vorbis are only fetched when a stream of that codec actually plays.
- **Addon**: `nginx.conf` now gzips `application/wasm`, `font/woff`, and `font/woff2` in addition to text/JSON/SVG.
- **CI**: Release workflow pins the lockfile (`--frozen-lockfile`) and the GitHub action versions are bumped. A new `ci.yml` runs `vue-tsc` and `vitest` on every PR.
- **Docs**: The changelog gap between v0.1.20 and v0.1.37 was reconstructed from `git log` and committed (this used to live in `build.yaml`, removed earlier).

### v0.2.0

- **Fixed**: `Server.OnUpdate` notifications are now handled. The app no longer relies on periodic polling to stay in sync with other control clients. With multiple devices connected, this eliminates the O(N²) fan-out traffic that `Server.GetStatus` triggered.
- **Fixed**: `sendRequest` could leak a `message` listener on a 5s timeout; it now cleans up correctly.
- **Fixed**: Refresh / delete / create-group responses are no longer silently dropped — they used to require `data.id === 1` which only the first request ever matched.
- **Changed**: Browser Player now uses a crypto-secure `clientId` and a sync (`sendBeacon` / sync XHR) cleanup on `beforeunload` so the temporary client is removed from Snapcast when the tab closes.
- **Changed**: Browser Player stream WebSocket now auto-reconnects with exponential backoff instead of requiring a manual play after a drop.
- **Security**: Strict CSP, `Permissions-Policy` and `Referrer-Policy` headers.
- **Security**: Passcode is now stored as a PBKDF2-SHA256 (100k iterations) hash. The insecure `djb2` fallback has been removed; the app refuses to set a passcode over an insecure origin.
- **Security**: A `Security Notes` section in the README documents that the passcode is a UX guard, not real authentication, and recommends running Snapcast behind a reverse proxy with auth for real access control.
- **Refactored**: `getStreamName` and `getGroupDisplayName` extracted to `src/utils/` (removed three duplicates).
- **Testing**: Added Vitest with 21 unit tests covering the snapcast store (no-polling, `Server.OnUpdate`, `Client.OnConnect` local patch, response id matching, listener cleanup on timeout), the auth store (PBKDF2 hashing) and the extracted utilities.
- **UX**: `prefers-reduced-motion` is respected globally; volume `+`/`-`/mute buttons are now 44×44 px touch targets; `aria-label` and `aria-pressed` on icon-only controls; mutations that fail now show a toast.
- **PWA**: Update prompt is an in-app toast (5s auto-reload) instead of a native `confirm()`.

### v0.1.21 .. v0.1.37

Backfill of the period that wasn't documented in this file (the v0.1.20 entry was the last one). Highlights reconstructed from `git log v0.1.20..v0.1.37`:

- **Added**: WebSocket heartbeat (later removed in v0.2.0 once push notifications were wired up properly).
- **Added**: Browser player stream pre-selection and mute-on-stream-sync.
- **Added**: Home Assistant addon support (`addon/`) with nginx proxy in front of the Snapcast control port to avoid WSS→WS mixed-content.
- **Added**: `repository.json` for the HA addon store to discover the build.
- **Added**: Nonlinear volume curve (with a fix to eliminate round-trip drift and honor the user-configurable `volumeStep` on `+`/`-` buttons).
- **Fixed**: HA addon builds: `__HA_SNAPCAST_HOST__` detection, build context, configurable UI port, websocket proxy, ensuring `/var/www/html` exists before copy.
- **Removed**: `build.yaml` (release workflow simplified to a single matrix-free `release.yml`).

### v0.1.20

- **Optimized**: **Connection Efficiency**. Eliminated unnecessary periodic polling. The app now relies entirely on Snapcast's real-time push notifications for state updates (volume, mute, streams, client connections). This significantly reduces server load and network traffic, especially in multi-client environments.
- **Removed**: Deprecated `refreshInterval` and `autoRefreshEnabled` settings as they are no longer needed.

### v0.1.19

- **Refactored**: **Per-Source Volume Logic**. The "Per-Source Volume" feature is now fully automatic. Volumes are auto-saved on change and strictly restored when switching streams. New streams "fork" the current volume levels. Removed the manual "Save\" button for a seamless experience.
- **Improved**: **Real-Time Synchronization**. Updates for client names, latency, mute status, and group streams are now handled with granular event listeners. This eliminates full state refreshes and prevents UI "ghosting" or lag.
- **Fixed**: **Group Sorting**. Fixed a bug where changing a group's source would reset or scramble the card order. Custom sort order is now preserved during source switches.
- **Improved**: **Mobile Experience**. Redesigned volume controls for mobile:
  - Maximize slider width for precise control.
  - Moved mute toggle to the client icon to save space.
  - Better touch targets for standard +/- buttons.
- **Improved**: **UI Polish**. Added valid tooltips to stream status indicators and other controls for better accessibility and clarity.

### v0.1.18

- **New**: Added "Last Seen" information to the Client Details modal, showing when a client was last connected to the server.
- **Improved**: Enhanced visual feedback in the Client Details view.

### v0.1.17

- **Enhanced Zone Control Modal**: Moved detailed group controls (volume, clients, source) into a dedicated modal to prevent accidental volume adjustments while scrolling or navigating using touch devices.
- **Improved Volume Controls**:
  - Larger, more accessible touch targets for volume sliders and buttons.
  - Added dedicated +/- buttons for fine-grained control.
  - Visual indicators for interactive elements (hover states, cursor pointers).
- **Redesigned Source Selector**: New custom dropdown UI for better visibility and ease of use, eliminating native select limitations.
- **Better Navigability**: Simplified the main grid layout by reducing clutter on group cards, making it easier to scan and manage multiple zones.
- **Client Management**: Restored quick access to Client Settings and Client Details directly from the control modal.

### v0.1.15

- **New**: **Per-Source Volume Memory**. Added optional "Per-Source Volume" setting for groups. When enabled, client volumes are remembered and restored for each specific stream.
- **New**: **Stream Status Indicators**. Added visual indicators and tooltips to show if a stream is Playing, Idle, or in Error state.
- **Improved**: **Performance**. Optimized stream switching logic to execute parallel requests, significantly reducing delay when changing sources.
- **Improved**: **Network Efficiency**. Logic added to prevent sending redundant volume update requests.

### v0.1.14

- **New**: **Granular Permissions System**. Added a robust permissions system allowing administrators to:
  - Lock specific features (Volume, Renaming).
  - Hide UI elements (Settings, Filters, Browser Player).
  - Restrict access to specific Groups, Clients, or Sources.
- **New**: **UI Improvements**. Refined visual elements and layout for a more polished user experience.
- **Improved**: **Browser Player Visibility**. Added the ability to toggle the Browser Player visibility via permissions.
- **Maintenance**: General code cleanup and performance optimizations for permission handling.

### v0.1.13

- **Fixed**: Resolved issue where the "Browser Player" (web client) would appear as a phantom card in the main Audio Groups list.
- **Fixed**: Fixed double deletion error when cleaning up the temporary browser player group.
- **Improved**: Web client group is now properly filtered and only appears in the dedicated player section.

