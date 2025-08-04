const MELODIES = {
  arp_g: [{f:392,t:0},{f:493.88,t:.25},{f:587.33,t:.5},{f:784,t:.75},{f:659.26,t:1}],
  chime: [{f:784,t:0},{f:880,t:.4},{f:987.77,t:.8}],
  bell : [{f:659.26,t:0}],
  none : []
};

let audioCtx = null, loopTimer = null;

function ensureCtx() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function playMelody(name = "arp_g", vol = 0.2) {
  const melody = MELODIES[name] || [];
  if (!melody.length) return;

  ensureCtx();
  if (audioCtx.state !== "running") return;

  const now = audioCtx.currentTime;
  melody.forEach(n => {
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.value = n.f;

    const start = now + n.t;
    const end   = start + 0.4;

    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol * 0.9, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(start);
    osc.stop(end + 0.05);
  });
}

function startLoop(name, vol, intSec) {
  stopLoop();
  playMelody(name, vol);
  loopTimer = setInterval(() => playMelody(name, vol), intSec * 1000);
}

function stopLoop() {
  if (loopTimer) {
    clearInterval(loopTimer);
    loopTimer = null;
  }
}

chrome.runtime.onMessage.addListener(msg => {
  switch (msg.type) {
    case "unlock_audio_bg":
      ensureCtx();
      break;
    case "start_loop":
      startLoop(msg.name, msg.vol, msg.interval);
      break;
    case "stop_loop":
      stopLoop();
      break;
  }
});
