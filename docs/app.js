(() => {
  'use strict';
  const catalog=ChordCatalog, notation=ChordNotation, audio=ChordAudio;
  const $=id=>document.getElementById(id), names=catalog.keys.slice(0,12);
  const instruments={piano:'钢琴',nylon:'古典吉他',steel:'民谣吉他',cello:'大提琴',horn:'圆号',
    violin:'小提琴',clarinet:'单簧管',bass:'原声贝司',harp:'竖琴',synthbass:'合成贝司',musicbox:'八音盒'};
  const first=catalog.types.find(t=>t.suffix==='maj7'), selected=new Set(),midiHolds=new Map();
  const spec={kind:'chord',key:'C',type:first.id,group:first.group,mode:0,family:catalog.modes[0].family,
    degree:1,size:3,count:3,set:catalog.sets.find(s=>s.size===3).id,inversion:0};
  let options=[],result,voiced=[],midiAccess, soundToken=0;
  const opt=(value,label)=>new Option(label,value);
  const setOptions=(select,pairs)=>select.replaceChildren(...pairs.map(([id,name])=>opt(id,name)));
  const asc=values=>[...values].sort((a,b)=>a-b);
  let keyboardNames=names.slice();
  function noteName(midi){
    const spelling=keyboardNames[midi%12];
    const natural={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[spelling[0]];
    const offset=[...spelling.slice(1)].reduce((sum,acc)=>sum+(acc==='♯'?1:-1),natural);
    return spelling+(Math.round((midi-offset)/12)-1);
  }
  function showStatus(text=''){$('queryStatus').textContent=text}
  function silence(){
    soundToken++;
    for(const hit of midiHolds.values())hit.off();
    midiHolds.clear();ChordBoard.stop();showStatus();
  }
  function tempo(){return Math.max(35,Math.min(240,$('tempo').valueAsNumber||90))}
  async function sound(notes,scale=false){
    const token=++soundToken,beat=60/tempo();
    const events=notes.map((n,i)=>({midi:n.midi,velocity:scale?.76:.8,start:scale?i*beat/2:0,duration:scale?beat*.46:beat*2}));
    try{if(events.length)await audio.play($('instrument').value,events);else audio.stop()}
    catch(e){if(token===soundToken)showStatus(e.message)}
  }
  const method=()=>$('lookupMethod').value;
  function showPiano(){
    if(!$('piano').childElementCount)return;
    for(const key of $('piano').children)key.setAttribute('aria-pressed',String(selected.has(+key.dataset.note)));
    $('selectedNotes').textContent=selected.size?asc(selected).map(noteName).join(' · '):'—';
    $('clearKeys').disabled=!selected.size;
  }
  function piano(){
    keyboardNames=names.slice();
    for(const tone of catalog.resolve({kind:'mode',key:spec.key}).scale)keyboardNames[tone.midi%12]=tone.name;
    const base=+$('octave').value, piano=$('piano');piano.replaceChildren();let whiteCount=0;
    for(let midi=base;midi<=base+36;midi++){
      const pc=midi%12, black=[1,3,6,8,10].includes(pc), key=document.createElement('button');
      key.className=black?'blackKey':'whiteKey';key.dataset.note=midi;
      if(black)key.style.left=(whiteCount/22*100)+'%';else whiteCount++;
      key.setAttribute('aria-label',noteName(midi));key.title=noteName(midi);
      key.textContent=pc===0?noteName(midi):keyboardNames[pc];
      key.onclick=()=>toggle(midi);piano.append(key);
    }
    showPiano();
  }
  function paint(){
    $('block').disabled=$('scale').disabled=!result;
    $('symbol').textContent=result?result.symbol:'等待选音';
    $('quality').textContent=result?result.quality+' · 低音 '+result.bass:'';
    $('resultMeta').textContent=result?'构成音 '+result.names.join('　')+'　／　音程 '+result.formula+'　／　'+result.scaleName:'';
    if(result)notation.render($('scoreView'),voiced,result.scale);else $('scoreView').replaceChildren();
  }
  function recognize(index=0){
    const pitches=asc(selected);
    options=catalog.identify(pitches,spec.key);
    setOptions($('readings'),options.map((chord,i)=>[i,chord.symbol+' · '+chord.quality]));
    $('readingField').hidden=options.length<2;$('readings').value=String(index);
    result=options[index];
    if(!result&&pitches.length>=3){
      const bass=pitches[0]%12;
      const intervals=asc(new Set(pitches.map(n=>(n-bass+12)%12)));
      const set=catalog.sets.find(s=>s.intervals.join(',')===intervals.join(','));
      result=catalog.resolve({kind:'set',key:names[bass],set:set.id});
      result={...result,quality:'按最低音标记的音级集合'};
    }
    voiced=pitches.map(midi=>({midi,name:result?.notes.find(n=>n.midi%12===midi%12)?.name??names[midi%12]}));
    paint();showPiano();
  }
  function backToKeys(){
    $('lookupMethod').value='keyboard';$('queryFilters').hidden=true;
  }
  function toggle(midi){
    if(!selected.has(midi)&&selected.size>=6){showStatus('已选 6 个音。点一个已选琴键即可替换。');return}
    silence();backToKeys();
    if(selected.has(midi))selected.delete(midi);else selected.add(midi);
    recognize();
    if(voiced.length)void sound(voiced);
  }
  function filter(label,id,pairs,value,apply){
    const field=document.createElement('label'),s=document.createElement('select');s.id=id;
    setOptions(s,pairs);s.value=String(value);s.onchange=()=>{
      spec.inversion=0;apply(s.value);silence();manual();$(id)?.focus({preventScroll:true});
    };
    field.append(label,s);$('queryFilters').append(field);
  }
  const choices=items=>items.map(value=>[value,value]);
  function manual(){
    const kind=method();$('queryFilters').replaceChildren();$('queryFilters').hidden=false;
    if(kind==='chord'){
      filter('类别','group',choices(catalog.groups),spec.group,v=>{spec.group=v;spec.type=catalog.types.find(t=>t.group===v).id});
      filter('类型','type',catalog.types.filter(t=>t.group===spec.group).map(t=>[t.id,t.name+' '+t.suffix]),spec.type,v=>spec.type=+v);
    }else if(kind==='dominant'){
      const types=catalog.types.filter(t=>t.suffix===''||t.group==='挂留'||t.group==='变化属和弦'||/^(7|9|11|13)/.test(t.suffix));
      filter('属和弦类型','type',types.map(t=>[t.id,t.name]),spec.type,v=>spec.type=+v);
    }else if(kind==='mode'){
      filter('家族','lookupFamily',choices([...new Set(catalog.modes.map(m=>m.family))]),spec.family,v=>{spec.family=v;spec.mode=catalog.modes.find(m=>m.family===v).id});
      filter('调式','lookupMode',catalog.modes.filter(m=>m.family===spec.family).map(m=>[m.id,m.name]),spec.mode,v=>spec.mode=+v);
      filter('级数','degree',choices([1,2,3,4,5,6,7]),spec.degree,v=>spec.degree=+v);
      filter('叠置','size',[[3,'三和弦'],[4,'七和弦']],spec.size,v=>spec.size=+v);
    }else if(kind==='set'){
      filter('音数','setCount',choices(Array.from({length:12},(_,i)=>i+1)),spec.count,v=>{spec.count=+v;spec.set=catalog.sets.find(s=>s.size===+v).id});
      filter('半音距','set',catalog.sets.filter(s=>s.size===spec.count).map(s=>[s.id,s.intervals.join(' ')+'　'+s.name]),spec.set,v=>spec.set=+v);
    }
    result=catalog.resolve({...spec,kind});voiced=notation.voice(result.notes);
    filter('转位','inversion',result.inversions.map((name,i)=>[i,(i?'转位 '+i:'原位')+'　'+name]),spec.inversion,v=>spec.inversion=+v);
    $('readingField').hidden=true;paint();
  }
  $('lookupMethod').onchange=()=>{
    silence();spec.inversion=0;
    if(method()==='keyboard'){backToKeys();recognize();return}
    if(method()==='dominant')spec.type=4;
    if(method()==='chord'){spec.type=first.id;spec.group=first.group}
    manual();
  };
  document.addEventListener('atlas-board-chord',({detail})=>{
    if(detail.notes.length<3||detail.notes.length>6)return;
    selected.clear();detail.notes.forEach(m=>selected.add(m));backToKeys();
    const match=catalog.identify(detail.notes,spec.key).findIndex(c=>c.symbol===detail.symbol);
    recognize(Math.max(0,match));
  });
  $('readings').onchange=()=>recognize(+$('readings').value);
  $('octave').onchange=piano;
  $('clearKeys').onclick=()=>{silence();selected.clear();backToKeys();recognize()};
  $('block').onclick=()=>{silence();if(result)void sound(voiced)};
  $('scale').onclick=()=>{silence();if(result)void sound(result.scale,true)};
  $('stop').onclick=()=>{silence();showStatus('已停止')};
  setOptions($('tonic'),choices(catalog.keys));setOptions($('instrument'),Object.entries(instruments));
  function configure(){ChordBoard.configure(spec.key,$('instrument').value)}
  $('tonic').onchange=()=>{silence();spec.key=$('tonic').value;piano();configure();method()==='keyboard'?recognize():manual()};
  $('instrument').onchange=()=>{silence();configure()};
  $('tempo').onchange=()=>{$('tempo').value=tempo()};
  function receive(port,event){
    const [raw,note,velocity]=event.data, cmd=raw&240;
    if(cmd!==128&&cmd!==144)return;
    const id=port.id+'-'+(raw&15)+'-'+note,on=cmd===144&&velocity>0;
    if(!on){
      midiHolds.get(id)?.off();midiHolds.delete(id);ChordBoard.release(id);
      // Keep the last complete voicing visible after the fingers leave the keys.
      return;
    }
    if($('midiMode').value==='pads'){
      const i=[60,62,64,65,67,69,71].indexOf(note);
      if(i>=0){ChordBoard.release(id);ChordBoard.press(id,i,velocity/127)}
      return;
    }
    const held=midiHolds.get(id);held?.off();midiHolds.delete(id);
    const pitches=new Set([...midiHolds.values()].map(v=>v.note));pitches.add(note);
    if(pitches.size>6){showStatus('键盘识别最多支持 6 个音');return}
    const off=audio.hold($('instrument').value,[note],velocity/127);midiHolds.set(id,{note,off});
    backToKeys();selected.clear();pitches.forEach(n=>selected.add(n));recognize();showStatus();
  }
  function bindMidi(){
    const ports=[...midiAccess.inputs.values()].filter(p=>p.state==='connected');
    for(const port of ports)port.onmidimessage=e=>receive(port,e);
    $('midiState').textContent=ports.length?'已连接 '+ports.map(p=>p.name).join('、'):'等待 MIDI 键盘';
  }
  $('midi').onclick=async()=>{
    try{
      if(!navigator.requestMIDIAccess)throw Error('当前浏览器未提供 MIDI 输入，可使用页面琴键。');
      midiAccess??=await navigator.requestMIDIAccess();bindMidi();$('midiModeField').hidden=false;
      midiAccess.onstatechange=e=>{if(e.port.state==='disconnected')silence();bindMidi()};
    }catch(e){$('midiState').textContent=e.message}
  };
  $('midiMode').onchange=()=>{silence();if($('midiMode').value==='pads')$('modeBoard').open=true};
  window.addEventListener('blur',silence);window.addEventListener('pagehide',silence);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')silence()});
  window.addEventListener('chordaudioerror',e=>showStatus(e.detail?.message||'音色加载失败'));
  piano();recognize();configure();
  if(location.hash==='#modeBoard')$('modeBoard').open=true;
})();
