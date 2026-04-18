function storageGet(keys) { return new Promise(resolve => chrome.storage.local.get(keys, resolve)); }
function storageSet(items) { return new Promise(resolve => chrome.storage.local.set(items, resolve)); }

document.addEventListener('DOMContentLoaded', async () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const saveStatus = document.getElementById('saveStatus');
  const backBtn = document.getElementById('backBtn');

  backBtn.addEventListener('click', () => window.close());

  const data = await storageGet(['claudeApiKey']);
  if (data.claudeApiKey) apiKeyInput.value = data.claudeApiKey;

  saveBtn.addEventListener('click', async () => {
    await storageSet({ claudeApiKey: apiKeyInput.value.trim() });
    saveStatus.textContent = 'Saved!';
    setTimeout(() => { saveStatus.textContent = ''; }, 2000);
  });
});
