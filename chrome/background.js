const COLOR_ICON = {
  16:"icons/icon16.png",32:"icons/icon32.png",
  48:"icons/icon48.png",128:"icons/icon128.png"
};
const GRAY_ICON  = {
  16:"icons/icon16_gray.png",32:"icons/icon32_gray.png",
  48:"icons/icon48_gray.png",128:"icons/icon128_gray.png"
};

const blockedTabs = new Set();

function refreshIcon() {
  chrome.tabs.query({ url:"*://www.excalia.fr/vote*" }, tabs => {
    const active = tabs.some(t => !blockedTabs.has(t.id));
    chrome.action.setIcon({ path: active ? COLOR_ICON : GRAY_ICON });
    if (!active) safeSend({ type:"stop_loop" });
  });
}

chrome.tabs.onRemoved  .addListener(id => { blockedTabs.delete(id); refreshIcon(); });
chrome.tabs.onUpdated  .addListener((id,info)=>{
  if (info.url && !/\/vote/.test(info.url)) blockedTabs.delete(id);
  refreshIcon();
});
chrome.tabs.onCreated  .addListener(refreshIcon);
chrome.tabs.onActivated.addListener(refreshIcon);
chrome.runtime.onInstalled.addListener(refreshIcon);

let offscreenReady = null;

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;

  if (!offscreenReady) {
    offscreenReady = chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons:[chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification: "Alertes sonores Excalia en arrière-plan"
    }).catch(err => {
      if (!/Only a single offscreen document/i.test(err.message)) throw err;
    }).finally(()=> { offscreenReady = null; });
  }
  return offscreenReady;
}

function safeSend(msg) {
  ensureOffscreen().then(()=>{
    chrome.runtime.sendMessage(msg, ()=> {
      if (chrome.runtime.lastError) {/* silencieux */}
    });
  });
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  switch (msg.type) {
    case "blocked_state":
      if (sender.tab) {
        msg.blocked ? blockedTabs.add(sender.tab.id) : blockedTabs.delete(sender.tab.id);
        refreshIcon();
      }
      break;
    case "unlock_audio_bg":
    case "start_loop":
    case "stop_loop":
      safeSend(msg);
      break;
  }
});
