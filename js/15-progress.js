/* ---------- progress bars ---------- */
const STAGES=[
  /* JLPT word counts are the usual unofficial estimates (the test publishes no lists); Newbie is the way to N5,
     Near-native ends where almost all anime dialogue is covered — a realistic ceiling for learning mostly from anime */
  {n:'Newbie',lo:0,hi:550,h:43},{n:'N5',lo:550,hi:800,h:20},
  {n:'N4',lo:800,hi:1500,h:60},{n:'N3',lo:1500,hi:3750,h:190},{n:'N2',lo:3750,hi:6000,h:220},{n:'N1',lo:6000,hi:10000,h:420},
  {n:'Near-native',lo:10000,hi:15000,h:450},{n:'Native-like',lo:15000,hi:Infinity,h:0}];
const KMAX=3000, KNOTCH=2200;
const ABSMAX=STAGES[STAGES.length-2].hi;   // last goal: 12000
const stageOf=v=>{ let i=0; STAGES.forEach((s,k)=>{ if(v>=s.lo) i=k; }); return i; };
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const bars = {
  words:{ el:null, shown:0, target:0, raf:0, timer:0, absT:0, twT:0, abs:false, init:false, st:-1 },
  kanji:{ el:null, shown:0, target:0, raf:0, timer:0, absT:0, twT:0, abs:false, init:false, st:0 }
};
function renderStageUI(){
  const v=bars.words.shown, st=stageOf(v), s=STAGES[st], rate=(S.pace&&S.pace.words)||0;
  $('#sname').textContent=s.n+' · '+(st+1)+'/'+STAGES.length;
  $('#weta').textContent = s.hi===Infinity ? '' : fmtEta(s.hi-v,rate);
  $('#stl').innerHTML = STAGES.map((x,i)=>{ const done=v>=x.hi;
    return '<div class="si '+(done?'done':i===st?'cur':'')+'"><span>'+(done?'✓':i===st?'●':'○')+'</span><span class="s1">'+(i+1)+'. '+x.n+'</span><span class="s2">'+x.lo+(x.hi===Infinity?'+':'–'+x.hi)+'</span><span class="s3">'+(x.h?'≈'+x.h+' h':'')+'</span><span class="s4">'+(x.hi===Infinity?'':fmtEta(x.hi-v,rate))+'</span></div>'; }).join('')+
    '<div class="snote">≈ h: rough study hours for the stage. Last column: time left at your recent pace.</div>';
  const k=bars.kanji.shown, kr=(S.pace&&S.pace.kanji)||0, goal=k<KNOTCH?KNOTCH:KMAX;
  $('#keta').textContent = k<KMAX ? '→ '+goal+' '+fmtEta(goal-k,kr) : '';
}
function paintBar(key){
  const b=bars[key], el=b.el, fill=$('.fill',el), ghost=$('.ghost',el), tot=$('.tot',el), plus=$('.plus',el), v=b.shown, t=b.target;
  let f,gf,pf,near=false, pnE=0, hnN=0, tnN=0, dnN=0; const pot=$('.pot',el);
  if(key==='words'){
    const st=stageOf(v), s=STAGES[st], inf=s.hi===Infinity, rel=x=>inf?1:x/s.hi, abs=x=>Math.min(1,x/ABSMAX), A=b.abs||S.wfull, fn=A?abs:rel;
    const pt=Math.max(S.potW||0,t); f=fn(v); gf=(A||stageOf(t)===st)?fn(t):1; pf=(A||stageOf(pt)===st)?fn(pt):1; near=!inf && (v-s.lo)/(s.hi-s.lo)>=0.9;
    { const m=$('.pbm',el), on=!A && !inf && s.lo>0; m.hidden=!on; if(on){ m.style.left=(s.lo/s.hi*100)+'%'; m.title=STAGES[st-1].n+' · '+s.lo; } }
    const pn=Math.min(v,S.permKnown||0), en=Math.min(Math.max(0,v-pn),S.easyKnown||0), pw=v>0?100/v:0; pnE=pn+en;
    { const pe=$('.permf',el); pe.hidden=!pn; pe.style.width=pn*pw+'%'; pe.title=pn+' permanently learned'; { const pc=$('.pmn',el); pc.hidden=!pn; $('b',pc).textContent=pn; pc.title=pn+' words permanently learned'; } requestAnimationFrame(()=>pe.style.setProperty('--gw',pe.offsetWidth+'px')); }
    { const ee=$('.easyf',el); ee.hidden=!en; ee.style.width=(pn+en)*pw+'%'; ee.title=en+' easy'; const ec=$('.emn',el); ec.hidden=!en; $('b',ec).textContent=en; ec.title=en+' easy words'; }
    { const P=(S.segN||{}).words||{}; hnN=P.hard||0; tnN=P.tom||0; dnN=P.due||0; }
    tot.textContent=Math.round(v)+(inf?'':' / '+s.hi);
    $('.ticks',el).hidden=!A;
    if(b.st!==st){
      /* only a gain you just made levels up with the animation; data arriving while the page loads does not */
      if(b.st>=0 && st>b.st && b.init && b.anim){ el.classList.remove('levelup'); void el.offsetWidth; el.classList.add('levelup'); setTimeout(()=>el.classList.remove('levelup'),1800); }
      b.st=st; el.dataset.stage=st+1; renderStageUI();
    }
  } else {
    f=v/KMAX; gf=t/KMAX; pf=Math.max(S.potK||0,t)/KMAX; tot.textContent=Math.round(v)+' / '+KMAX;
    $('.notch',el).classList.toggle('hit',v>=KNOTCH);
    near=(v<KNOTCH&&v>=KNOTCH-90)||(v<KMAX&&v>=KMAX-90);
    const pn=Math.min(v,S.permk.size), en=Math.min(Math.max(0,v-pn),S.easyk.size), pw=v>0?100/v:0; pnE=pn+en;
    { const pe=$('.permf',el); pe.hidden=!pn; pe.style.width=pn*pw+'%'; pe.title=pn+' kanji permanently learned'; const pc=$('.pmn',el); pc.hidden=!pn; $('b',pc).textContent=pn; pc.title=pn+' kanji permanently learned'; requestAnimationFrame(()=>pe.style.setProperty('--gw',pe.offsetWidth+'px')); }
    { const ee=$('.easyf',el); ee.hidden=!en; ee.style.width=(pn+en)*pw+'%'; ee.title=en+' easy kanji'; const ec=$('.emn',el); ec.hidden=!en; $('b',ec).textContent=en; ec.title=en+' easy kanji'; }
    { const P=(S.segN||{}).kanji||{}; hnN=P.hard||0; tnN=P.tom||0; dnN=P.due||0; }
  }
  el.classList.toggle('near',near);
  fill.style.width=Math.min(100,Math.max(0,f*100))+'%';
  /* the learned span is one partition, each word in its worst state, counted once:
     the bright fill (healthy), then due tomorrow, hard, due now - permanent and easy lie on top of the fill's left end.
     All band widths are fractions of the learned span (v), so the proportions are exact. */
  { const P=(S.segN||{})[key]||{rest:0,hard:0,tom:0,due:0}, clamp=x=>Math.min(1,Math.max(0,x)), fT=clamp(f), pw=v>0?100/v:0;
    const segw=$('.segw',el); segw.style.width=fT*100+'%';
    fill.style.width=(pnE+P.rest)*pw+'%';
    const tf=$('.tomf',el); tf.hidden=!(tnN>0); tf.style.width=(pnE+P.rest+tnN)*pw+'%'; tf.title=tnN+' '+(key==='words'?'words':'kanji')+' due tomorrow';
    const hd=$('.hardf',el); hd.hidden=!(hnN>0); hd.style.width=(pnE+P.rest+tnN+hnN)*pw+'%'; hd.title=hnN+' hard '+(key==='words'?'words':'kanji');
    const de=$('.due',el); de.hidden=!(fT>0.001); de.style.width='100%';
    de.title=dnN+' '+(key==='words'?'words':'kanji')+' due for review';
    { const hc=$('.hdn',el); hc.hidden=!(hnN>0); $('b',hc).textContent=hnN; hc.title=hnN+' hard '+(key==='words'?'words':'kanji'); }
    { const tc=$('.tdn',el); tc.hidden=!(tnN>0); $('b',tc).textContent=tnN; tc.title=tnN+' '+(key==='words'?'words':'kanji')+' due tomorrow'; }
    const dc=$('.dn:not(.pmn):not(.emn):not(.hdn):not(.tdn)',el); dc.hidden=!(dnN>0); $('b',dc).textContent=dnN; dc.title=de.title;
    /* the goal marker only shows beyond the learned span, never through its segments */
    ghost.style.left=fT*100+'%'; ghost.style.width=Math.max(0,gf-fT)*100+'%'; }
  pot.style.width=Math.min(100,Math.max(0,pf*100))+'%';
  const d=Math.round(t-v); plus.textContent=d>0?'+'+d:'';
  $('.track',el).setAttribute('aria-valuenow',Math.round(v));
}
function tween(b){ b.el.classList.add('tween'); clearTimeout(b.twT); b.twT=setTimeout(()=>b.el.classList.remove('tween'),900); }
/* after a gain: briefly show the words bar on an absolute scale (0 → goal), then go back to the stage scale */
function absPhase(key){
  if(key!=='words') return; const b=bars[key]; clearTimeout(b.absT);
  b.abs=true; paintBar(key);
  b.absT=setTimeout(()=>{ b.abs=false; paintBar(key); },4500);
}
function runBar(key){
  const b=bars[key], from=b.shown, to=b.target, t0=performance.now(), dur=900;
  const step=now=>{
    const p=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-p,3);
    b.shown = p<1 ? from+(to-from)*e : to; paintBar(key);
    if(p<1) b.raf=requestAnimationFrame(step); else { b.raf=0; renderStageUI(); absPhase(key); }
  };
  b.raf=requestAnimationFrame(step);
}
function setBar(key,value,animate){
  const b=bars[key]; if(!b.el) return;
  b.anim=!!animate && b.init;
  cancelAnimationFrame(b.raf); clearTimeout(b.timer); clearTimeout(b.absT); b.raf=0; b.el.classList.remove('tween');
  if(!b.init || !animate || REDUCED || value<=b.shown){ b.abs=false; b.shown=b.target=value; b.init=true; paintBar(key); return; }
  b.abs=false; b.target=value; paintBar(key);    // 1) marker for the gain + "+N" appear at once
  b.timer=setTimeout(()=>runBar(key),1000);      // 2) hold 1s, then fill while "+N" counts down
}
function wbKnownWords(){
  let n=S.words.length, perm=0, easy=0; const hard=new Set();
  S.words.forEach(e=>{ const p=S.permw.has(e.word); if(p){ perm++; return; } if(S.easyw.has(e.word)){ easy++; return; } const st=wbSt(e.word); if(st && (st.hj||st.he)) hard.add(e.word); });
  if(S._wc) lxItems().forEach(x=>{ if(!x.g) return; const p=S.permw.has(studyWordId(x.e)); if(p){ perm++; return; } if(!wbKnown(studyWordId(x.e))) return; if(S.easyw.has(studyWordId(x.e))){ easy++; return; } const st=wbSt(studyWordId(x.e)); if(st && (st.hj||st.he)) hard.add(studyWordId(x.e)); });
  return {n,perm,easy,hard}; }
/* one band per word, its worst state counted once: due now, hard (not already due), due tomorrow (not due, not hard), the rest is the healthy fill */
function segPart(v2,pn,en,dueS,hardS,tomS,isOff){
  dueS=dueS||new Set(); hardS=hardS||new Set(); tomS=tomS||new Set();
  let due=0, hard=0, tom=0;
  dueS.forEach(x=>{ if(!isOff(x)) due++; });
  hardS.forEach(x=>{ if(!isOff(x) && !dueS.has(x)) hard++; });
  tomS.forEach(x=>{ if(!isOff(x) && !dueS.has(x) && !hardS.has(x)) tom++; });
  const room=l=>Math.max(0,v2-pn-en-l);
  return {due:Math.min(due,room(0)), hard:Math.min(hard,room(due)), tom:Math.min(tom,room(due+hard)), rest:room(due+hard+tom)};
}
function updateBars(){
  const anim = Date.now()-(S.tickAt||0) < 4000;
  computePotential(); S.ev=evTimes(); paintHead(); S.pace={ lines:paceOf(S.ev.lines,7), words:paceOf(S.ev.words,7), kanji:paceOf(S.ev.kanji,7) }; S.paceA={ lines:paceOf(S.ev.lines), words:paceOf(S.ev.words), kanji:paceOf(S.ev.kanji) };
  const kw=wbKnownWords(); S.permKnown=kw.perm; S.easyKnown=kw.easy; S.knownN=kw.n;
  const hardK=new Set(); (S.deck||[]).forEach(e=>{ if(S.permk.has(e.k)||S.easyk.has(e.k)) return; const st=wbSt('K|'+e.k); if(st&&(st.hj||st.he)) hardK.add(e.k); });
  S.segN={
    words:segPart(kw.n,kw.perm,kw.easy,S.dueSetW,kw.hard,S.tomSetW,x=>S.permw.has(x)||S.easyw.has(x)),
    kanji:segPart(S.kstats?S.kstats.l:0,S.permk.size,S.easyk.size,S.dueSetK,hardK,S.tomSetK,x=>S.permk.has(x)||S.easyk.has(x))
  };
  setBar('words',kw.n,anim);
  setBar('kanji',S.kstats?S.kstats.l:0,anim);
  renderStageUI();
  const tw=bars.words.el.querySelector('.track'), tk=bars.kanji.el.querySelector('.track');
  $('.potn b',bars.words.el).textContent=Math.max(S.potW,S.knownN); $('.potn b',bars.kanji.el).textContent=Math.max(S.potK,S.kstats?S.kstats.l:0);
  tw.title=S.knownN+' words known ('+S.permKnown+' permanently, '+(S.easyKnown||0)+' easy) · after learning every added line: '+Math.max(S.potW,S.knownN)+' words';
  tk.title='After learning every added line: '+Math.max(S.potK,S.kstats?S.kstats.l:0)+' kanji (+'+Math.max(0,S.potK-(S.kstats?S.kstats.l:0))+' kanji)';
}
$('.ticks',$('#pb-words')).innerHTML=STAGES.slice(0,-2).map(x=>'<i style="left:'+(x.hi/ABSMAX*100)+'%" title="'+x.hi+'"></i>').join('');
$('#pb-words .track').addEventListener('click',()=>absPhase('words'));
bars.words.el=$('#pb-words'); bars.kanji.el=$('#pb-kanji');
setInterval(()=>{ if(S.cat) srsBadge(); },60000);
paintBar('words'); paintBar('kanji'); renderStageUI();

