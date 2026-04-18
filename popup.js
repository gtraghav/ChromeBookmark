const $ = id => document.getElementById(id);

function storageGet(keys) {
  return new Promise(resolve => chrome.storage.local.get(keys, resolve));
}
function storageSet(items) {
  return new Promise(resolve => chrome.storage.local.set(items, resolve));
}
function executeScript(tabId, func) {
  return new Promise((resolve, reject) => {
    chrome.scripting.executeScript({ target: { tabId }, func }, (results) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      resolve(results);
    });
  });
}
function runtimeSendMessage(msg) {
  return new Promise(resolve => chrome.runtime.sendMessage(msg, resolve));
}
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
}

async function renderBookmarks() {
  const data = await storageGet(['bookmarks']);
  const bookmarks = data.bookmarks || [];
  const list = bookmarks.map(b => {
    const s = b.summary ? `<p class="summary">${escapeHtml(b.summary)}</p>` : '';
    return `<li><a href="${escapeHtml(b.url)}" target="_blank" rel="noopener">${escapeHtml(b.title)}</a><div class="meta">${new Date(b.createdAt).toLocaleString()}</div>${s}</li>`;
  }).join('');
  $('list').innerHTML = list;
}

document.addEventListener('DOMContentLoaded', async () => {
  const saveBtn = $('saveBtn');
  const summaryBtn = $('summaryBtn');
  const info = $('info');

  const tabs = await new Promise(resolve => chrome.tabs.query({ active: true, currentWindow: true }, resolve));
  const tab = tabs[0];
  info.innerHTML = `<strong>${escapeHtml(tab.title)}</strong><br/><small>${escapeHtml(tab.url)}</small>`;

  saveBtn.addEventListener('click', async () => {
    info.textContent = 'Saving...';
    const bookmark = { title: tab.title, url: tab.url, createdAt: Date.now() };
    const data = await storageGet(['bookmarks']);
    const bookmarks = data.bookmarks || [];
    bookmarks.push(bookmark);
    await storageSet({ bookmarks });
    info.textContent = 'Saved';
    renderBookmarks();
  });

  summaryBtn.addEventListener('click', async () => {
    info.textContent = 'Capturing page...';
    try {
      const results = await executeScript(tab.id, () => {
        const max = 20000;
        const text = document.body ? document.body.innerText || '' : '';
        return text.slice(0, max);
      });
      const pageText = (results && results[0] && results[0].result) || '';
      info.textContent = 'Requesting summary...';
      const resp = await runtimeSendMessage({ action: 'summarize', title: tab.title, url: tab.url, text: pageText });
      if (resp && resp.summary) {
        const data = await storageGet(['bookmarks']);
        const bookmarks = data.bookmarks || [];
        bookmarks.push({ title: tab.title, url: tab.url, createdAt: Date.now(), summary: resp.summary });
        await storageSet({ bookmarks });
        info.textContent = 'Saved with summary';
        renderBookmarks();
      } else {
        info.textContent = resp && resp.error ? `Error: ${resp.error}` : 'Summary failed';
      }
    } catch (err) {
      info.textContent = 'Error: ' + err.message;
    }
  });

  renderBookmarks();
});
