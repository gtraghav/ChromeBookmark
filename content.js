(() => {
  let btn = null;
  let debounceTimer = null;

  function removeBtn() {
    if (btn) { btn.remove(); btn = null; }
  }

  function showBtn(rect) {
    removeBtn();
    btn = document.createElement('button');
    btn.id = '__hb_save_btn';
    btn.textContent = '🔖 Save Highlight';

    // Append to <html> so position:fixed isn't broken by body transforms
    const root = document.documentElement;
    const rootRect = root.getBoundingClientRect();

    const top = Math.max(8, rect.top - rootRect.top - 40);
    const left = Math.min(rect.left - rootRect.left, window.innerWidth - 180);

    Object.assign(btn.style, {
      all: 'initial',                    // reset all page styles
      position: 'fixed',
      top: Math.max(8, rect.top - 40) + 'px',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 180)) + 'px',
      zIndex: '2147483647',
      background: '#4F46E5',
      color: '#fff',
      border: 'none',
      borderRadius: '6px',
      padding: '6px 12px',
      fontSize: '13px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
      whiteSpace: 'nowrap',
      lineHeight: '1.4',
      display: 'block',
    });

    btn.addEventListener('mousedown', e => {
      e.preventDefault();
      e.stopPropagation();
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text) { removeBtn(); return; }

      btn.textContent = 'Saving…';
      btn.style.background = '#6366f1';
      btn.disabled = true;

      chrome.runtime.sendMessage({
        action: 'saveHighlight',
        text: text.slice(0, 2000),
        url: location.href,
        pageTitle: document.title
      }, res => {
        if (!btn) return;
        if (chrome.runtime.lastError || (res && res.error)) {
          btn.textContent = '✗ ' + ((res && res.error) || 'Error');
          btn.style.background = '#DC2626';
        } else {
          btn.textContent = '✓ Saved!';
          btn.style.background = '#16A34A';
        }
        setTimeout(removeBtn, 1400);
      });
    });

    document.documentElement.appendChild(btn);
  }

  document.addEventListener('selectionchange', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const sel = window.getSelection();
      const text = sel && sel.toString().trim();
      if (!text) { removeBtn(); return; }
      if (sel.rangeCount === 0) return;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      showBtn(rect);
    }, 200);
  });

  document.addEventListener('mousedown', e => {
    if (btn && !btn.contains(e.target)) removeBtn();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') removeBtn();
  });
})();
