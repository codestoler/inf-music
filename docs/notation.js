/* Concert-pitch notation and standard-tuning guitar tablature. No network resources. */
(() => {
  'use strict';
  const tuning = [40, 45, 50, 55, 59, 64];
  const lastFret = 19;
  const natural = [0, 2, 4, 5, 7, 9, 11];
  const mod = n => ((n % 12) + 12) % 12;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const line = (x1,y1,x2,y2,attrs='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
  function positions(midi, allowOctaves) {
    const choices = [];
    tuning.forEach((open,string) => {
      let fret = allowOctaves ? mod(midi-open) : midi-open;
      while (fret >= 0 && fret <= lastFret) {
        choices.push({string,fret,midi:open+fret});
        if (!allowOctaves) break;
        fret += 12;
      }
    });
    return choices;
  }
  // A barre can cross strings fretted above it, but cannot cross a lower or open string.
  function fingers(shape) {
    const frets = Array(6).fill(null);
    shape.forEach(p => { frets[p.string] = p.fret; });
    let count = 0;
    for (const height of new Set(frets.filter(x => x > 0))) {
      let held = false;
      for (const fret of frets) {
        if (fret !== null && fret < height) held = false;
        if (fret === height && !held) { count++; held = true; }
      }
    }
    return count;
  }
  function findShape(notes, allowOctaves) {
    if (!notes.length || notes.length > 6) return null;
    const options = notes.map(n => positions(n.midi, allowOctaves));
    const shape = [];
    let best = null, bestCost = Infinity;
    function visit(i, mask, low, high, displacement) {
      if (i === notes.length) {
        const fingerCount = fingers(shape);
        if (fingerCount > 4) return;
        const cost = high + Math.max(0, high-low)*2 + fingerCount*1.8 + displacement*.32 + Math.abs(shape[0].midi-notes[0].midi)*.6;
        if (cost < bestCost) { bestCost = cost; best = shape.slice(); }
        return;
      }
      for (const p of options[i]) {
        if ((mask & (1 << p.string)) || (i && p.midi <= shape[0].midi)) continue;
        const min = p.fret ? Math.min(low, p.fret) : low;
        const max = Math.max(high, p.fret);
        if (max-min > 4) continue;
        shape.push(p);
        visit(i+1,mask | (1 << p.string),min,max,displacement+Math.abs(p.midi-notes[i].midi));
        shape.pop();
      }
    }
    visit(0,0,Infinity,0,0);
    return best;
  }
  function voice(notes) {
    const shape = findShape(notes,true);
    if (shape) return notes.map((n,i) => ({...n,midi:shape[i].midi})).sort((a,b) => a.midi-b.midi);
    // In dense chords keep the requested bass and compress upper tones into a guitar octave.
    if (notes.every(n => n.midi >= 40 && n.midi <= 83)) return notes.map(n => ({...n}));
    if (!notes.length) return [];
    const bass = 40 + mod(notes[0].midi-40);
    return notes.map((n,i) => ({...n,midi:i ? bass + (mod(n.midi-bass)||12) : bass})).sort((a,b) => a.midi-b.midi);
  }
  function groups(notes) {
    const result = [];
    for (let i=0;i<notes.length;) {
      let n = Math.min(6,notes.length-i), shape;
      while (n && !(shape=findShape(notes.slice(i,i+n),false))) n--;
      if (!n) { result.push({shape:[],notes:[notes[i++]]}); continue; }
      result.push({shape,notes:notes.slice(i,i+n)}); i+=n;
    }
    return result;
  }
  function scaleFingerings(notes) {
    const candidates = notes.map(n=>positions(n.midi,false));
    if(candidates.some(list=>!list.length)) return candidates.map(list=>list[0]);
    let paths = [{cost:0,path:[]}];
    for (const list of candidates) {
      paths = list.map(p=>{
        let bestCost=Infinity, winner;
        for (const state of paths) {
          const prev=state.path.at(-1);
          const move=prev ? (prev.fret && p.fret ? Math.abs(prev.fret-p.fret)*.9 : .3) + Math.abs(p.string-prev.string)*.8 : 0;
          const cost=state.cost+move+p.fret*.3;
          if(cost<bestCost){winner=state;bestCost=cost;}
        }
        return {cost:bestCost,path:[...winner.path,p]};
      });
    }
    return paths.sort((a,b)=>a.cost-b.cost)[0]?.path || [];
  }
  function pitch(note) {
    const d = 'CDEFGAB'.indexOf(note.name[0]);
    let alter=0;
    for(const c of note.name.slice(1)) alter += c==='♯'||c==='#'?1:c==='♭'||c==='b'?-1:0;
    const octave = Math.round((note.midi-natural[d]-alter)/12)-1;
    return {...note,degree:7*octave+d,octave,alter};
  }
  function clefMarkup(treble,bottom) {
    if (!treble) return `<g transform="translate(13 ${bottom-31})" fill="currentColor" stroke="none"><path d="M0 6 C0 -8 23 -10 23 6 C23 17 12 24 1 28 C10 22 18 14 17 5 C17 -7 5 -7 3 3 C9 -1 12 7 6 10 C3 11 0 10 0 6Z"/><circle cx="28" cy="-1" r="2.4"/><circle cx="28" cy="9" r="2.4"/></g>`;
    return `<g transform="translate(23 ${bottom-10})" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M 3 22 C 14 25 10 36 3 36 C -3 36 -5 31 -2 29 M 7 31 L -1 -23 C -4 -34 -3 -44 3 -47 C 14 -35 4 -23 -6 -13 C -22 3 -10 17 2 15 C 16 14 18 0 10 -6 C 0 -15 -10 -2 -2 5" stroke-width="2.6"/><path d="M3 -47 C10 -37 5 -28 -4 -19 M-8 -10 C-17 0 -12 12 -4 14 M-3 3 C-6 -8 7 -12 12 -3" stroke-width="4"/><circle cx="-1" cy="30" r="2.8" fill="currentColor" stroke="none"/></g>`;
  }
  const glyph = a => a === 0 ? '♮' : a > 0 ? '♯'.repeat(a) : '♭'.repeat(-a);
  function notationPanel(notes,isScale) {
    const pitches=notes.map(pitch), block=!isScale;
    const grip=block?groups(notes):[];
    const split=grip.length>1;
    const treble=pitches.reduce((n,p)=>n+p.midi,0)/pitches.length>=59;
    const baseline=treble?30:18; // Treble bottom line E4, bass bottom line G2.
    const rawY=pitches.map(p=>-(p.degree-baseline)*5);
    const bottom=Math.max(78,30-Math.min(...rawY)+(!block?28:0));
    const ys=rawY.map(y=>bottom+y);
    const tabTop=Math.max(bottom+47,Math.max(...ys)+46);
    const h=tabTop+85;
    // Noteheads a diatonic second apart share alternating sides. Separate crowded accidentals.
    const noteShift=[], accidentals=[], lanes=[], seen=new Map(), sameStep=new Map();
    pitches.forEach(p=>sameStep.set(p.degree,(sameStep.get(p.degree)||0)+1));
    pitches.forEach((p,i)=>{
      noteShift[i]=block && i && Math.abs(ys[i]-ys[i-1])<=5 && !noteShift[i-1] ? 11 : 0;
      const mark=block ? (p.alter || sameStep.get(p.degree)>1) : p.alter!==(seen.get(p.degree)||0);
      seen.set(p.degree,p.alter);
      if (!mark) return;
      let lane=0;
      if (block) while (lanes[lane]?.some(y=>Math.abs(y-ys[i])<26)) lane++;
      (lanes[lane]??=[]).push(ys[i]); accidentals.push({i,lane,text:glyph(p.alter)});
    });
    const laneWidth=Math.max(16,...accidentals.map(a=>a.text.length*12+4));
    const baseX=58+lanes.length*laneWidth;
    const step=Math.max(35,laneWidth+20);
    const w=block ? Math.max(204,baseX+50,72+grip.length*49) : Math.max(240,baseX+step*(notes.length-1)+28);
    const xFor=i=>block ? Math.max(baseX,(w+22)/2) : baseX+i*(w-baseX-26)/Math.max(1,notes.length-1);
    let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${block?'柱式和弦':'音阶'}的实音五线谱与标准调弦六线谱"><title>${esc(notes.map(n=>n.name).join('、'))}</title><g fill="none" stroke="var(--mid)">`;
    for(let i=0;i<5;i++)svg+=line(7,bottom-i*10,w-9,bottom-i*10);
    for(let i=0;i<6;i++)svg+=line(7,tabTop+i*9,w-9,tabTop+i*9);
    svg+='</g>'+clefMarkup(treble,bottom);
    svg+=`<g fill="currentColor" font-family="sans-serif" font-weight="700" font-size="13" text-anchor="middle">${['T','A','B'].map((c,i)=>`<text x="21" y="${tabTop+12+i*13}" stroke="var(--score-paper,#fff)" stroke-width="4" paint-order="stroke">${c}</text>`).join('')}</g>`;
    svg+='<g stroke="currentColor" stroke-width="1.3">';
    ys.forEach((y,i)=>{
      const x=xFor(i)+noteShift[i];
      for(let y0=bottom+10;y0<=y;y0+=10)svg+=line(x-11,y0,x+11,y0);
      for(let y0=bottom-50;y0>=y;y0-=10)svg+=line(x-11,y0,x+11,y0);
    });
    svg+='</g><g fill="currentColor">';
    accidentals.forEach(a=>{svg+=`<text x="${xFor(a.i)-11-a.lane*laneWidth}" y="${ys[a.i]+6}" font-family="Georgia,serif" font-size="19" text-anchor="end">${a.text}</text>`;});
    ys.forEach((y,i)=>{
      const x=xFor(i)+noteShift[i], p=pitches[i];
      svg+=`<g><title>${esc(p.name)}${p.octave}</title><ellipse cx="${x}" cy="${y}" rx="${block?7.4:6.3}" ry="4.5" transform="rotate(-16 ${x} ${y})"/>`;
      if (block) svg+=`<ellipse cx="${x}" cy="${y}" rx="2.7" ry="3.8" fill="var(--score-paper,#fff)" transform="rotate(-23 ${x} ${y})"/>`;
      else {
        const up=y>bottom-20, stem=x+(up?5.7:-5.7), tip=y+(up?-28:28), dir=up?1:-1;
        svg+=line(stem,y,stem,tip,'stroke="currentColor" stroke-width="1.5"');
        svg+=`<path d="M ${stem} ${tip} q 1 ${5*dir} 6 ${9*dir} q 6 ${6*dir} 1 ${12*dir} q 2 ${-8*dir} -4 ${-11*dir} l -3 ${-2*dir} z"/>`;
      }
      svg+='</g>';
    });
    svg+='</g>';
    const shapeEvents=block?grip.map(g=>g.shape):scaleFingerings(notes).map(p=>p?[p]:[]);
    shapeEvents.forEach((shape,i)=>{
      const x=block?(shapeEvents.length===1?xFor(0):66+i*(w-92)/Math.max(1,shapeEvents.length-1)):xFor(i);
      shape.forEach(p=>{const y=tabTop+(5-p.string)*9; svg+=`<text x="${x}" y="${y+4}" text-anchor="middle" font-family="ui-monospace,monospace" font-weight="600" font-size="13" fill="currentColor" stroke="var(--score-paper,#fff)" stroke-width="4" paint-order="stroke"><title>${6-p.string} 弦 ${p.fret} 品</title>${p.fret}</text>`;});
      if(!shape.length)svg+=`<text x="${x}" y="${tabTop+69}" text-anchor="middle" font-size="10">音域外</text>`;
    });
    svg+='</svg>';
    return `<section class="cn-part"><div class="cn-heading">${block?'柱式和弦':'音阶'}</div><div class="cn-scroll">${svg}</div>${split?'<p class="cn-note">此配置需分组指弹。六线谱按列分奏，柱式试听同时发声。</p>':''}</section>`;
  }
  function render(element,notes,scale) {
    if(!notes.length || !scale.length) { element.replaceChildren();return; }
    if(!document.getElementById('chord-notation-style')){
      const style=document.createElement('style'); style.id='chord-notation-style';
      style.textContent='.cn-grid{display:flex;align-items:stretch;gap:18px;flex-wrap:wrap}.cn-part{min-width:0;flex:1 1 275px}.cn-part:first-child{flex:0 1 235px}.cn-heading{font-size:.89rem;font-weight:650;margin-bottom:5px}.cn-scroll{overflow-x:auto;background:var(--score-paper,#fff);border-radius:0;color:var(--black)}.cn-scroll svg{display:block;max-width:none}.cn-note,.cn-legend{font-size:.82rem;line-height:1.6;color:var(--mid);margin:7px 0 0}@media(max-width:600px){.cn-grid{display:block}.cn-part+.cn-part{margin-top:13px}}';
      document.head.append(style);
    }
    element.innerHTML=`<div class="cn-grid">${notationPanel(notes,false)}${notationPanel(scale,true)}</div><p class="cn-legend">上方为实音五线谱，下方为标准调弦六线谱。最上行为第 1 弦 E4，最下行为第 6 弦 E2。数字为品位，0 为空弦。</p>`;
  }
  window.ChordNotation={render,voice,panel:notationPanel};
})();
