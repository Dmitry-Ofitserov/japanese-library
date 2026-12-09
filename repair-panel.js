/* Diagnostic & repair panel — loads only on ?repair=1. Uses the app's live state (S). */
(function(){
  if(!(/[?&]repair=1/.test(location.search) || /[?&]repair=1/.test(location.hash))) return;
  const boot=setInterval(()=>{
    if(!(window.S && S.words && S.words.length && S._wc)) return;
    clearInterval(boot); build();
  },400);
  function build(){
    const p=document.createElement('div');
    p.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#141414;color:#eee;font:13px/1.5 system-ui;padding:18px;overflow:auto';
    p.innerHTML=`<div style="max-width:860px;margin:0 auto">
      <h2 style="margin:0 0 6px">Review-record diagnostics</h2>
      <p style="color:#999;margin:0 0 12px">Live data from this session. Block N = deck positions N×size…+size−1 (words 20, kanji 25). The app's own block numbers are one higher (N+1).</p>
      <label>Kind <select id="rpKind" style="background:#222;color:#eee;border:1px solid #444;padding:4px 6px"><option value="W">Words (20 per block)</option><option value="K">Kanji (25 per block)</option></select></label>
      <label style="margin-left:10px">Block number <input id="rpB" value="0" style="width:70px;background:#222;color:#eee;border:1px solid #444;padding:4px 6px"></label>
      <label style="margin-left:10px">Review count <input id="rpC" value="5" style="width:50px;background:#222;color:#eee;border:1px solid #444;padding:4px 6px"></label>
      <button id="rpGo" style="margin-left:10px;background:#6b5bd2;color:#fff;border:0;padding:6px 14px;cursor:pointer">Diagnose</button>
      <button id="rpFixV" style="margin-left:10px;background:#8a4bd2;color:#fff;border:0;padding:6px 14px;cursor:pointer">Set review count</button>
      <button id="rpFixK" style="margin-left:10px;background:#2a6b4f;color:#fff;border:0;padding:6px 14px;cursor:pointer">Set known-flag on words with review history</button>
      <pre id="rpOut" style="white-space:pre-wrap;background:#1d1d1d;padding:12px;margin-top:12px;min-height:200px"></pre>
      <button id="rpClose" style="margin-top:10px;background:#333;color:#eee;border:0;padding:6px 14px;cursor:pointer">Close panel</button>
    </div>`;
    document.body.appendChild(p);
    const kindOf=()=>p.querySelector('#rpKind').value;
    p.querySelector('#rpGo').onclick=()=>diag(kindOf(), p.querySelector('#rpB').value|0, p.querySelector('#rpOut'));
    p.querySelector('#rpFixV').onclick=()=>fixV(kindOf(), p.querySelector('#rpB').value|0, Math.max(1,p.querySelector('#rpC').value|0), p.querySelector('#rpOut'));
    p.querySelector('#rpFixK').onclick=()=>fixK(p.querySelector('#rpOut'));
    p.querySelector('#rpClose').onclick=()=>p.remove();
    diag('W', 0, p.querySelector('#rpOut'));
  }
  const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  function deck(kind){
    if(kind==='K'){ if(!S.deck || !S.deck.length) return null; return S.deck; }
    return S.words.slice().sort((a,b)=>a.rank-b.rank||a.i-b.i);
  }
  const SIZE={W:20, K:25};
  /* the review-record key of an item: words use their id, kanji 'K|<kanji>' */
  const ridOf=(kind,x)=>kind==='K'?'K|'+x.k:x.word;
  const itemHTML=(kind,x)=>kind==='K'
    ? '<b>#'+x.frame+' '+esc(x.k)+'</b> ('+esc(x.kw||'—')+')'
    : '<b>'+esc(x.word)+'</b> ('+esc(x.reading||'')+')';
  function diag(kind, bn, out){
    const d=deck(kind); const nm=kind==='K'?'kanji':'words';
    if(!d){ out.textContent='no kanji deck loaded'; return; }
    const sz=SIZE[kind], a=bn*sz, chunk=d.slice(a,a+sz);
    if(!chunk.length){ out.textContent='block '+bn+' is empty (deck has '+d.length+' '+nm+')'; return; }
    let html='deck: '+d.length+' '+nm+' | block '+bn+' (app block '+(bn+1)+') = positions '+a+'…'+(a+chunk.length-1)+'<br><br>';
    let nohist=[], hist=0;
    chunk.forEach((x,k)=>{
      const rid=ridOf(kind,x), st=wbSt(rid)||{}, pos=a+k;
      const perm=permOf(rid), easy=easyOf(rid), known=wbKnown(rid);
      const rec = (st.v!=null||st.lc||st.k) ? ('v='+(st.v!=null?st.v:'-')+' lc='+(st.lc?new Date(st.lc).toISOString().slice(0,10):'-')+' k='+(st.k?1:0)) : 'NO RECORD';
      if(st.v==null && !st.lc && !st.k) nohist.push(rid);
      else hist++;
      html+='pos '+pos+' — '+itemHTML(kind,x)+' — record: '+rec
        +(perm?' | PERMANENT':'')+(easy?' | easy':'')+(known?' | known':' | not-known')
        +(kind==='W'?' | first seen: '+(x.first?x.first.gid+' line '+x.first.n:'?'):'')+'<br>';
    });
    html+='<br>summary: '+chunk.length+' '+nm+' | with review history: '+hist+' | without any record: '+nohist.length
      +(nohist.length?(' — '+esc(nohist.join(', '))):'');
    if(kind==='W') html+='<br><br>note: "not-known" words are due for review by design if they are genuinely new; words WITH history but not-known are the ones the known-flag fix targets.';
    out.innerHTML=html;
    out.dataset.nohist=nohist.join(',');
  }
  function fixV(kind, bn, c, out){
    const d=deck(kind); const nm=kind==='K'?'kanji':'words';
    if(!d){ out.textContent='no kanji deck loaded'; return; }
    const sz=SIZE[kind], a=bn*sz, chunk=d.slice(a,a+sz);
    if(!chunk.length){ out.textContent='block '+bn+' is empty (deck has '+d.length+' '+nm+')'; return; }
    const dd=today()+ivb(c), now=Date.now(), inDays=dd-today(); let n=0, skip=0;
    chunk.forEach(x=>{
      const rid=ridOf(kind,x);
      if(permOf(rid)){ skip++; return; }
      const st=Object.assign({}, wbSt(rid));
      st.v=c; st.d=dd; st.lc=now;
      wbSave(rid, st); n++;
    });
    if(typeof wbRefresh==='function') wbRefresh();
    out.textContent='block '+bn+' ('+nm+'): review count set to '+c+' on '+n+' '+nm+(skip?' ('+skip+' permanent skipped)':'')
      +' · due '+(inDays<=0?'today':'in '+inDays+' day'+(inDays===1?'':'s'))+' · records saved'+(S.db?' to this device and the shared store':' on this device')+'.';
  }
  function fixK(out){
    const d=deck(); let n=0;
    d.forEach(e=>{ const st=S.wb.get(e.word); if(st && (st.v>0||st.lc) && !st.k){ st.k=1; st.u=Date.now(); wbSave(e.word, st); n++; } });
    out.textContent='known-flag set on '+n+' words with review history. Reload the app tab to see the effect.';
  }
})();
