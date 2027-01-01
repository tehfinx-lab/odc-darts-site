// ==UserScript==
// @name        ODC iPhone board test
// @match       https://onlinedartscircuit.co.uk/iphone-test.html*
// @grant       GM.xmlHttpRequest
// ==/UserScript==
(()=>{
const go=document.createElement("button"), out=document.getElementById("out");
go.textContent="Test with add-on"; go.style.cssText="font-size:20px;padding:12px 18px";
out.before(go);
go.onclick=async()=>{
  const ip=document.getElementById("ip").value.replace(/,/g,".").replace(/\s/g,"");
  if(!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)){ out.textContent="Type the board IP first"; return; }
  out.textContent="Testing "+ip+"...";
  try{
    const r=await GM.xmlHttpRequest({method:"GET",url:"http://"+ip+":8765/socket.io/?EIO=4&transport=polling",timeout:10000});
    out.textContent=r.status?"REACHED THE BOARD\nStatus "+r.status+"\n"+String(r.responseText).slice(0,60):"Failed: no answer";
  }catch(e){ out.textContent="Failed: "+(e.message||e.statusText||"no answer"); }
};
const find=document.createElement("button"); find.textContent="Find my board"; find.style.cssText=go.style.cssText+";margin-right:8px"; go.before(find);
const ask=async ip=>{ try{ const r=await GM.xmlHttpRequest({method:"GET",url:"http://"+ip+":8765/socket.io/?EIO=4&transport=polling",timeout:2000});
  return r.status===426||String(r.responseText).startsWith("0{"); }catch(e){ return false; } };
find.onclick=async()=>{
  find.disabled=true;
  for(const net of ["192.168.0.","192.168.1.","192.168.4.","10.0.0."]){
    for(let i=1;i<255;i+=32){
      out.textContent="Searching "+net+"x ("+Math.round(i/2.54)+"%). Keep this page open.";
      const ips=Array.from({length:Math.min(32,255-i)},(_,k)=>net+(i+k)), ok=await Promise.all(ips.map(ask)), hit=ips[ok.indexOf(true)];
      if(hit){ document.getElementById("ip").value=hit; find.disabled=false; return go.onclick(); }
    }
  }
  find.disabled=false; out.textContent="No board found. Check it is on and on the same Wi-Fi.";
};
})();
