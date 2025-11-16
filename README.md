# Digital Karma (Early Prototype)

Track time on distracting sites. Get a gentle nudge. Earn (or lose) karma.

## Features Implemented
- Track time per tab for configured distracting domains
- Threshold-based modal warning after X minutes (default 5)
- Karma system (+1 leaving, -1 staying) stored in `chrome.storage.local`
- Editable distracting site list & threshold (Options page)
- Popup shows current karma & quick links
- Share page to export score as link or generated image (SVG -> PNG)

## Not Yet Implemented / Ideas
- Actual leaderboard backend
- Sync storage / cloud backup
- Better heuristic for “kept scrolling” (currently just choosing Stay)
- Optional soft block (auto-hide feed / grayscale page)
- Per-site thresholds / schedules (work hours)

## Install (Developer Mode)
1. Open Chrome > Extensions > Enable Developer Mode
2. Click "Load unpacked" and select this folder.
3. Browse to a distracting site and stay for longer than threshold to see the modal.

## Tech Notes
- MV3 service worker stores transient session data; persistent data in `chrome.storage.local`.
- Sessions reset when service worker sleeps/reloads; acceptable for MVP.
- Warning displayed by on-demand injected content script (`content.js`) + CSS.

## Security / Privacy
- All data stays local (no network calls implemented).

---
Early prototype. Improve, fork, enjoy.
