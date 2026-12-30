/* Solo practice and bot opponent for ODC Play. Load after omni.js. */
(()=>{
const RING_B=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function aim(left){
  if(left===50) return {n:25,m:2};
  if(left<=40) return left%2===0?{n:left/2,m:2}:{n:left>32?left-32:left>16?left-16:1,m:1};
  if(left<=60) return {n:left-40,m:1};
  return left<=62?{n:19,m:3}:{n:20,m:3};
}
function throwAt(t,sd){
  const r0=t.n===25?0:t.m===3?103:t.m===2?166:135, a0=t.n===25?0:RING_B.indexOf(t.n)*Math.PI/10;
  const g=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random())*sd;
  const x=r0*Math.sin(a0)+g(), y=r0*Math.cos(a0)+g(), r=Math.hypot(x,y);
  if(r<=6.35) return {score:50,label:"BULL"};
  if(r<=16) return {score:25,label:"25"};
  if(r>170) return {score:0,label:"MISS"};
  const n=RING_B[((Math.round(Math.atan2(x,y)/(Math.PI/10))%20)+20)%20];
  const m=r>=162?2:r>=99&&r<=107?3:1;
  return {score:n*m,label:["","D","T"][m-1]+n};
}
const SD={30:28.3,40:20.5,50:16.2,60:13.3,70:11,80:9.2,90:7.6};
window.botSD=SD;
let mode="two", timer=null;
const label=document.createElement("label"); label.className="field"; label.style.margin="0";
label.innerHTML='<span>Game type</span><select id="inMode"><option value="two">Two players</option><option value="solo">Solo practice</option>'
  +Object.keys(SD).map(a=>'<option value="'+a+'">Bot, about '+a+' average</option>').join("")+'</select>';
$("inP0").closest("label").before(label);

const over=()=>Math.max(...S.legs)>=Math.ceil(S.bestOf/2);
const botTurn=()=>!NET.on&&SD[mode]!==undefined&&S.turn===1&&!over();
const base={add:addDart,undo:undoDart,end:endVisit,total:enterTotal,cam:acceptDart,start:newMatch,render,stats:renderStats};
/* the person cannot score while the bot is throwing; the OMNI script checks this too */
const guard=fn=>(...a)=>{ if(botTurn()){ shout("The bot is throwing"); return; } return fn(...a); };
window.botTurn=botTurn;
addDart=guard(base.add); undoDart=guard(base.undo); enterTotal=guard(base.total);
acceptDart=(...a)=>{ if(!botTurn()) base.cam(...a); };
function finish(){
  base.end();
  if(mode==="solo"&&!NET.on&&S.turn!==0){ S.turn=0; render(); }
}
endVisit=guard(finish);

function botDart(match){
  timer=null;
  if(match!==S.history||!botTurn()) return;
  const left=S.score[1]-S.visit.reduce((a,d)=>a+d.score,0);
  if(S.visit.length>=3||(S.visit.length&&left<=1)){ finish(); return; }
  S.visit.push(throwAt(aim(left),SD[mode])); render();
}
render=()=>{
  base.render();
  if(botTurn()&&!timer) timer=setTimeout(botDart,900,S.history);
};
/* match figures are about you, not the bot */
renderStats=()=>{
  if(NET.on||mode==="two") return base.stats();
  const keep={history:S.history,first9:S.first9,checkouts:S.checkouts,coAttempts:S.coAttempts,legDarts:S.legDarts};
  S.history=keep.history.filter(h=>h.p===0); S.first9=[keep.first9[0],[]];
  S.checkouts=[keep.checkouts[0],0]; S.coAttempts=[keep.coAttempts[0],0];
  S.legDarts=keep.legDarts.filter(l=>l.p===0);
  base.stats(); Object.assign(S,keep);
};
newMatch=()=>{
  clearTimeout(timer); timer=null;
  mode=NET.on?"two":$("inMode").value;
  const me=S.profile.name||(S.user&&(S.user.global_name||S.user.username));
  if(mode!=="two"&&me&&$("inP0").value==="Player 1") $("inP0").value=me;
  if(SD[mode]) $("inP1").value="Bot "+mode;
  else if($("inP1").value.startsWith("Bot ")) $("inP1").value="Player 2";
  $("side1").style.display=mode==="solo"?"none":"";
  base.start();
};
$("newMatch").onclick=newMatch; $("vEnter").onclick=enterTotal; buildPad();
})();
