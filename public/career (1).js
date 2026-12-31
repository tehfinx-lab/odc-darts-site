/* ODC Career: weekly events with entry fees, training, a road to the Tour. Load after bot.js. */
(()=>{
/* name, rival offset from your level, entry, winner's prize, rounds, legs, goal text, goal count, event name */
const STAGES=[
 ["The Pub",-4,2,40,4,3,"Win 2 knockout matches and the landlord picks you for the team.",2,"Tuesday Knockout"],
 ["The League",0,4,80,3,3,"Win 4 matches to earn a county trial.",4,"League Night"],
 ["The County",3,8,150,3,5,"Win 5 matches to take on the circuit.",5,"County Fixture"],
 ["The Circuit",6,20,500,4,5,"Reach 2 finals to qualify for Card School.",2,"Circuit Open"],
 ["Card School",9,50,1000,4,7,"Win one Card School to earn your Tour Card.",1,"Card School"],
 ["The Tour",12,0,5000,5,7,"Win the World Championship in week 20.",1,"Pro Tour Event"]];
const WEEKS=20, ROUND=["Last 32","Last 16","Quarter-final","Semi-final","Final"];
const POOL=["Kev Doyle","Shaz Murray","Tam Reid","Lee Carter","Priya Shah","Mick Lowe","Jonno Price","Gemma Walsh","Stevie Nolan","Harry Finch","Dougie Baird","Nat Ellis","Pete Sandhu","Rhona Kirk"];
const RIVAL="Jordan Blake", COACH="Maggie Shaw", BOSS="Baz Holloway";
const DRILLS=[["Bob’s 27",30,"Three darts at every double from 1 to 20. Start on 27."],["Treble 20s",9,"30 darts at treble 20. Count your hits."],["Around the clock",30,"Hit 1 to 20 in order. Enter 60 minus the darts used."]];
const SPONSORS=[["Chalk & Co",50,25],["Bullseye Brewery",200,100],["Northwire Flights",600,300],["Apex Tungsten",1500,900]];
let C=null, live=null, tab="home", open=-1;
try{ const d=JSON.parse(Store.get("odc:career")||"null"); if(d&&d.v===2) C=d; }catch(e){}
const save=()=>Store.set("odc:career",JSON.stringify(C));
const clamp=n=>Math.max(30,Math.min(90,Math.round(n)));
const rnd=a=>a[Math.random()*a.length|0];
const mail=(from,h,b,offer)=>{ C.mail.unshift({from,h,b,offer,new:1,wk:C.week}); C.mail=C.mail.slice(0,30); };
const stage=()=>STAGES[C.stage];
const finale=()=>C.week===WEEKS;
const fee=()=>finale()?0:stage()[2];
const eventName=()=>finale()?(C.stage===5?"World Championship":stage()[0].replace("The ","")+" Championship"):stage()[8];
const prize=()=>stage()[3]*(finale()?3:1);

function create(name,level,diff){
  C={v:2,name,level,diff,season:1,week:1,stage:0,prog:0,bank:50,fans:0,sharp:50,w:0,l:0,form:"",titles:[],mail:[],sponsor:0,offered:0,trained:0,run:null,
     best:{avg:0,out:0,leg:0,tons:0},rival:[0,0],table:[...POOL].sort(()=>Math.random()-.5).slice(0,7).map(n=>({n,pts:0})),pts:0,
     look:{nick:"The Newcomer",shirt:"#146c42",skin:"#f1c7a3",hair:"#5a3a22",style:"short",beard:"none"}};
  mail(COACH,"Welcome","Each week I’ll set you a drill, "+name+". Training builds confidence, and sponsors notice that.");
  mail(BOSS,"You’re on the board","Tuesday’s knockout is £2 to enter. Win two matches and I’ll pick you for the team.");
  save(); paint();
}
function opponent(){
  const r=C.run, last=r.round===stage()[4]-1;
  r.opp=r.opp||((Math.random()<(last?.5:.2))?RIVAL:rnd(POOL));
  r.avg=r.avg||clamp(C.level+C.diff+stage()[1]+r.round*1.5+(r.opp===RIVAL?3:0)+(finale()?4:0)+Math.random()*4-2);
  return r;
}
function nextWeek(){
  C.table.forEach(p=>p.pts+=rnd([0,0,1,2,3]));
  C.week++; C.run=null;
  if(C.week>WEEKS){
    const pos=1+C.table.filter(p=>p.pts>C.pts).length;
    mail(BOSS,"Season "+C.season+" awards","You finished "+pos+" of 8 in the table with "+C.w+" career wins.");
    if(pos===1) C.titles.push("Table winner, S"+C.season);
    C.season++; C.week=1; C.pts=0; C.table.forEach(p=>p.pts=0);
  }
  save();
}
function enter(){ if(C.bank<fee()) return; C.bank-=fee(); C.run={round:0}; save(); play(); }
function result(won,avg){
  const r=C.run, rounds=stage()[4], final=r.round===rounds-1, i=C.stage;
  C.form=(C.form+(won?"W":"L")).slice(-5);
  if(r.opp===RIVAL) C.rival[won?0:1]++;
  if(won){ C.w++; C.pts+=2; C.fans+=5*(i+1); if(i<3||i===4&&final) C.prog+=i===4?1:1; }
  else C.l++;
  if(i===3&&final) C.prog++;
  /* your level follows how you actually throw */
  if(avg) C.level=Math.round((C.level*4+avg)/5*10)/10;
  if(C.sponsor&&won) C.bank+=SPONSORS[C.sponsor-1][2];
  mail(r.opp===RIVAL?RIVAL:COACH,won?"You beat "+r.opp:r.opp+" knocked you out",(won?"Good win":"Unlucky")+". You averaged "+avg.toFixed(1)+"."+(C.sponsor&&won?" Sponsor bonus £"+SPONSORS[C.sponsor-1][2]+" paid.":""));
  const champ=won&&final, worlds=champ&&finale()&&i===5;
  if(champ){ C.bank+=prize(); C.fans+=50*(i+1); C.titles.push(eventName()+", S"+C.season); mail(BOSS,"Champion!","You won the "+eventName()+" and £"+prize()+"."); }
  else if(!won&&final){ C.bank+=Math.round(prize()/4); }
  if(i<5&&C.prog>=stage()[7]){ C.stage++; C.prog=0; mail(BOSS,"Moving up","You’ve earned your place: "+stage()[0]+". "+stage()[6]); C.run=null; nextWeek(); }
  else if(won&&!final){ r.round++; r.opp=r.avg=null; }
  else nextWeek();
  if(worlds) mail(COACH,"Champion of the world","From the pub to the top. Take a bow.");
  const s=SPONSORS[C.offered];
  if(s&&C.fans>=s[1]&&C.sharp>=50){ C.offered++; mail(s[0],"A sponsorship offer","We’ll pay £"+s[2]+" for every match you win.",C.offered); }
  save();
}

/* ---------- playing a match ---------- */
const pick=(id,v)=>{ const s=$(id); if(![...s.options].some(o=>o.value===String(v))) s.add(new Option(v,v)); s.value=v; };
/* career games stay out of your real stats */
const restore=()=>{ if(live){ S.career=live.real; saveLocal(); live=null; } };
function play(){
  if(NET.on){ alertLine="Leave your online match first."; return paint(); }
  restore();
  const r=opponent(), a=r.avg, sd=window.botSD, lo=Math.min(80,Math.floor(a/10)*10);
  sd[a]=sd[lo]+(sd[lo+10]-sd[lo])*(a-lo)/10;
  pick("inMode",a); pick("inStart",501); pick("inLegs",stage()[5]); $("inP0").value=C.name;
  const real=JSON.parse(JSON.stringify(S.career));
  newMatch(); S.names[1]=r.opp; live={match:S.history,real,pts:0,darts:0}; save(); render();
}
let alertLine="";
const baseNew=newMatch;
newMatch=()=>{ restore(); baseNew(); };
$("newMatch").onclick=newMatch;
const baseEnd=endVisit;
endVisit=()=>{
  if(live&&live.match===S.history&&S.turn===0&&S.visit.length&&!window.botTurn()){
    const sum=S.visit.reduce((x,d)=>x+d.score,0), before=S.score[0], l=S.visit[S.visit.length-1].label;
    const out=before===sum&&(l[0]==="D"||l==="BULL"), bust=!out&&before-sum<2;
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
  const won=S.legs[0]>S.legs[1], avg=live.darts?live.pts/live.darts*3:0;
  C.best.avg=Math.max(C.best.avg,avg);
  restore(); result(won,avg); tab="home";
  setTimeout(()=>show("career"),1500);
};

/* ---------- screens ---------- */
const view=document.createElement("div"); view.id="v-career"; view.className="hide"; document.body.append(view);
const css=document.createElement("style");
css.textContent=`
#v-career{position:fixed;inset:0;z-index:900;display:flex;flex-direction:column;color:#fff;font:15px/1.45 var(--body);
 background:radial-gradient(80% 40% at 100% 0,#14402a,transparent),#030c08}
#v-career.hide{display:none}
#v-career h2,#v-career h3,.cbtn,.cnav button,.eyebrow{font-family:var(--display);text-transform:uppercase;letter-spacing:.06em;margin:0;font-style:normal}
.chead{display:flex;justify-content:space-between;align-items:center;padding:12px 16px}
.chead b{white-space:nowrap;font:900 19px var(--display);letter-spacing:.08em;color:#fff}.chead b i{color:#ebd7aa;font-style:normal}
.round{width:48px;height:48px;border-radius:50%;background:#ffffff0d;border:1px solid #ffffff1f;color:#fff;font-size:20px;position:relative;cursor:pointer}
.round em{position:absolute;top:-4px;right:-4px;background:#ff5468;border-radius:20px;font:700 12px var(--body);padding:1px 7px}
.cbody{flex:1;overflow:auto;padding:4px 14px 20px}.cwrap{max-width:1000px;margin:auto;columns:2 380px;column-gap:14px}
.cc{break-inside:avoid;margin-bottom:14px;background:#0a1c14;border:1px solid #ffffff1a;border-radius:12px;padding:18px}
.cc h3{font-size:22px;display:flex;justify-content:space-between;margin-bottom:12px}.cc h3 small,.eyebrow{color:#ebd7aa;font-size:14px;letter-spacing:.18em}
.hero{background:linear-gradient(135deg,color-mix(in srgb,var(--kit) 85%,#000),#0b1a14 75%);border-color:#ebd7aa55}
.hero .who{display:flex;justify-content:space-between;align-items:flex-end}.hero .who>div{min-width:0}#v-career .hero h2{font-size:28px;line-height:1.05;letter-spacing:0;overflow-wrap:break-word}.hero .who svg{width:112px;height:112px}.hero q{color:#ebd7aa;font:italic 800 20px var(--display)}
.four{display:grid;grid-template-columns:repeat(4,1fr);background:#0008;border-radius:16px;margin-top:12px;text-align:center}
.four div{padding:10px 2px}.four b,.facts b{display:block;font:900 24px var(--display)}.four span,.facts span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#93a0b8}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.facts div{border:1px solid #ffffff1a;border-radius:12px;padding:8px 10px}
.next{background:#ebd7aa;color:#10140f;border-style:dashed}.next .eyebrow,.next .facts span{color:#6a5320}.next .facts div{border-color:#0003}.next .row{border-color:#0002}.next .cbtn{background:#030c08;color:#ebd7aa}.next .cbtn.ghost{background:none;color:#10140f;border:1px solid #0005}
.ladder .row i{font-style:normal;width:26px;text-align:center}.ladder .done{opacity:.5}
.next h2{font-size:42px;line-height:.95;margin:4px 0}
.cbtn{width:100%;border:0;border-radius:14px;padding:15px;font-weight:800;font-size:20px;color:#241600;background:#ebd7aa;cursor:pointer}
.cbtn.ghost{background:none;border:1px solid #ffffff30;color:#fff}.cbtn:disabled{opacity:.4}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bar{height:9px;border-radius:9px;background:#ffffff14;overflow:hidden;margin:6px 0 14px}.bar i{display:block;height:100%;background:linear-gradient(90deg,#e0465a,#ebd7aa,#7ce8a0)}
.road{display:grid;grid-template-columns:repeat(6,1fr);text-align:center;font:700 12px var(--display);text-transform:uppercase;color:#7f9389;margin-bottom:10px}
.road i{display:grid;place-items:center;width:40px;height:40px;margin:0 auto 6px;border-radius:50%;border:2px solid #ffffff22;font-style:normal;font-size:18px}
.road .done i{background:#1f5a3a}.road .now{color:#ebd7aa}.road .now i{background:#2b7a4b;border-color:#fff;box-shadow:0 0 18px #ebd7aa88}
.row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid #ffffff14}.row span:last-child{margin-left:auto}.row.on{color:#ebd7aa;font-weight:700}
.mail{display:flex;gap:12px;width:100%;text-align:left;background:#ffffff08;border:1px solid #ffffff14;border-radius:16px;padding:12px;margin-bottom:8px;color:#fff;font:inherit;cursor:pointer}.mail.new{border-color:#ebd7aa88}
.cc input,.cc select{width:100%;padding:12px;border-radius:10px;border:1px solid #ffffff30;background:#0b1020;color:#fff;margin:4px 0 12px}
.cnav{display:flex;margin:0 auto 10px;width:calc(100% - 20px);max-width:600px;border:1px solid #ffffff1f;border-radius:24px;background:#0a1c14;padding:6px}
.cnav button{flex:1;background:none;border:0;border-radius:18px;color:#7f9389;font-weight:800;font-size:11px;letter-spacing:0!important;min-width:0;padding:7px 0;cursor:pointer}.cnav button span{display:block;font-size:20px;line-height:1.2}.cnav .on{color:#ebd7aa;background:#ebd7aa14}`;
document.head.append(css);
const esc=s=>String(s).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
const hash=n=>[...n].reduce((x,c)=>(x*31+c.charCodeAt(0))>>>0,7);
function lookOf(n){
  if(n===C.name) return C.look;
  const h=hash(n), p=(a,k)=>a[(h>>>k)%a.length], woman=/Maggie|Shaz|Priya|Gemma|Rhona|Nat /.test(n);
  return {shirt:p(["#146c42","#1f4fa3","#7a2d8c","#b86a12","#8c1f2b"],2),skin:p(["#f1c7a3","#e0ac84","#b97a50","#8a5533"],5),
    hair:n===COACH?"#b9b9c0":p(["#2a2a2a","#5a3a22","#a0632a","#d9b45b"],8),style:woman?"long":p(["short","short","bald"],11),beard:woman?"none":p(["full","none"],14),specs:n===COACH};
}
function face(n,size,bare){
  const k=lookOf(n);
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 100 100" style="flex:none'+(bare?"":";border-radius:50%;border:2px solid #ffffff55;background:radial-gradient("+k.shirt+",#0b1020)")+'">'
  +(k.style==="long"?'<path d="M24 45c0-36 52-36 52 0l4 34H20z" fill="'+k.hair+'"/>':"")
  +'<path d="M10 100c3-24 18-30 40-30s37 6 40 30z" fill="'+k.shirt+'"/><path d="M42 58h16v16l-8 8-8-8z" fill="'+k.skin+'"/><path d="M38 70l12 14 12-14" fill="none" stroke="#fff" stroke-width="3"/>'
  +'<circle cx="29" cy="45" r="4" fill="'+k.skin+'"/><circle cx="71" cy="45" r="4" fill="'+k.skin+'"/><ellipse cx="50" cy="43" rx="21" ry="24" fill="'+k.skin+'"/>'
  +(k.style==="bald"?"":'<path d="M28 42c-4-32 48-34 44 0-3-13-10-14-20-13-12 1-20 1-24 13z" fill="'+k.hair+'"/>')
  +(k.beard==="full"?'<path d="M30 48c2 27 38 27 40 0-6 12-12 7-20 7s-14 5-20-7z" fill="'+k.hair+'"/>':"")
  +'<path d="M37 38q5-3 9 0M54 38q4-3 9 0" stroke="'+k.hair+'" stroke-width="2.5" fill="none"/><circle cx="42" cy="44" r="2.4"/><circle cx="58" cy="44" r="2.4"/><path d="M50 46l-2 8h4" fill="none" stroke="#0004" stroke-width="1.5"/><path d="M43 60q7 5 14 0" fill="none" stroke="#7a2d24" stroke-width="2.2"/>'
  +(k.specs?'<g fill="none" stroke="#222" stroke-width="1.8"><circle cx="42" cy="44" r="6.5"/><circle cx="58" cy="44" r="6.5"/><path d="M48 44h4"/></g>':"")+'</svg>';
}
const card=(title,body,cls,side)=>'<section class="cc '+(cls||"")+'">'+(title?"<h3>"+title+(side?"<small>"+side+"</small>":"")+"</h3>":"")+body+'</section>';
const facts=a=>'<div class="facts">'+a.map(([k,v])=>"<div><span>"+k+"</span><b>"+v+"</b></div>").join("")+'</div>';
const mailRow=(m,i)=>'<button class="mail'+(m.new?" new":"")+'" data-mail="'+i+'">'+face(m.from,48)+'<div><b>'+esc(m.h)+'</b> <small>Wk '+m.wk+'</small><br>'+(open===i?esc(m.b):esc(m.b.slice(0,70))+(m.b.length>70?"…":""))+(open===i&&m.offer&&C.sponsor<m.offer?'<br><span class="cbtn" style="display:block;margin-top:8px;text-align:center" data-sign="'+m.offer+'">Sign the deal</span>':"")+'</div></button>';
const road=()=>'<div class="ladder">'+STAGES.map((x,i)=>'<div class="row'+(i===C.stage?" on":i<C.stage?" done":"")+'"><i>'+(i<C.stage?"✓":i+1)+'</i><span>'+x[0]+'</span><span>'+(i===C.stage?"You are here":"")+'</span></div>').reverse().join("")+'</div>';
function home(){
  const k=C.look, r=C.run&&opponent(), d=DRILLS[C.week%3], done=C.trained===C.season*100+C.week;
  const hero=card("",'<div class="eyebrow">Level '+C.level.toFixed(1)+'</div><div class="who"><div><h2>'+esc(C.name)+'</h2><q>'+esc(k.nick)+'</q><p>'+stage()[0]+'</p></div>'+face(C.name,140,true)+'</div><div class="four">'+[["Average",C.best.avg?C.best.avg.toFixed(1):"—"],["Bank","£"+C.bank],["Fans",C.fans],["Titles",C.titles.length]].map(([a,b])=>"<div><b>"+b+"</b><span>"+a+"</span></div>").join("")+'</div>',"hero");
  return ""
  +card("",'<div class="eyebrow">Match night · Week '+C.week+'</div><h2>'+eventName()+'</h2>'+(r?'<div class="row">'+face(r.opp,56)+'<div><b>'+r.opp+'</b><br>'+ROUND[5-stage()[4]+r.round]+' · averages '+r.avg+'</div></div>':"")
    +facts([["Field",(2**stage()[4])+" players"],["Format","Best of "+stage()[5]],["Winner","£"+prize()]])
    +(r?'<button class="cbtn" data-act="play">Play match</button>':'<div class="two"><button class="cbtn" data-act="enter"'+(C.bank<fee()?" disabled":"")+'>Enter'+(fee()?" · £"+fee():"")+'</button><button class="cbtn ghost" data-act="skip">Skip this one</button></div>'+(C.bank<fee()?'<p>Not enough in the bank.</p><button class="cbtn ghost" data-act="shift">Work a shift · earn £20</button>':""))+(alertLine?"<p>"+alertLine+"</p>":""),"next")
  +hero
  +card("Season "+C.season,'<div class="bar"><i style="width:'+(C.week/WEEKS*100)+'%"></i></div>',"",'Week '+C.week+' of '+WEEKS)
  +card("Practice night",'<div class="row">'+face(COACH,64)+'<div><div class="eyebrow">Maggie says</div><b style="font:900 26px var(--display)">'+d[0]+'</b><br>Beat '+d[1]+'. '+d[2]+'</div></div><p>Confidence · '+C.sharp+'</p><div class="bar"><i style="width:'+C.sharp+'%"></i></div>'
    +(done?"<p>Done for this week.</p>":'<input id="crDrill" type="number" inputmode="numeric" placeholder="Your score"><button class="cbtn" data-act="train">Log practice</button>'),"", "Week "+C.week)
  +card("The ladder",road()+"<p>"+stage()[6]+" ("+Math.min(C.prog,stage()[7])+"/"+stage()[7]+")</p>","",stage()[0])
  +card("The grudge",'<div class="row">'+face(RIVAL,72)+'<div><h2>'+RIVAL+'</h2>'+(C.rival[0]+C.rival[1]?"You "+C.rival[0]+" – "+C.rival[1]+" Jordan":"Not met yet")+'</div></div>')
  +card("Post",C.mail.slice(0,3).map(mailRow).join(""));
}
const PAGES={
 home:["🏠",home],
 season:["📅",()=>card("Season "+C.season,Array.from({length:WEEKS},(_,i)=>i+1).map(w=>'<div class="row'+(w===C.week?" on":"")+'"><span>Week '+w+'</span><span>'+(w===WEEKS?"Championship":w<C.week?"Done":stage()[8])+'</span></div>').join(""))],
 tables:["📊",()=>card("The table",[...C.table,{n:C.name,pts:C.pts}].sort((a,b)=>b.pts-a.pts).map((p,i)=>'<div class="row'+(p.n===C.name?" on":"")+'"><span>'+(i+1)+'</span>'+face(p.n,34)+'<span>'+esc(p.n)+'</span><span>'+p.pts+'</span></div>').join(""))],
 cabinet:["🏆",()=>card("Trophy cabinet",C.titles.length?C.titles.map(t=>'<div class="row">🏆 '+esc(t)+'</div>').join(""):"<p>Empty. Win a knockout.</p>")
   +card("Milestones",[["First win",C.w],["First title",C.titles.length],["First 180",C.best.tons],["Ton-plus checkout",C.best.out>=100],["18-dart leg",C.best.leg&&C.best.leg<=18],["60 average",C.best.avg>=60],["100 fans",C.fans>=100],["In the team",C.stage>=1],["County colours",C.stage>=2],["Tour Card",C.stage>=5]].map(([n,v])=>'<div class="row'+(v?" on":"")+'"><span>'+n+'</span><span>'+(v?"✓":"–")+'</span></div>').join(""))],
 player:["👤",()=>{ const sel=(k,l,o)=>"<label>"+l+'<select data-look="'+k+'">'+o.map(([v,n])=>'<option value="'+v+'"'+(C.look[k]===v?" selected":"")+">"+n+"</option>").join("")+"</select></label>";
   return card("Your player",'<div style="text-align:center">'+face(C.name,180)+'</div><label>Nickname<input data-look="nick" maxlength="20" value="'+esc(C.look.nick)+'"></label>'+sel("shirt","Shirt",[["#146c42","Green"],["#c9271e","Red"],["#1f4fa3","Blue"],["#111111","Black"],["#b8912f","Gold"]])+sel("skin","Skin",[["#f1c7a3","Light"],["#e0ac84","Medium"],["#b97a50","Tan"],["#8a5533","Dark"]])+sel("hair","Hair colour",[["#2a2a2a","Black"],["#5a3a22","Brown"],["#a0632a","Ginger"],["#d9b45b","Blond"],["#8d8d8d","Grey"]])+sel("style","Hair",[["short","Short"],["long","Long"],["bald","Bald"]])+sel("beard","Beard",[["none","None"],["full","Beard"]]))
    +card("Record",facts([["Won",C.w],["Lost",C.l],["Form",C.form||"–"],["Checkout",C.best.out||"–"],["Best leg",C.best.leg||"–"],["180s",C.best.tons]])+'<button class="cbtn ghost" data-act="reset">Delete career</button>'); }],
 inbox:["✉",()=>card("Inbox",C.mail.map(mailRow).join(""))]};
let sure=false;
function paint(){
  const head='<div class="chead"><button class="round" data-act="exit" aria-label="Exit">←</button><b><i>ODC</i> ROAD TO GLORY</b>';
  if(!C){
    view.innerHTML=head+'<span class="round" style="visibility:hidden"></span></div><div class="cbody"><div style="max-width:460px;margin:auto">'+card("Start your career",'<label>Your name<input id="crName" maxlength="24"></label><label>Your three-dart average<input id="crAvg" type="number" value="45"></label><label>Difficulty<select id="crDiff"><option value="-6">Easy</option><option value="0" selected>Level with me</option><option value="6">Hard</option></select></label><button class="cbtn" data-act="create">Begin</button>')+'</div></div>';
    $("crName").value=S.profile.name||"";
    if(S.career.darts) $("crAvg").value=Math.round(S.career.points/S.career.darts*3);
  } else {
    const unread=C.mail.filter(m=>m.new).length;
    view.style.setProperty("--kit",C.look.shirt);
    view.innerHTML=head+'<button class="round" data-t="inbox" aria-label="Inbox">✉'+(unread?"<em>"+unread+"</em>":"")+'</button></div><div class="cbody"><div class="cwrap">'+PAGES[tab][1]()+'</div></div><div class="cnav">'+["home","season","tables","cabinet","player"].map(k=>'<button data-t="'+k+'"'+(k===tab?' class="on"':"")+'><span>'+PAGES[k][0]+'</span>'+({home:"Hub",season:"Calendar",tables:"Standings",cabinet:"Honours",player:"Me"})[k]+'</button>').join("")+'</div>';
  }
  const on=(q,e,fn)=>view.querySelectorAll(q).forEach(x=>x[e]=ev=>fn(x,ev));
  on("[data-t]","onclick",x=>{ tab=x.dataset.t; open=-1; sure=false; paint(); });
  on("[data-mail]","onclick",(x,ev)=>{ const i=+x.dataset.mail, sign=ev.target.dataset.sign; if(sign) C.sponsor=+sign; open=i; delete C.mail[i].new; save(); paint(); });
  on("[data-look]","onchange",x=>{ C.look[x.dataset.look]=x.value; save(); paint(); });
  on("[data-act]","onclick",x=>{
    const a=x.dataset.act; alertLine="";
    if(a==="exit") return show("home");
    if(a==="create") return create($("crName").value.trim()||"You",clamp(+$("crAvg").value||45),+$("crDiff").value);
    if(a==="enter") return enter();
    if(a==="play") return play();
    if(a==="skip") nextWeek();
    if(a==="shift"){ C.bank+=20; nextWeek(); }
    if(a==="train"){ const v=$("crDrill").value; if(v==="") return; const hit=+v>DRILLS[C.week%3][1]; C.sharp=Math.max(0,Math.min(100,C.sharp+(hit?10:3))); C.trained=C.season*100+C.week; save(); }
    if(a==="reset"){ if(!sure){ sure=true; x.textContent="Tap again to delete"; return; } C=null; live=null; tab="home"; save(); }
    paint();
  });
}
const baseShow=show;
show=v=>{ baseShow(v); view.classList.toggle("hide",v!=="career"); if(v==="career") paint(); };
const tile=document.createElement("button");
tile.innerHTML="<b>Career</b>Pub to the Tour"; tile.onclick=()=>show("career");
document.querySelector("#v-home .tiles").prepend(tile);
buildPad();
})();
