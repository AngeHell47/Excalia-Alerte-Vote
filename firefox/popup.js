const musicSel = document.getElementById("music-select");
const volRange = document.getElementById("volume-range");
const intRange = document.getElementById("spacing-range");
const testBtn  = document.getElementById("test-sound-btn");
const openBtn  = document.getElementById("open-vote-btn");
const volLbl   = document.getElementById("vol-lbl");
const intLbl   = document.getElementById("int-lbl");
const musLbl   = document.getElementById("music-lbl");

const MELODIES = {
  arp_g:[{f:392,t:0},{f:493.88,t:.25},{f:587.33,t:.5},{f:784,t:.75},{f:659.26,t:1}],
  chime:[{f:784,t:0},{f:880,t:.4},{f:987.77,t:.8}],
  bell :[{f:659.26,t:0}],
  none :[]
};

let ctx;
function ctxOK() { if (!ctx) ctx = new AudioContext(); if (ctx.state === "suspended") ctx.resume(); }
function playOnce(name, vol) {
  const m = MELODIES[name] || []; if (!m.length) return;
  ctxOK(); const now = ctx.currentTime;
  m.forEach(o => {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = o.f;
    const s = now + o.t, e = s + 0.4;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(vol * 0.9, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, e);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(s); osc.stop(e + 0.05);
  });
}

chrome.storage.sync.get({ chosenMusic: "arp_g", volume: 0.2, loopIntervalSec: 10 }, d => {
  musicSel.value = d.chosenMusic;
  musLbl.textContent = musicSel.selectedOptions[0].text;
  const v = Math.max(0.01, d.volume);
  volRange.value = v;
  volLbl.textContent = Math.round(v * 100) + " %";
  intRange.value = d.loopIntervalSec;
  intLbl.textContent = d.loopIntervalSec + " s";
});

musicSel.addEventListener("change", () => {
  chrome.storage.sync.set({ chosenMusic: musicSel.value });
  musLbl.textContent = musicSel.selectedOptions[0].text;
});
volRange.addEventListener("input", () => {
  const v = parseFloat(volRange.value);
  chrome.storage.sync.set({ volume: v });
  volLbl.textContent = Math.round(v * 100) + " %";
});
intRange.addEventListener("input", () => {
  const s = parseInt(intRange.value, 10);
  chrome.storage.sync.set({ loopIntervalSec: s });
  intLbl.textContent = s + " s";
});

testBtn.addEventListener("click", () => playOnce(musicSel.value, parseFloat(volRange.value)));

openBtn.addEventListener("click", () => {
  const url = "https://www.excalia.fr/vote";

  browser.tabs.query({ url: url + "*" }).then(tabs => {
    if (tabs.length) {
      browser.tabs.update(tabs[0].id, { active: true });
    } else {
      browser.tabs.create({ url });
    }
  });
});

chrome.runtime.sendMessage({ type: "unlock_audio_bg" });
