(() => {
'use strict';
const catalog = window.ChordCatalog;
const notation = window.ChordNotation;
const audio = window.ChordAudio;
const byId = id => document.getElementById(id);
const instruments = {nylon:'古典吉他', piano:'钢琴', cello:'大提琴', steel:'民谣吉他', horn:'圆号',violin:'小提琴',clarinet:'单簧管',bass:'原声贝司',harp:'竖琴',synthbass:'合成贝司',musicbox:'八音盒'};
const letters = ['A','S','D','F','G','H','J'];
const held = new Map();
const assignments = new Map();
let tonic='C', instrument='piano', activeMode=0, laneObserver, scoreObserver;
let scalePreviewToken = 0;
const degreeName = ['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ'];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, action, cls) {
  const btn = el('button', cls, text);
  btn.type = 'button';
  btn.onclick = action;
  return btn;
}
function choices(select, list) {
  select.replaceChildren(...list.map(([value,name])=>new Option(name,value)));
}
function say(text) { byId('boardStatus').textContent = text; }
function release(id) {
  const hit = held.get(id);
  if (!hit) return;
  held.delete(id);
  hit.off();
  if (![...held.values()].some(v=>v.degree===hit.degree)) byId('pads').children[hit.degree]?.classList.remove('active');
}
function stopAll() {
  for (const id of Array.from(held.keys())) release(id);
  audio.stop();
  scalePreviewToken++;
  document.querySelectorAll('.played').forEach(card=>card.classList.remove('played'));
}
function degreeSpec(mode, degree, size=3) { return {kind:'mode',key:tonic,mode,degree,size,inversion:0}; }
function assignment(mode, degree) {
  return assignments.get(mode+'-'+degree) || degreeSpec(mode,degree);
}
function press(id, index, velocity=.8) {
  if (!byId('modeBoard').open || held.has(id)) return;
  const result=catalog.resolve(assignment(activeMode,index+1));
  const notes=notation.voice(result.notes).map(n=>n.midi);
  document.dispatchEvent(new CustomEvent('atlas-board-chord',{detail:{notes,symbol:result.symbol}}));
  const off=audio.hold(instrument,notes,velocity);
  held.set(id,{degree:index,off});
  byId('pads').children[index].classList.add('active');
  say(instruments[instrument]+' · '+result.symbol);
}
function updatePads() {
  const pads=byId('pads');
  
  pads.replaceChildren();
  letters.forEach((key,index)=>{
    const chord=catalog.resolve(assignment(activeMode,index+1));

    const pad=el('button');
    pad.append(el('small','',key+' / '+degreeName[index]),el('strong','',chord.symbol));
    pad.setAttribute('aria-label',key+' 演奏 '+chord.symbol);
    pad.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault(); pad.setPointerCapture(e.pointerId);press('touch'+e.pointerId,index);
    };
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>release('touch'+e.pointerId);
    pad.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)press('focus'+index,index)}};
    pad.onkeyup=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();release('focus'+index)}};
    pad.onblur=()=>release('focus'+index);
    pad.onclick=e=>{if(e.detail===0 && !e.pointerType && !held.size && !pad.matches(':focus')){press('assist'+index,index);setTimeout(()=>release('assist'+index),320)}};
    pads.append(pad);
  });
  byId('activeMode').value=String(activeMode);
  
}
function visibleModes() {
  const family=byId('family').value;
  return catalog.modes.filter(m=>family==='*'||m.family===family);
}
function jump(mode) {
  const lane=document.getElementById('lane-'+mode);
  if(!lane)return;
  byId('lanes').scrollLeft=lane.offsetLeft-byId('lanes').firstElementChild.offsetLeft;
  byId('jump').value=String(mode);
}
function changeMode(mode, locate) {
  stopAll();activeMode=mode;updatePads();
  if(locate)jump(mode);
}
function collection(mode) {
  const entries=[], seen=new Set();
  const scale=catalog.resolve(degreeSpec(mode.id,1)).scale;
  const allowed=new Set(mode.steps);
  const category=byId('category').value;
  function add(spec,symbol,degree,group) {
    const id=degree+'-'+symbol;
    if(seen.has(id)||category!=='*'&&category!==group)return;
    seen.add(id);entries.push({spec,degree,group});
  }
  for(const size of [3,4]) {
    for(let degree=1;degree<=7;degree++){
      const spec=degreeSpec(mode.id,degree,size);
      add(spec,catalog.resolve(spec).symbol,degree,size===3?'三和弦':'七和弦');
    }
  }
  for(const type of catalog.types) {
    for(let degree=1;degree<=7;degree++) {
      const offset=mode.steps[degree-1];
      if(type.tones.every(([,semi])=>allowed.has((offset+semi)%12))){
        const root=scale[degree-1].name;
        add({kind:'chord',key:root,type:type.id,inversion:0},root+type.suffix,degree,type.group);
      }
    }
  }
  return {entries,scale};
}
function playClip(card, hit, notes, scale) {
  stopAll();const token=scalePreviewToken;
  const beat=60/(Number(byId('tempo').value)||90);
  const events=notes.map((n,i)=>({midi:n.midi,start:scale?i*beat/2:0,duration:scale?beat*.47:beat*4}));
  card.classList.add('played');
  say(instruments[instrument]+' · '+hit);
  audio.play(instrument,events).then(()=>{
    if(token!==scalePreviewToken)return;
    const last=events.at(-1);
    setTimeout(()=>{if(token===scalePreviewToken)card.classList.remove('played')},(last.start+last.duration+.15)*1000);
  }).catch(err=>{if(token===scalePreviewToken){card.classList.remove('played');say(err.message)}});
}
function makeCard(item, mode, scale) {
  const card=el('article','card');
  const spec={...item.spec};
  const title=el('h4'), meta=el('p','meta'), music=el('div','score');
  const heading=el('div','cardTitle'); heading.append(title,el('small','',degreeName[item.degree-1]+' 级'));
  const actions=el('div','actions'), inversion=el('select');
  inversion.setAttribute('aria-label','和弦转位');
  let current, voiced;
  function notes(){return voiced || (voiced=notation.voice(current.notes))}
  function draw(){music.innerHTML=notation.panel(notes(),false)}
  music._draw=draw;
  function update(){
    current=catalog.resolve(spec);voiced=null;
    title.textContent=current.symbol;meta.textContent=current.quality+'　'+current.names.join(' ');
    if(music.childElementCount)draw();
  }
  update();choices(inversion,current.names.map((n,i)=>[i,(i?'转位 '+i:'原位')+' · '+n]));
  inversion.onchange=()=>{stopAll();spec.inversion=Number(inversion.value);update()};
  actions.append(button('▶ 和弦',()=>{
    document.dispatchEvent(new CustomEvent('atlas-board-chord',{detail:{notes:notes().map(n=>n.midi),symbol:current.symbol}}));
    playClip(card,current.symbol,notes(),false);
  },'listen'),
    button('▶ 音阶',()=>playClip(card,tonic+' '+mode.name,scale,true)),inversion);
  const expansion=el('details');expansion.append(el('summary','','音阶双谱'));
  expansion.ontoggle=()=>{if(expansion.open && expansion.children.length===1){const view=el('div');view.innerHTML=notation.panel(scale,true);expansion.append(view)}};
  const assign=button('设为琴键 '+letters[item.degree-1],()=>{
    assignments.set(mode.id+'-'+item.degree,{...spec});changeMode(mode.id,false);
    say(current.symbol+' 已分配给 '+letters[item.degree-1]+' 键');
  },'assign');
  card.append(heading,meta,music,actions,assign,expansion);
  scoreObserver.observe(music);
  return card;
}
function renderBoard() {
  stopAll();
  laneObserver?.disconnect();scoreObserver?.disconnect();
  const modes=visibleModes();
  if(!modes.some(m=>m.id===activeMode))activeMode=modes[0].id;
  choices(byId('activeMode'),modes.map(m=>[m.id,m.name]));
  choices(byId('jump'),modes.map(m=>[m.id,m.name]));
  updatePads();
  const track=byId('lanes');track.replaceChildren();track.scrollLeft=0;
  scoreObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){entry.target._draw();scoreObserver.unobserve(entry.target)}
  },{rootMargin:'250px'});
  laneObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){entry.target._populate();laneObserver.unobserve(entry.target)}
  },{root:track,rootMargin:'0px 220px'});
  let total=0;
  for(const mode of modes) {
    const {entries,scale}=collection(mode);total+=entries.length;
    const lane=el('section','lane');lane.id='lane-'+mode.id;
    const head=el('div','lanehead');head.append(el('h3','',mode.name),el('small','',scale.slice(0,7).map(n=>n.name).join('　')+'　/　'+entries.length+' 项'));
    const list=el('div','cardlist');list.tabIndex=0;list.setAttribute('aria-label',mode.name+'和弦列表');
    lane.append(head,list);track.append(lane);
    lane._populate=()=>{const batch=document.createDocumentFragment();for(const item of entries)batch.append(makeCard(item,mode,scale));if(!entries.length)batch.append(el('p','meta','此调式没有符合条件的和弦。'));list.append(batch)};
    laneObserver.observe(lane);
  }
  byId('boardSummary').textContent=tonic+' 主音 · '+modes.length+' 个同主音调式 · '+total+' 项。各列收录构成音均在该音阶内的和弦。';
  jump(activeMode);
}
window.addEventListener('keydown',e=>{
  if(!byId('modeBoard').open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing)return;
  if(e.code==='Escape'){stopAll();return}
  const idx=letters.indexOf(e.code.replace(/^Key/,''));
  if(idx<0 || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable)return;
  if(e.target.tagName==='SELECT')return;
  e.preventDefault();if(!e.repeat)press(e.code,idx);
});
window.addEventListener('keyup',e=>release(e.code));
window.addEventListener('blur',stopAll);window.addEventListener('pagehide',stopAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()});
window.addEventListener('chordaudioerror',e=>say(e.detail?.message||'音色加载失败，请确认已完整解压。'));
choices(byId('family'),[['*','全部家族'],...[...new Set(catalog.modes.map(m=>m.family))].map(f=>[f,f])]);
choices(byId('category'),[['*','全部类别'],...catalog.groups.map(g=>[g,g])]);
for(const id of ['family','category'])byId(id).onchange=e=>{renderBoard();e.target.blur()};
byId('activeMode').onchange=e=>{changeMode(Number(e.target.value),true);e.target.blur()};
byId('jump').onchange=e=>{jump(Number(e.target.value));e.target.blur()};
byId('restore').onclick=()=>{for(let d=1;d<=7;d++)assignments.delete(activeMode+'-'+d);changeMode(activeMode,false);say('已恢复本调式各级三和弦')};

for(const [id,dir] of [['prev',-1],['next',1]])byId(id).onclick=()=>{const track=byId('lanes'),lane=track.firstElementChild;track.scrollBy({left:dir*(lane.offsetWidth+12),behavior:'smooth'})};
byId('lanes').onscroll=()=>{const track=byId('lanes');if(!track.firstElementChild)return;const i=Math.round(track.scrollLeft/(track.firstElementChild.offsetWidth+12));byId('jump').value=track.children[i]?.id.slice(5)??''};
byId('modeBoard').ontoggle=()=>{
  if(byId('modeBoard').open){if(!byId('lanes').childElementCount)renderBoard()}
  else stopAll();
};
function configure(key,sound){
  const changed=key!==tonic;
  tonic=key;instrument=sound;
  if(changed){assignments.clear();activeMode=0;byId('lanes').replaceChildren()}
  if(byId('modeBoard').open){if(changed)renderBoard();else updatePads()}
}
window.ChordBoard={configure,press,release,stop:stopAll};
})();
