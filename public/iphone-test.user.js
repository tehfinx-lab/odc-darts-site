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
})();
