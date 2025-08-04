(() => {
  const CHECK_MS = 1000;
  let loopSec = 10, volume = 0.2, music = "arp_g";
  chrome.storage.sync.get(
    {loopIntervalSec:10,volume:0.2,chosenMusic:"arp_g"},
    d=>{loopSec=d.loopIntervalSec;volume=d.volume;music=d.chosenMusic;}
  );
  chrome.storage.onChanged.addListener(ch=>{
    if(ch.loopIntervalSec) loopSec=ch.loopIntervalSec.newValue;
    if(ch.volume)          volume =ch.volume.newValue;
    if(ch.chosenMusic)     music  =ch.chosenMusic.newValue;
  });

  const SEL='button[data-dashlane-classification="action,next"],button.btn.btn-primary[data-dashlane-classification="action,next"]';
  function btnVisible(){
    const b=document.querySelector(SEL);
    if(!b) return false;
    if(b.disabled) return true;
    const style=getComputedStyle(b);
    if(style.display==="none"||style.visibility==="hidden"||parseFloat(style.opacity)===0) return false;
    return !!b.offsetParent;
  }
  let blocked=false;
  const setBlocked=flag=>{
    if(flag===blocked) return;
    blocked=flag;
    chrome.runtime.sendMessage({type:"blocked_state",blocked},()=>{});
    if(blocked){
      if(pop) closePop();
      badge(0);
      chrome.runtime.sendMessage({type:"stop_loop"},()=>{});
    }
  };

  const BADGE_R=11;
  const fav=document.querySelector('link[rel~="icon"]')||
            (()=>{const l=document.createElement("link");l.rel="icon";document.head.appendChild(l);return l})();
  const favSrc=fav.href||"data:image/png;base64,iVBORw0KGgo=";
  function badge(c){
    if(!c){ fav.href=favSrc; document.title=document.title.replace(/^\(\d+\)\s*/,""); return; }
    const img=new Image(); img.src=favSrc;
    img.onload=()=>{
      const cv=document.createElement("canvas"); cv.width=cv.height=32;
      const ctx=cv.getContext("2d"); ctx.drawImage(img,0,0,32,32);
      ctx.fillStyle="#E02424"; ctx.beginPath(); ctx.arc(32-BADGE_R,BADGE_R,BADGE_R,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#fff"; ctx.font="bold 18px sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(c>9?"9+":String(c),32-BADGE_R,BADGE_R);
      fav.href=cv.toDataURL(); document.title=`(${c}) `+document.title.replace(/^\(\d+\)\s*/,"");
    };
  }

  let pop=null,dismissed=false;
  function closePop(){ if(pop){pop.remove();pop=null;} dismissed=true;
    chrome.runtime.sendMessage({type:"stop_loop"},()=>{});}
  function openPop(n){
    if(pop||dismissed) return;
    pop=document.createElement("div");
    Object.assign(pop.style,{
      position:"fixed",top:"30%",left:"50%",transform:"translate(-50%,-30%)",
      background:"#fff",padding:"20px 24px",border:"2px solid #4caf50",
      borderRadius:"10px",boxShadow:"0 4px 10px rgba(0,0,0,.4)",
      zIndex:10001,fontFamily:"sans-serif",textAlign:"center"});
    pop.innerHTML=`<p style="margin:0 0 8px;font-size:16px"><strong>${n} vote${n>1?"s":""} prêt${n>1?"s":""} !</strong></p>
      <button id="cls" style="padding:6px 14px;border:none;border-radius:6px;background:#4caf50;color:#fff;cursor:pointer;font-size:14px">Fermer</button>`;
    document.body.appendChild(pop);
    pop.querySelector("#cls").addEventListener("click",closePop);
    chrome.runtime.sendMessage({type:"start_loop",name:music,vol:volume,interval:loopSec},()=>{});
  }

  const ready=a=>!a.classList.contains("disabled") ||
                (a.querySelector(".vote-timer")?.textContent.trim()==="");
  function scan(){
    setBlocked(btnVisible());
    if(blocked) return;
    const n=[...document.querySelectorAll(".col-md-12 > a[data-vote-id]")].filter(ready).length;
    badge(n); if(n) openPop(n); else { if(pop) closePop(); dismissed=false; }
  }
  setInterval(scan,CHECK_MS);

  window.addEventListener("beforeunload",()=>chrome.runtime.sendMessage({type:"stop_loop"},()=>{}));

  ["click","keydown","touchstart"].forEach(e=>
    window.addEventListener(e,()=>chrome.runtime.sendMessage({type:"unlock_audio_bg"},()=>{}),{once:true})
  );
})();
