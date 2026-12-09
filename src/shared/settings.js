// Settings shared by the background script, the popup and the viewer.
// Stored in chrome.storage.local when running as an extension, or in
// localStorage when the viewer runs as a normal web page (the website demo).

export const DEFAULTS = Object.freeze({
  autoOpen: true, // open PDFs from the web in this viewer
  theme: "system", // "system" | "light" | "dark"
  nightReading: false, // show pages with inverted colors
  defaultZoom: "auto", // "auto" | "page-fit" | "page-width" | "page-actual" | number as text
  rememberPosition: true, // reopen each PDF on the page where you left off
  sidebarOpen: true,
  voice: "", // read-aloud voice name ("" = browser default)
  rate: 1, // read-aloud speed, 0.5 to 2
  followAlong: true, // highlight and scroll to the sentence being read
});

const hasExtensionStorage =
  typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
const LOCAL_KEY = "pressroom-viewer-settings";

export async function loadSettings() {
  if (hasExtensionStorage) {
    return { ...DEFAULTS, ...(await chrome.storage.local.get(Object.keys(DEFAULTS))) };
  }
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveSettings(changes) {
  if (hasExtensionStorage) {
    await chrome.storage.local.set(changes);
    return;
  }
  try {
    const current = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...current, ...changes }));
  } catch {
    // Storage can be unavailable (private windows, blocked storage); settings
    // then last only until the page is closed.
  }
}
