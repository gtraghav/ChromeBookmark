function storageGet(keys) { return new Promise(resolve => chrome.storage.local.get(keys, resolve)); }
function storageSet(items) { return new Promise(resolve => chrome.storage.local.set(items, resolve)); }

async function callClaude(apiKey, text, pageTitle, url) {
  const prompt = `Given a text highlight and its source page, return ONLY a JSON object with one field:
- "tags": an array of exactly 1-2 short lowercase topic tags (e.g. ["machine learning", "python"])

Highlight: ${text}
Page title: ${pageTitle}

Respond with ONLY the JSON object, no markdown, no explanation.`;

  console.log('[Claude] Request — model: claude-haiku-4-5-20251001, highlight:', text.slice(0, 80), '...');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 150,
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('[Claude] API error:', res.status, errText);
    throw new Error('Claude API error: ' + res.status + ' ' + errText);
  }

  const json = await res.json();
  console.log('[Claude] Response — usage:', json.usage, 'stop_reason:', json.stop_reason);
  const raw = json.content && json.content[0] && json.content[0].text || '{}';
  console.log('[Claude] Raw output:', raw);
  try {
    const parsed = JSON.parse(raw);
    const tags = Array.isArray(parsed.tags) ? parsed.tags.slice(0, 2) : [];
    console.log('[Claude] Parsed tags:', tags);
    return { tags };
  } catch {
    console.warn('[Claude] Failed to parse response JSON:', raw);
    return { tags: [] };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'saveHighlight') {
    (async () => {
      try {
        const data = await storageGet(['claudeApiKey', 'bookmarks']);
        const apiKey = data.claudeApiKey || null;
        if (!apiKey) {
          sendResponse({ error: 'No API key. Set it in Options.' });
          return;
        }

        const { tags } = await callClaude(apiKey, message.text, message.pageTitle, message.url);

        const bookmark = {
          id: crypto.randomUUID(),
          text: message.text,
          url: message.url,
          pageTitle: message.pageTitle,
          tags,
          note: '',
          createdAt: Date.now()
        };

        const bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks : [];
        bookmarks.push(bookmark);
        await storageSet({ bookmarks });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }

  if (message.action === 'updateNote') {
    (async () => {
      try {
        const data = await storageGet(['bookmarks']);
        const bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks : [];
        const bm = bookmarks.find(b => b.id === message.id);
        if (bm) bm.note = message.note;
        await storageSet({ bookmarks });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }

  if (message.action === 'deleteBookmark') {
    (async () => {
      try {
        const data = await storageGet(['bookmarks']);
        const bookmarks = (Array.isArray(data.bookmarks) ? data.bookmarks : []).filter(b => b.id !== message.id);
        await storageSet({ bookmarks });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }
});
