// ==UserScript==
// @name        ODC OMNI for iPhone
// @match       *://*.onlinedartscircuit.co.uk/odc-play*
// @grant       GM.xmlHttpRequest
// @inject-into content
// @run-at      document-start
// ==/UserScript==
(()=>{
const base=ip=>"http://"+ip+":8765/socket.io/?EIO=4&transport=polling";
const ask=(method,url,data,timeout)=>new Promise((ok,no)=>{
  const t=setTimeout(()=>no(new Error("timeout")),timeout);
  Promise.resolve(GM.xmlHttpRequest({method,url,data,timeout,headers:data?{"Content-Type":"text/plain;charset=UTF-8"}:{}}))
    .then(r=>{ clearTimeout(t); ok(r); },e=>{ clearTimeout(t); no(e); });
});
const local=ip=>/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)[\d.]+$/.test(ip);
document.documentElement.dataset.odcBridge="1";
let live=null;
const tell=(c,type,data)=>{ if(c===live) window.postMessage({odc:"from",id:c.id,type,data},location.origin); };
async function run(c){
  try{
    const hello=String((await ask("GET",base(c.ip),null,8000)).responseText);
    c.url=base(c.ip)+"&sid="+encodeURIComponent(JSON.parse(hello.slice(1)).sid);
    tell(c,"data",hello);
    while(c===live){
      const r=await ask("GET",c.url,null,60000);
      if(r.status!==200) throw new Error("closed");
      String(r.responseText).split("\x1e").forEach(p=>tell(c,"data",p));
    }
  }catch(e){ tell(c,"close"); }
}
window.addEventListener("message",e=>{
  const m=e.data;
  if(e.source!==window||!m||m.odc!=="to"||!local(m.ip)) return;
  if(m.type==="open"){ live={id:m.id,ip:m.ip,queue:Promise.resolve()}; run(live); }
  else if(live&&m.id===live.id){
    const c=live;
    if(m.type==="close") live=null;
    else c.queue=c.queue.then(()=>ask("POST",c.url,String(m.data),8000)).catch(()=>tell(c,"close"));
  }
});
/* Find my board, through the add-on, a few addresses at a time */
const isBoard=ip=>ask("GET",base(ip),null,4000).then(r=>String(r.responseText).startsWith("0{"),()=>false);
document.addEventListener("click",async e=>{
  const btn=e.target.closest&&e.target.closest("button");
  if(!btn||btn.textContent!=="Find my board") return;
  e.stopImmediatePropagation(); btn.disabled=true;
  const msg=document.getElementById("omMsg"), box=document.getElementById("omIp"), last=box.value.replace(/\d+$/,"");
  let found="";
  for(const net of [...new Set([last,"192.168.0.","192.168.1.","192.168.4.","10.0.0."])].filter(n=>local(n+"1"))){
    for(let i=1;i<255&&!found;i+=12){
      msg.textContent="Searching "+net+"x ("+Math.round(i/2.54)+"%). Keep this page open.";
      const ips=Array.from({length:Math.min(12,255-i)},(_,k)=>net+(i+k)), ok=await Promise.all(ips.map(isBoard));
      found=ips[ok.indexOf(true)]||"";
    }
    if(found) break;
  }
  btn.disabled=false;
  if(!found){ msg.textContent="No board found. Check it is on and on this Wi-Fi."; return; }
  box.value=found; document.getElementById("omBtn").click();
},true);
})();
