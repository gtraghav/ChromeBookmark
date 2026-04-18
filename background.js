function storageGet(keys) { return new Promise(resolve => chrome.storage.local.get(keys, resolve)); }
function storageSet(items) { return new Promise(resolve => chrome.storage.local.set(items, resolve)); }

async function callClaude(apiKey, prompt) {
  const body = {
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }]
  };
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error('Claude API error: ' + res.status + ' ' + text);
  }
  const json = await res.json();
  return json.content && json.content[0] && json.content[0].text || JSON.stringify(json);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'summarize') {
    (async () => {
      try {
        const data = await storageGet(['claudeApiKey']);
        const apiKey = data.claudeApiKey || null;
        if (!apiKey) {
          sendResponse({ error: 'No API key. Set it in Options.' });
          return;
        }
        const prompt = `Please provide a concise 2-3 sentence summary for the following page. Title: ${message.title}\nURL: ${message.url}\n\nContent:\n${message.text}`;
        const summary = await callClaude(apiKey, prompt);
        sendResponse({ summary });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }
});
