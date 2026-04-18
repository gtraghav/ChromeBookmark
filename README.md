# Local Bookmark Tool (Claude)

Simple Chrome Manifest V3 extension that saves bookmarks locally (chrome.storage.local) and can request a concise summary from the Claude API.

Screenshot
![Bookmark](Bookmark.png)

Youtube link - https://youtu.be/6nmFNeRDvOc

Quick start

1. (Optional) Copy `.env.example` to `.env` for your reference locally.
2. Open Chrome, go to `chrome://extensions`, enable Developer mode.
3. Click "Load unpacked" and select this repository folder (the one containing `manifest.json`).
4. Open the extension popup (top-right) and click "Options" to paste your Claude API key.
5. Use the popup to `Save Bookmark` or `Save + Summarize`.

Files added

- `manifest.json` - extension manifest
- `popup.html` / `popup.js` - popup UI and logic
- `background.js` - service worker that calls the Claude API
- `options.html` / `options.js` - stores API key in `chrome.storage.local`
- `styles.css` - minimal styling
- `.env.example` - local placeholder for an API key (for reference)

Notes

- All bookmark data and the API key are stored locally in the browser's `chrome.storage.local`.
- The background worker posts to a Claude endpoint; your key is sent from the extension to the remote API when you request summaries.
- If your Claude provider requires a different header or endpoint, update `background.js` accordingly.
