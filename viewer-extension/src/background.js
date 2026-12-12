// Pressroom PDF Viewer: background service worker.
//
// Opens PDFs in the viewer with declarativeNetRequest (DNR) redirect rules that
// look at each page's response headers, so no page content is read here.
// The rules are adapted from Mozilla's PDF.js Chrome extension
// (https://github.com/mozilla/pdf.js/blob/master/extensions/chromium/pdfHandler.js),
// Copyright 2012 Mozilla Foundation, Apache License 2.0.

import { loadSettings } from "./shared/settings.js";

const VIEWER_URL = chrome.runtime.getURL("viewer/viewer.html");
const MENU_OPEN_LINK = "open-link-in-viewer";

// "allow" makes this extension ignore its own lower-priority rules.
const IGNORE = { type: "allow" };
// DNR can't URL-encode the match, so the address is appended as it is.
// The viewer accepts both encoded and unencoded addresses after "?file=".
const TO_VIEWER = {
  type: "redirect",
  redirect: { regexSubstitution: `${VIEWER_URL}?file=\\0` },
};
const FRAMES = ["main_frame", "sub_frame"];

// Highest priority first. IDs and priorities are filled in below.
const RULES = [
  {
    // Let the user save a PDF instead of viewing it.
    condition: { urlFilter: "pressroom.action=download", resourceTypes: FRAMES },
    action: IGNORE,
  },
  {
    // Local files. Works only when "Allow access to file URLs" is on.
    condition: { regexFilter: "^file://.*\\.[Pp][Dd][Ff]$", resourceTypes: FRAMES },
    action: TO_VIEWER,
  },
  {
    // Embedded PDFs that the site marked as downloads stay downloads.
    condition: {
      urlFilter: "*",
      resourceTypes: ["sub_frame"],
      responseHeaders: [{ header: "content-disposition", values: ["attachment*"] }],
    },
    action: IGNORE,
  },
  {
    // Download links such as Google Drive's "=download" stay downloads.
    condition: {
      urlFilter: "=download",
      resourceTypes: ["main_frame"],
      responseHeaders: [{ header: "content-disposition", values: ["attachment*"] }],
    },
    action: IGNORE,
  },
  {
    // Normal PDFs.
    condition: {
      regexFilter: "^.*$",
      excludedRequestMethods: ["post"],
      resourceTypes: FRAMES,
      responseHeaders: [
        { header: "content-type", values: ["application/pdf", "application/pdf;*"] },
      ],
    },
    action: TO_VIEWER,
  },
  {
    // Sent as a generic file, but the address ends in .pdf.
    condition: {
      regexFilter: "^.*\\.[Pp][Dd][Ff]\\b.*$",
      excludedRequestMethods: ["post"],
      resourceTypes: FRAMES,
      responseHeaders: [
        {
          header: "content-type",
          values: ["application/octet-stream", "application/octet-stream;*"],
        },
      ],
    },
    action: TO_VIEWER,
  },
  {
    // Sent as a generic file, but the file name ends in .pdf.
    condition: {
      regexFilter: "^.*$",
      excludedRequestMethods: ["post"],
      resourceTypes: FRAMES,
      responseHeaders: [
        { header: "content-disposition", values: ["*.pdf", '*.pdf"*', "*.pdf'*"] },
      ],
      // responseHeaders is "any of"; this exclusion limits the rule to
      // responses whose Content-Type is application/octet-stream (or missing).
      excludedResponseHeaders: [
        {
          header: "content-type",
          excludedValues: ["application/octet-stream", "application/octet-stream;*"],
        },
      ],
    },
    action: TO_VIEWER,
  },
].map((rule, i, all) => ({ ...rule, id: i + 1, priority: all.length - i }));

async function applyRules() {
  const { autoOpen } = await loadSettings();
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((r) => r.id),
    addRules: autoOpen ? RULES : [],
  });
}

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_OPEN_LINK,
      title: "Open link in Pressroom PDF Viewer",
      contexts: ["link"],
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  applyRules();
  createMenus();
});

chrome.runtime.onStartup.addListener(applyRules);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "autoOpen" in changes) {
    applyRules();
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_OPEN_LINK || !info.linkUrl) {
    return;
  }
  chrome.tabs.create({
    url: `${VIEWER_URL}?file=${encodeURIComponent(info.linkUrl)}`,
    index: tab ? tab.index + 1 : undefined,
    openerTabId: tab?.id,
  });
});
