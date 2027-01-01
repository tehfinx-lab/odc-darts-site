/* Target OMNI autoscoring for ODC Play. Load after the main script. */
(()=>{
const DIMS={bullSize:7,sbullSize:16.7,innerDoubleSize:160,outerDoubleSize:170,boardSize:223,innerTrebleSize:96.5,outerTrebleSize:106.5};
const O={ws:null,want:false,seen:new Set(),locked:false,retry:0,timer:null,quiet:null,silence:45000};
let cfg={ip:"",guid:"",on:false};
try{ cfg=Object.assign(cfg,JSON.parse(Store.get("odc:omni")||"{}")); }catch(e){}

const box=document.createElement("div"); box.className="panel";
box.innerHTML='<h2>Target OMNI</h2><p class="lede">Your board and this device must be on the same Wi-Fi. Find the board\u2019s IP in your router\u2019s list of connected devices.</p>'
 +'<label class="field"><span>Board IP address</span><input id="omIp" inputmode="decimal" placeholder="192.168.1.50"></label>'
 +'<label class="field"><span>Board GUID (only if asked)</span><input id="omGuid"></label>'
 +'<button class="btn" id="omBtn">Connect board</button><button class="btn quiet" id="omPull">Darts are out</button>'
 +'<p class="status" id="omMsg">Not connected</p>';
$("v-me").prepend(box);
$("omIp").value=cfg.ip; $("omGuid").value=cfg.guid;
const status=t=>{ $("omMsg").textContent=t; };
const save=()=>Store.set("odc:omni",JSON.stringify(cfg));
const send=s=>{ if(O.ws&&O.ws.readyState===1) O.ws.send(s); };
const emit=(ev,data)=>send("42"+JSON.stringify([ev,data]));
const command=(name,extra)=>emit("message",JSON.stringify({command:name,...extra}));
const validIp=ip=>/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)[\d.]+$/.test(ip)||/^[a-z0-9-]+\.local$/i.test(ip);

function drop(){
  clearTimeout(O.timer); clearTimeout(O.quiet);
  const ws=O.ws; O.ws=null;
  if(ws){ ws.onmessage=ws.onclose=null; ws.close(); }
}
function again(){
  drop(); if(!O.want) return;
  status("Cannot reach the board. Retrying. Check the IP, the Wi-Fi and that local network access is allowed.");
  O.timer=setTimeout(open,Math.min(10000,500*2**O.retry++));
}
/* iPhone: Safari blocks the socket, so the ODC add-on carries the messages */
let bridgeId=0;
function bridge(ip){
  const id=++bridgeId, post=(type,data)=>window.postMessage({odc:"to",type,id,ip,data},location.origin);
  const sock={readyState:1,onmessage:null,onclose:null,send:d=>post("send",d),close(){ window.removeEventListener("message",hear); post("close"); }};
  function hear(e){
    const m=e.data;
    if(e.source!==window||!m||m.odc!=="from"||m.id!==id) return;
    if(m.type==="data"){ if(sock.onmessage) sock.onmessage({data:m.data}); }
    else if(sock.onclose) sock.onclose();
  }
  window.addEventListener("message",hear); post("open"); return sock;
}
function open(){
  drop();
  try{ O.ws=document.documentElement.dataset.odcBridge? bridge(cfg.ip) : new WebSocket("ws://"+cfg.ip+":8765/socket.io/?EIO=4&transport=websocket"); }
  catch(e){ O.want=false; status("This browser blocks the board connection. Try Chrome on Android or a computer."); return; }
  status("Connecting...");
  O.ws.onmessage=e=>frame(String(e.data));
  O.quiet=setTimeout(again,10000); /* give up on a silent attempt and retry */
  O.ws.onclose=again;
}
function frame(f){
  clearTimeout(O.quiet); O.quiet=setTimeout(again,O.silence+2000);
  if(f[0]==="0"){
    try{ const h=JSON.parse(f.slice(1)); O.silence=(h.pingInterval+h.pingTimeout)||45000; }catch(e){}
    return send("40");
  }
  if(f==="2") return send("3");
  if(f==="1"||f.startsWith("41")) return again();
  if(f.startsWith("44")){ O.want=false; drop(); return status("The board refused the connection."); }
  if(f.startsWith("40")){
    O.retry=0;
    emit("subscribe",{userId:0,deviceGuid:cfg.guid});
    command("info");
    command("Sensitivity",{level:"HIGH"});
    command("DartboardDimensions",{dimensions:DIMS});
    command("StartGame",{saveAllImages:false});
    return status("Connected. Throw when ready.");
  }
  if(!f.startsWith("42")) return;
  let ev,d;
  try{ [ev,d]=JSON.parse(f.slice(2)); if(typeof d==="string") d=JSON.parse(d); }catch(e){ return; }
  if(ev==="device_not_connected"){ O.want=false; drop(); return status("The server did not recognise this board. Enter its GUID and connect again."); }
  if(ev==="device_disconnected") return status("The board has gone offline.");
  if(ev==="device_connected") return status("Connected. Throw when ready.");
  if(!d) return;
  if(d.responseType==="throw") dart(d);
  else if(d.responseType==="remove_darts") status("Pull your darts.");
  else if(d.responseType==="playerchange") pulled();
}

function read(d){
  if(d.isBounceout) return {score:0,label:"MISS"};
  const hit=String(d.fieldHit).trim().toUpperCase(), m=Number(d.multiplier);
  if(["DBULL","BULLSEYE","INNERBULL","50"].includes(hit)) return {score:50,label:"BULL"};
  if(["BULL","SBULL","OUTERBULL","25"].includes(hit)) return m===2?{score:50,label:"BULL"}:{score:25,label:"25"};
  if(["MISS","M","0"].includes(hit)) return {score:0,label:"MISS"};
  const n=Number(hit);
  if(!(Number.isInteger(n)&&n>=1&&n<=20&&[1,2,3].includes(m))) return null;
  return {score:n*m,label:["","D","T"][m-1]+n};
}
const myThrow=()=>!window.botTurn?.()&&(!NET.on||(NET.ready&&S.turn===NET.me));
function add(t){
  S.visit.push(t); S.darts.push({label:t.label}); render();
  if(NET.on) netSend();
}
function dart(d){
  const i=Number(d.dartIndex);
  if(O.locked||!myThrow()||S.visit.length>=3||![0,1,2].includes(i)||O.seen.has(i)) return;
  const t=read(d);
  if(!t){ shout("Dart not read, tap it in"); return; }
  O.seen.add(i); add(t); shout(t.label+" for "+t.score);
  const left=S.score[S.turn]-S.visit.reduce((a,x)=>a+x.score,0);
  /* three darts, a checkout or a bust all finish the visit */
  if(S.visit.length===3||left<=1){
    O.locked=true; command("AllThrown");
    const turn=S.turn, visit=S.visit;
    setTimeout(()=>{ if(S.turn===turn&&S.visit===visit&&visit.length) endVisit(); },800);
  }
}
/* darts pulled: anything the board did not see was a miss */
function pulled(){
  if(!O.locked&&O.seen.size&&S.visit.length&&myThrow()){
    while(S.visit.length<3) add({score:0,label:"MISS"});
    endVisit();
  }
  O.seen.clear(); O.locked=false;
  status("Connected. Throw when ready.");
}

const baseEnd=endVisit, baseNew=newMatch, baseRender=render;
endVisit=()=>{
  if(O.seen.size&&!O.locked&&myThrow()){ O.locked=true; command("AllThrown"); }
  baseEnd();
};
newMatch=()=>{ baseNew(); O.seen.clear(); O.locked=false; command("StartGame",{saveAllImages:false}); };
/* the full-screen online view has no dart slots, so show them beside the score */
render=()=>{
  baseRender();
  const em=panels[S.turn]&&panels[S.turn].querySelector("em");
  if(em&&S.visit.length) em.textContent=S.visit.map(d=>d.label).join("  ");
};
buildPad(); $("newMatch").onclick=newMatch;

function button(){ $("omBtn").textContent=O.want?"Disconnect board":"Connect board"; }
$("omBtn").onclick=()=>{
  if(O.want){ command("Interrupt"); O.want=cfg.on=false; save(); drop(); status("Not connected"); return button(); }
  const ip=$("omIp").value.trim();
  if(!validIp(ip)) return status("Enter the board's home network address, such as 192.168.1.50.");
  cfg={ip,guid:$("omGuid").value.trim(),on:true}; save();
  O.want=true; O.retry=0; O.seen.clear(); O.locked=false; open(); button();
};
$("omPull").onclick=()=>{ command("ForcePlayerChange"); pulled(); };
if(cfg.on&&validIp(cfg.ip)){ O.want=true; open(); button(); }
})();

/* Find my board. Step 1: a quick web request shows which addresses answer at all.
   Step 2: only those are asked for the OMNI hello. Stops at the first board. */
(()=>{
  const btn=document.createElement("button"), msg=$("omMsg");
  btn.className="btn quiet"; btn.textContent="Find my board";
  $("omIp").closest("label").before(btn);
  let run=0;
  const ping=async(ip,ms)=>{
    const stop=new AbortController(), t=setTimeout(()=>stop.abort(),ms);
    try{ await fetch("http://"+ip+":8765/",{mode:"no-cors",cache:"no-store",targetAddressSpace:"local",signal:stop.signal}); return true; }
    catch(e){ return false; }
    finally{ clearTimeout(t); }
  };
  const isOmni=ip=>new Promise(done=>{
    let ws;
    const end=ok=>{ clearTimeout(t); if(ws){ ws.onmessage=ws.onerror=ws.onclose=null; ws.close(); } done(ok); };
    const t=setTimeout(()=>end(false),4000);
    try{ ws=new WebSocket("ws://"+ip+":8765/socket.io/?EIO=4&transport=websocket"); }catch(e){ return end(false); }
    ws.onmessage=e=>end(String(e.data).startsWith("0{"));
    ws.onerror=ws.onclose=()=>end(false);
  });
  const stop=()=>{ run++; btn.textContent="Find my board"; };
  $("omBtn").addEventListener("click",stop);
  btn.onclick=async()=>{
    if(btn.textContent!=="Find my board"){ stop(); msg.textContent="Search stopped."; return; }
    if($("omBtn").textContent!=="Connect board"){ msg.textContent="Disconnect the board first."; return; }
    const me=++run; btn.textContent="Stop searching";
    msg.textContent="If your browser asks, tap Allow.";
    await ping("192.168.0.1",8000); /* gives time to answer the permission question */
    const last=$("omIp").value.replace(/\d+$/,"");
    const nets=[...new Set([last,"192.168.0.","192.168.1.","192.168.4.","10.0.0."])].filter(n=>/^(192\.168\.\d+|10\.\d+\.\d+)\.$/.test(n));
    for(const net of nets){
      for(let i=1;i<255;i+=64){
        if(me!==run) return;
        msg.textContent="Searching "+net+"x ("+Math.round(i/254*100)+"%)";
        const ips=Array.from({length:Math.min(64,255-i)},(_,k)=>net+(i+k));
        const up=await Promise.all(ips.map(ip=>ping(ip,1500)));
        const maybe=ips.filter((_,k)=>up[k]);
        for(let j=0;j<maybe.length;j+=16){
          if(me!==run) return;
          const some=maybe.slice(j,j+16), ok=await Promise.all(some.map(isOmni));
          const hit=some[ok.indexOf(true)];
          if(hit&&me===run){ $("omIp").value=hit; $("omBtn").click(); return; }
        }
      }
    }
    stop(); msg.textContent="No board found. Check it is on and on this Wi-Fi, or type its IP.";
  };
})();
