/* Plays a recorded human caller from caller.json when one has been uploaded. */
(()=>{
  let pack={};
  fetch("./caller.json").then(r=>r.ok?r.json():{}).then(p=>pack=p).catch(()=>{});
  const robot=say;
  say=t=>{ if(S.sound&&pack[t]) new Audio(pack[t]).play().catch(()=>robot(t)); else robot(t); };
})();
