import { loadSettings, saveSettings } from "../shared/settings.js";

const $ = (id) => document.getElementById(id);
const settings = await loadSettings();

$("version").textContent = chrome.runtime.getManifest().version;
$("autoOpen").checked = settings.autoOpen;
$("autoOpen").addEventListener("change", (e) => saveSettings({ autoOpen: e.target.checked }));

$("open").addEventListener("click", async () => {
  // The file picker is shown in the viewer, because this popup closes as soon
  // as it loses focus.
  await chrome.tabs.create({ url: chrome.runtime.getURL("viewer/viewer.html") });
  window.close();
});

chrome.extension.isAllowedFileSchemeAccess((allowed) => {
  $("fileAccess").hidden = allowed;
});
$("openDetails").addEventListener("click", () => {
  chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
  window.close();
});
