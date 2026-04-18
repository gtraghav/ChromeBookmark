function storageGet(keys) {
  return new Promise(resolve => chrome.storage.local.get(keys, resolve));
}
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
}
function formatDate(ts) {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderBookmarks(bookmarks) {
  const list = document.getElementById('bookmarkList');
  const empty = document.getElementById('emptyState');

  if (!bookmarks.length) {
    empty.classList.remove('hidden');
    list.innerHTML = '';
    return;
  }
  empty.classList.add('hidden');

  list.innerHTML = bookmarks.slice(-5).reverse().map(b => {
    const tags = (b.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');
    const truncText = b.text.length > 120 ? escapeHtml(b.text.slice(0, 120)) + '…' : escapeHtml(b.text);
    const noteVal = escapeHtml(b.note || '');
    return `
    <li class="bm-card" data-id="${escapeHtml(b.id)}">
      <div class="bm-source">
        <a href="${escapeHtml(b.url)}" target="_blank" rel="noopener" class="bm-page-title">${escapeHtml(b.pageTitle || b.url)}</a>
        <div class="bm-meta">
          <span class="bm-date">${formatDate(b.createdAt)}</span>
          <button class="btn-delete" title="Delete">🗑</button>
        </div>
      </div>
      <p class="bm-text">"${truncText}"</p>
      ${tags ? `<div class="bm-tags">${tags}</div>` : ''}
      <div class="bm-note-wrap">
        <textarea class="bm-note" placeholder="Add a note…" rows="1">${noteVal}</textarea>
        <button class="btn-save-note">Save</button>
      </div>
    </li>`;
  }).join('');

  list.querySelectorAll('.bm-note').forEach(ta => {
    ta.addEventListener('input', () => {
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    });
  });

  list.querySelectorAll('.btn-save-note').forEach(btn => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.bm-note-wrap');
      const ta = wrap.querySelector('.bm-note');
      const id = btn.closest('.bm-card').dataset.id;
      chrome.runtime.sendMessage({ action: 'updateNote', id, note: ta.value }, () => {
        btn.textContent = 'Saved!';
        setTimeout(() => { btn.textContent = 'Save'; }, 1500);
      });
    });
  });

  list.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this highlight?')) return;
      const card = btn.closest('.bm-card');
      const id = card.dataset.id;
      chrome.runtime.sendMessage({ action: 'deleteBookmark', id }, async () => {
        const data = await storageGet(['bookmarks']);
        renderBookmarks(data.bookmarks || []);
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('optionsLink').addEventListener('click', e => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  const data = await storageGet(['bookmarks']);
  renderBookmarks(data.bookmarks || []);
});
