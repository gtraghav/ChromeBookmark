const $ = id => document.getElementById(id);
function storageGet(keys){ return new Promise(resolve => chrome.storage.local.get(keys, resolve)); }
function storageSet(items){ return new Promise(resolve => chrome.storage.local.set(items, resolve)); }

document.addEventListener('DOMContentLoaded', async () => {
  const apiKeyInput = $('apiKey');
  const saveBtn = $('saveBtn');
  const data = await storageGet(['claudeApiKey']);
  if (data.claudeApiKey) apiKeyInput.value = data.claudeApiKey;
  saveBtn.addEventListener('click', async () => {
    await storageSet({ claudeApiKey: apiKeyInput.value.trim() });
    alert('Saved');
  });
});
