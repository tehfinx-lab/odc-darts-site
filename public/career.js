/* ODC Career: seasons, knockouts, rankings and promotion. Load after bot.js. */
(()=>{
/* name, rival average low and high, legs (early, final), prize multiplier */
const TIERS=[["Pub League",32,45,3,3,1],["County Tour",42,55,3,5,3],["Open Circuit",52,65,5,5,8],["Challenge Tour",62,74,5,7,20],["Pro Tour",72,90,7,9,60]];
const EVENTS=[["League night",0],["The Autumn Open",1],["League night",0],["The Winter Classic",1],["League night",0],["Championship",2]];
const NAMES=["Kev “The Anvil” Doyle","Shaz Murray","Big Tam Reid","Lee “Tops” Carter","Priya Shah","Mick the Milkman","Jonno Price","Gemma “Ice” Walsh","Stevie Nolan","Old Harry Finch","Dougie Baird","Nat “Rocket” Ellis","Pete Sandhu","Rhona Kirk"];
const ROUNDS=["Quarter-final","Semi-final","Final"];
let C=null, live=null, note="";
try{ C=JSON.parse(Store.get("odc:career")||"null"); }catch(e){}
const save=()=>Store.set("odc:career",JSON.stringify(C));
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
const beats=(a,b)=>Math.random()<1/(1+10**((b.avg-a.avg)/14))?a:b;
const me=()=>C.table.find(p=>p.me);
const ranked=()=>[...C.table].sort((a,b)=>b.pts-a.pts||b.avg-a.avg);

function newSeason(){
  const [,lo,hi]=TIERS[C.tier];
  C.table=shuffle(NAMES).slice(0,7).map((n,i)=>({n,avg:Math.round(lo+(hi-lo)*i/6),pts:0}));
  C.table.push({n:C.name,me:true,avg:(lo+hi)/2,pts:0});
  C.event=0; C.run=null;
}
function create(name,tier){
  C={name,tier,season:1,money:0,w:0,l:0,form:"",titles:[],best:{avg:0,out:0,leg:0,tons:0}};
  newSeason(); save(); paint();
}
function newRun(){
  const kind=EVENTS[C.event][1], order=shuffle(C.table.map((_,i)=>i));
  if(!kind){ const i=C.table.indexOf(me()), at=order.indexOf(i); order.splice(at,1); order.unshift(i); }
  C.run={round:0,left:order};
}
const opponent=()=>{ const l=C.run.left, i=l.indexOf(C.table.indexOf(me())); return C.table[l[i^1]]; };

/* my result decides my match; every other tie in the round is simulated */
function result(won){
  const [ev,kind]=EVENTS[C.event], mine=C.table.indexOf(me()), mult=TIERS[C.tier][5];
  const through=[], l=C.run.left, step=kind===2?2:1;
  for(let i=0;i<l.length;i+=2){
    const a=l[i], b=l[i+1];
    let w=beats(C.table[a],C.table[b])===C.table[a]?a:b;
    if(a===mine||b===mine) w=won?mine:(a===mine?b:a);
    through.push(w);
    if(!kind) C.table[w].pts+=100; else C.table[w].pts+=[100,100,150][C.run.round]*step;
  }
  if(won){ C.w++; C.money+=50*mult; } else C.l++;
  C.form=(C.form+(won?"W":"L")).slice(-5);
  C.run.left=through; C.run.round++;
  note=won?"You won.":"You lost.";
  if(kind && won && through.length>1){ note+=" You’re into the "+ROUNDS[C.run.round].toLowerCase()+"."; save(); return; }
  if(kind){
    /* knocked out, or won it: finish the rest of the bracket */
    let left=through;
    while(left.length>1){
      const next=[];
      for(let i=0;i<left.length;i+=2){ const w=beats(C.table[left[i]],C.table[left[i+1]])===C.table[left[i]]?left[i]:left[i+1]; next.push(w); C.table[w].pts+=[100,100,150][C.run.round]*step; }
      left=next; C.run.round++;
    }
    if(left[0]===mine){ C.titles.push(ev+", "+TIERS[C.tier][0]+" S"+C.season); C.money+=250*mult*step; note="Champion! You won "+ev+"."; }
    else note+=" "+C.table[left[0]].n+" won "+ev+".";
  }
  C.run=null; C.event++;
  if(C.event===EVENTS.length) endSeason();
  save();
}
function endSeason(){
  const pos=ranked().findIndex(p=>p.me)+1, old=C.tier;
  note+=" Season over: you finished "+pos+" of 8.";
  if(pos===1) C.titles.push(TIERS[old][0]+(old===4?" World Number One":" winner")+", S"+C.season);
  if(pos<=2&&old<4){ C.tier++; note+=" Promoted to the "+TIERS[C.tier][0]+"!"; }
  if(pos>=7&&old>0){ C.tier--; note+=" Relegated to the "+TIERS[C.tier][0]+"."; }
  C.season++; newSeason();
}

/* ---------- playing a match ---------- */
const pick=(id,v)=>{ const s=$(id); if(![...s.options].some(o=>o.value===String(v))) s.add(new Option(v,v)); s.value=v; };
function play(){
  if(NET.on){ note="Leave your online match first."; return paint(); }
  if(!C.run) newRun();
  const o=opponent(), t=TIERS[C.tier], sd=window.botSD, a=o.avg;
  const lo=Math.min(80,Math.max(30,Math.floor(a/10)*10));
  sd[a]=sd[lo]+(sd[lo+10]-sd[lo])*(a-lo)/10;
  const legs=EVENTS[C.event][1]&&C.run.left.length===2?t[4]:t[3];
  pick("inMode",a); pick("inStart",501); pick("inLegs",legs); $("inP0").value=C.name;
  newMatch();
  S.names[1]=o.n; live={match:S.history,pts:0,darts:0}; render();
}
const baseEnd=endVisit;
endVisit=()=>{
  if(live&&live.match===S.history&&S.turn===0&&S.visit.length&&!window.botTurn()){
    const sum=S.visit.reduce((x,d)=>x+d.score,0), before=S.score[0], after=before-sum, label=S.visit[S.visit.length-1].label;
    const out=after===0&&(label[0]==="D"||label==="BULL"), bust=!out&&after<2;
    live.darts+=S.visit.length;
    if(!bust){ live.pts+=sum; if(sum===180) C.best.tons++; }
    if(out){ const n=S.dartsThisLeg[0]+S.visit.length; C.best.out=Math.max(C.best.out,before); if(!C.best.leg||n<C.best.leg) C.best.leg=n; }
  }
  baseEnd();
};
const baseRender=render;
render=()=>{
  baseRender();
  if(!live||live.match!==S.history||Math.max(...S.legs)<Math.ceil(S.bestOf/2)) return;
  const won=S.legs[0]>S.legs[1], score=S.legs[0]+"–"+S.legs[1], avg=live.darts?live.pts/live.darts*3:0;
  live=null;
  C.best.avg=Math.max(C.best.avg,avg);
  result(won); note=note+" ("+score+", your average "+avg.toFixed(1)+")";
  setTimeout(()=>show("career"),1500);
};

/* ---------- screen ---------- */
const view=document.createElement("section"); view.id="v-career"; view.className="hide";
document.querySelector("main").append(view);
const esc=s=>String(s).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
const panel=(h,body)=>'<div class="panel"><h2>'+h+'</h2>'+body+'</div>';
function paint(){
  if(!C){
    const avg=S.career.darts?S.career.points/S.career.darts*3:0, sug=avg>=60?2:avg>=47?1:0;
    view.innerHTML=panel("Start your career",'<label class="field"><span>Your name</span><input id="crName" maxlength="24"></label><label class="field"><span>Where do you start?</span><select id="crTier">'+TIERS.slice(0,3).map((t,i)=>'<option value="'+i+'"'+(i===sug?" selected":"")+'>'+t[0]+' (rivals average '+t[1]+' to '+t[2]+')</option>').join("")+'</select></label><button class="btn" id="crGo">Begin</button>');
    $("crName").value=S.profile.name||(S.user&&(S.user.global_name||S.user.username))||"";
    $("crGo").onclick=()=>create($("crName").value.trim()||"You",+$("crTier").value);
    return;
  }
  if(!C.run) newRun();
  const [ev,kind]=EVENTS[C.event], o=opponent(), t=TIERS[C.tier];
  const b=C.best, badges=[["First win",C.w],["First title",C.titles.length],["180 club",b.tons],["Ton-plus checkout",b.out>=100],["18-dart leg",b.leg&&b.leg<=18],["70 average",b.avg>=70],["Pro Tour card",C.tier===4]].filter(x=>x[1]).map(x=>x[0]);
  view.innerHTML=(note?panel("Result","<p>"+esc(note)+"</p>"):"")
  +panel(t[0]+" · Season "+C.season,'<p class="lede">Event '+(C.event+1)+' of '+EVENTS.length+': <b>'+ev+'</b>'+(kind?" · "+ROUNDS[C.run.round]:"")+'</p><p>Next: <b>'+esc(o.n)+'</b>, averages about '+o.avg+'. 501, best of '+(kind&&C.run.left.length===2?t[4]:t[3])+'.</p><button class="btn" id="crPlay">Play match</button>')
  +panel("Rankings",'<p class="lede">Top 2 go up, bottom 2 go down.</p>'+ranked().map((p,i)=>'<div style="display:flex;justify-content:space-between;padding:4px 0'+(p.me?";color:#ebd7aa;font-weight:700":"")+'"><span>'+(i+1)+". "+esc(p.n)+'</span><span>'+p.pts+'</span></div>').join(""))
  +panel(esc(C.name),'<p>Won '+C.w+', lost '+C.l+' · Form '+(C.form||"–")+'<br>Prize money £'+C.money.toLocaleString("en-GB")+'<br>Best average '+(b.avg?b.avg.toFixed(1):"–")+' · Checkout '+(b.out||"–")+' · Leg '+(b.leg?b.leg+" darts":"–")+' · 180s '+b.tons+'</p><p>'+(C.titles.length?"🏆 "+C.titles.map(esc).join("<br>🏆 "):"No trophies yet.")+'</p><p class="lede">'+badges.join(" · ")+'</p><button class="btn quiet" id="crReset">Delete career</button>');
  $("crPlay").onclick=()=>{ note=""; play(); };
  let sure=false;
  $("crReset").onclick=e=>{ if(!sure){ sure=true; e.target.textContent="Tap again to delete"; return; } C=null; live=null; note=""; save(); paint(); };
}
const baseShow=show;
show=v=>{ baseShow(v); view.classList.toggle("hide",v!=="career"); if(v==="career") paint(); };
const tile=document.createElement("button");
tile.innerHTML="<b>Career</b>Pub league to Pro Tour"; tile.onclick=()=>show("career");
document.querySelector("#v-home .tiles").prepend(tile);
buildPad();
})();
