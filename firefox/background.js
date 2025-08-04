const COLOR_ICON = {
  "16": "icons/icon16.png",
  "32": "icons/icon32.png",
  "48": "icons/icon48.png",
  "128": "icons/icon128.png"
};
const GRAY_ICON  = {
  "16": "icons/icon16_gray.png",
  "32": "icons/icon32_gray.png",
  "48": "icons/icon48_gray.png",
  "128": "icons/icon128_gray.png"
};

const MELODIES = {
  arp_g:[{f:392,t:0},{f:493.88,t:.25},{f:587.33,t:.5},{f:784,t:.75},{f:659.26,t:1}],
  chime:[{f:784,t:0},{f:880,t:.4},{f:987.77,t:.8}],
  bell :[{f:659.26,t:0}],
  none :[]
};
let audioCtx=null, loopTimer=null;
function ensureCtx(){ if(!audioCtx) audioCtx=new AudioContext(); if(audioCtx.state==="suspended") audioCtx.resume(); }
function play(name="arp_g",vol=0.2){
  const m=MELODIES[name]||[]; if(!m.length)return; ensureCtx();
  const now=audioCtx.currentTime;
  m.forEach(n=>{
    const osc=audioCtx.createOscillator(), g=audioCtx.createGain();
    osc.type="sine"; osc.frequency.value=n.f;
    const s=now+n.t, e=s+.4;
    g.gain.setValueAtTime(0,s);
    g.gain.linearRampToValueAtTime(vol*.9,s+.02);
    g.gain.exponentialRampToValueAtTime(.0001,e);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(s); osc.stop(e+.05);
  });
}
function startLoop(name,vol,sec){ stopLoop(); play(name,vol); loopTimer=setInterval(()=>play(name,vol),sec*1000); }
function stopLoop(){ if(loopTimer){clearInterval(loopTimer); loopTimer=null;} }

const blocked = new Set();
function refreshIcon() {
  browser.tabs.query({ url: "*://www.excalia.fr/vote*" }).then(tabs => {
    const active = tabs.some(t => !blocked.has(t.id));
    browser.browserAction.setIcon({ path: active ? COLOR_ICON : GRAY_ICON });
    if (!active) stopLoop();            // coupe le son si plus d’onglets actifs
  });
}

browser.tabs.onRemoved.addListener(id=>{blocked.delete(id); refreshIcon();});
browser.tabs.onUpdated.addListener((id,info)=>{
  if(info.url && !/\/vote/.test(info.url)) blocked.delete(id);
  refreshIcon();
});
browser.tabs.onCreated .addListener(refreshIcon);
browser.tabs.onActivated.addListener(refreshIcon);
refreshIcon();

browser.runtime.onMessage.addListener((msg,sender)=>{
  switch(msg.type){
    case "blocked_state":
      if(sender.tab){
        msg.blocked?blocked.add(sender.tab.id):blocked.delete(sender.tab.id);
        refreshIcon();
      }
      break;
    case "unlock_audio_bg":
      ensureCtx();
      break;
    case "start_loop":
      startLoop(msg.name,msg.vol,msg.interval);
      break;
    case "stop_loop":
      stopLoop();
      break;
  }
});
