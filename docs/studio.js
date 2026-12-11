(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {profiles,byId}=StudioStyles;
  const styleTracks=EnsembleOrchestration.tracks;
  const audio=ChordAudio, bank=AtlasGM, storeKey='chord-atlas-console-v2';
  function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(state))}catch{}}
  function clamp(value,lo,hi,fallback){return Number.isFinite(value)?Math.min(hi,Math.max(lo,value)):fallback}
  function validSound(sound,drum){
    return Object.hasOwn(drum?Ensemble.kits:Ensemble.instruments,sound)||
      (bank.entries.has(sound)&&(bank.entries.get(sound).bank===128)===drum);
  }
  const saved=read(storeKey),old=read('chord-atlas-studio-v1');
  const wasEdited=old.tracks?.some((t,i)=>Ensemble.defaults[i]&&(t.role!==Ensemble.defaults[i][0]||
    t.sound!==Ensemble.defaults[i][1]||t.enabled===false||t.solo||t.pan||Number.isFinite(t.volume)&&t.volume!==100));
  const params=new URLSearchParams(location.search);
  const requestedWork=BachWorks.presets.find(w=>w.id===params.get('work'));
  const initial=byId.get(requestedWork||params.get('style')==='bach'?'bach':saved.style)??profiles[0];
  const state={style:initial.id,bpm:clamp(saved.bpm??old.bpm,35,240,initial.bpm),tempoEdited:saved.tempoEdited===true,
    bachWork:(requestedWork??BachWorks.presets.find(w=>w.id===saved.bachWork))?.id??'',
    risk:clamp(saved.risk,0,1,.35),riskVersion:2,
    seed:Number.isInteger(saved.seed)&&saved.seed>=0&&saved.seed<=4294967295?saved.seed:crypto.getRandomValues(new Uint32Array(1))[0],
    peakHold:clamp(saved.peakHold,0,2,.8),dynamics:clamp(saved.dynamics,0,100,76),volume:clamp(saved.volume,0,100,100),
    tonic:ChordCatalog.keys.includes(saved.tonic)?saved.tonic:'',
    mode:saved.mode==='harmony'||(!saved.mode&&old.streamMode==='harmony')?'harmony':'ensemble',
    orchestration:(saved.orchestration==='custom'||(!saved.orchestration&&wasEdited))?'custom':'auto'};
  if((requestedWork||params.get('style')==='bach')&&!state.tempoEdited)state.bpm=initial.bpm;
  function sanitize(track,base,pure=false){
    const t=track||{}, role=pure?'harmony':Object.hasOwn(Ensemble.roles,t.role)?t.role:base.role,drum=role==='drums';
    const sound=validSound(t.sound,drum)?t.sound:validSound(base.sound,drum)?base.sound:drum?'auto':'piano';
    return {...base,role:HarmonyParts.isHarmony(role)?HarmonyParts.role(sound):role,sound,
      support:!pure&&HarmonyParts.isHarmony(role)&&(t.support??(['strings','winds'].includes(t.role)||!t.role&&base.support)),
      enabled:t.enabled??base.enabled,solo:t.solo===true,volume:clamp(t.volume,0,150,base.volume),
      pan:clamp(t.pan,-100,100,base.pan),style:byId.has(t.style)?t.style:'follow',
      touch:clamp(t.touch,0,100,50),lane:Object.hasOwn(EnsembleRegisters.lanes,t.lane)?t.lane:'auto',
      guitarColor:['bright','distant'].includes(t.guitarColor)?t.guitarColor:'auto',
      octaves:clamp(t.octaves,-1,2,1),risk:saved.riskVersion===2&&Number.isFinite(t.risk)?clamp(t.risk,0,1,null):null};
  }
  function applyBand(){
    state.tracks=styleTracks(byId.get(state.style),bank.installed);
    state.pure={...state.tracks[0],support:false,enabled:true,pan:0,volume:100};
  }
  applyBand();
  if(state.orchestration==='custom'){
    const prior=saved.tracks??old.tracks;
    state.tracks=state.tracks.map((t,i)=>sanitize(prior?.[i],t));
    let count=0;
    for(const t of state.tracks)if(t.role==='melody'&&++count>2)t.role=HarmonyParts.role(t.sound);
    state.pure=sanitize(saved.pure??state.tracks.find(t=>HarmonyParts.isHarmony(t.role)),state.pure,true);
  }
  function mix(){
    if(state.mode!=='harmony')return state.tracks;
    const desks=state.tracks.filter(t=>HarmonyParts.isHarmony(t.role));
    return desks.length?desks:[state.pure];
  }
  function trackNumber(track){
    const index=state.tracks.indexOf(track);
    return String(index<0?1:index+1).padStart(2,'0');
  }
  function config(){
    const tracks=mix().map(t=>{
      if(!bank.entries.has(t.sound)||bank.installed)return t;
      return {...t,sound:HarmonyParts.isHarmony(t.role)?HarmonyParts.substitute(t.sound):({drums:'auto',melody:'nylon',bass:'bass'})[t.role]};
    });
    return {tracks,dynamics:state.dynamics/100,risk:state.risk,pure:state.mode==='harmony',tonic:state.tonic};
  }
  const opt=(value,label)=>new Option(label,value);
  function fillStyles(select,includeFollow=false){
    select.replaceChildren(...(includeFollow?[opt('follow','跟随整体')]:[]),...profiles.map(p=>opt(p.id,p.name)));
  }
  function fillSounds(select,t,filter=''){
    const drum=t.role==='drums', groups=new Map(),q=filter.trim().toLowerCase();
    function add(group,id,label){
      if(q&&id!==t.sound&&!(group+' '+label).toLowerCase().includes(q))return;
      if(!groups.has(group)){const g=document.createElement('optgroup');g.label=group;groups.set(group,g)}
      groups.get(group).append(opt(id,label));
    }
    Object.entries(drum?Ensemble.kits:Ensemble.instruments).forEach(([id,name])=>add('基础音色',id,name));
    for(const [id,p] of bank.entries){
      if(drum!==(p.bank===128)||!bank.installed&&id!==t.sound)continue;
      add(p.group,id,(bank.installed?'':'需导入 · ')+String(p.program+1).padStart(3,'0')+' '+p.name);
    }
    select.replaceChildren(...groups.values());select.value=t.sound;
  }
  function custom(){
    state.orchestration='custom';
    $('orchestration').value='custom';
  }
  let active=false,transport,version=0,animation=0,timeline,preview,shown,shownStep=-1,shownBeat=-1;
  let seeking,editingDepth=false,depthMark=-1;
  const depthInput=$('phraseNumber');
  const noteRolls=StudioMonitors.rolls();
  const showFifths=StudioMonitors.fifths($('fifths'),$('fifthsPath'));
  $('peakHold').value=state.peakHold;$('peakTime').textContent=state.peakHold.toFixed(1)+' s';
  StudioMonitors.spectrum($('spectrum'),$('peakHold'),$('peakTime'));
  $('peakHold').onchange=()=>{state.peakHold=$('peakHold').valueAsNumber;save()};
  let inspect=0,railStart=-1,lastView;
  function previewView(phrase){
    const parts=new Map(phrase.tracks.map(t=>[t.index,t.events]));
    return {now:0,phrase,position:0,index:0,frames:[{start:0,index:0,length:phrase.length,phrase,parts}]};
  }
  function resetPreview(){
    timeline=PhraseTimeline.create({style:state.style,bpm:state.bpm,seed:state.seed,work:state.bachWork,loopWork:!!state.bachWork},config());
    preview=timeline.next();editingDepth=false;showFrame(preview,0,true);
  }
  function status(text){$('error').textContent=text}
  const fmt=n=>String(Math.round(n*100)/100);
  function bars(beats,meter){
    const quarters=beats/meter;
    const names={0.125:'⅛',0.25:'¼',0.5:'½',0.75:'¾'};
    return (names[quarters]??fmt(quarters))+' 小节';
  }
  function showTonic(){
    const original=shown.originalKey??shown.key, target=state.tonic||original;
    $('tonic').options[0].textContent='自动 · '+original;
    if(active&&transport)$('playState').textContent=shown.key===target?'播放中':'待换调 · '+target;
  }
  function showFrame(phrase,time,force=false,view=previewView(phrase)){
    if(!phrase)return;
    lastView=view;
    noteRolls.render(view,mix(),active&&!!transport,state.volume);
    const changed=shown!==phrase||force;
    const mark=Math.min(16,Math.floor(16*time/phrase.length));
    if(mark!==depthMark){$('depthNeedle').setAttribute('transform','translate(0 '+mark+')');depthMark=mark}
    if(changed){
      shown=phrase;shownStep=-1;shownBeat=-1;showTonic();
      if(!editingDepth)depthInput.value=String(phrase.number+1);
      $('prevPhrase').disabled=phrase.number===0;
      $('sectionRole').textContent=phrase.stage;
      const marks=[phrase.curve.from,phrase.curve.peak,phrase.curve.to].map(EnsemblePerformance.marking);
      $('dynamicMark').textContent=marks.filter((m,i)=>m!==marks[i-1]).join(' → ');
      $('scheme').textContent=phrase.progression;$('scheme').title=phrase.progression;
      $('timeSig').textContent=phrase.meter+'/4';
      $('barLength').textContent=fmt(phrase.meter*60/phrase.bpm)+' 秒';
      railStart=-1;
      trackStatus();
    }
    const sec=60/phrase.bpm,beat=Math.floor(time/sec+1e-6);
    if(beat!==shownBeat){
      shownBeat=beat;
      const maxBar=Math.ceil((phrase.beatOffset+phrase.length/sec-.00001)/phrase.meter);
      const bar=Math.min(maxBar,1+Math.floor((phrase.beatOffset+beat)/phrase.meter));
      $('position').textContent='第 '+(phrase.number+1)+' 句 · '+bar+' / '+maxBar+' 小节';
    }
    let i=0;while(i+1<phrase.steps.length&&phrase.boundaries[i+1]<=time+.0001)i++;
    const frameIndex=view.frames.findIndex(f=>f.phrase===phrase);
    const before=phrase.steps[i-1]??view.frames[frameIndex-1]?.phrase.steps.at(-1);
    const after=phrase.steps[i+1]??view.frames[frameIndex+1]?.phrase.steps[0];
    showFifths(before,phrase.steps[i],after);
    if(i===shownStep)return;
    const start=StudioMonitors.windowStart(i,phrase.steps.length);
    if(start!==railStart){
      $('timeline').replaceChildren(...phrase.steps.slice(start,start+12).map(step=>{
        const cell=document.createElement('li'),name=document.createElement('b'),rn=document.createElement('small');
        name.textContent=HarmonyLab.resolve(step).symbol;rn.textContent=step.roman.split(' ').at(-1);
        cell.title=step.roman+' · '+fmt(step.beats)+' 拍';cell.append(name,rn);return cell;
      }));
      railStart=start;
    }
    const cells=$('timeline').children;
    $('timeline').querySelector('[aria-current]')?.removeAttribute('aria-current');
    const current=cells[i-start];current.setAttribute('aria-current','step');shownStep=i;
    const rail=$('timeline'),r=rail.getBoundingClientRect(),c=current.getBoundingClientRect();
    if(c.left<r.left||c.right>r.right)rail.scrollLeft+=c.left-r.left;
    const step=phrase.steps[i],local=step.roman.match(/^([A-G][♯♭]* (?:大调|小调)) /);
    const scaleName={minor:'小调',dorian:'多利亚',mixolydian:'混合利底亚',blues:'布鲁斯'}[phrase.mode]??'大调';
    $('keyName').textContent=local?.[1]??(phrase.key+' '+scaleName);
    $('currentChord').textContent=HarmonyLab.resolve(step).symbol;
    $('duration').textContent=fmt(step.beats)+' 拍 · '+bars(step.beats,phrase.meter);
  }
  function runState(loading=false){
    $('run').setAttribute('aria-pressed',String(active));$('runLabel').textContent=active?'停止生成':'开始生成';
    $('runIcon').textContent=active?'■':'▶';$('playState').textContent=active?(loading?'载入音色':'播放中'):'待奏';
    if(active&&!loading)showTonic();
    if(!active)$('mixNote').textContent='点击轨道编号可调节 risk、声像与试听。';
  }
  function halt(){
    seeking?.controller.abort();seeking=null;
    version++;active=false;cancelAnimationFrame(animation);audio.stop();transport=null;
    runState();trackStatus();
  }
  async function start(){
    const token=++version,first=preview,score=timeline;
    active=true;runState(true);status('');
    let initial=true;
    try{
      const session=await audio.stream('piano',()=>{if(initial){initial=false;return first}return score.next()},
        {trackMix:mix(),onError:e=>{if(token===version){halt();resetPreview();status(e.message)}}});
      if(token!==version||!session)return;
      transport=session;applyMix();runState();
      const tick=()=>{
        if(token!==version||!active)return;
        const view=session.current();showFrame(view.phrase,view.position,false,view);animation=requestAnimationFrame(tick);
      };
      tick();
    }catch(e){if(token===version){halt();resetPreview();status(e.message)}}
  }
  function restart(){
    const resume=seeking?.resume??active;halt();status('');resetPreview();if(resume)void start();
  }
  function currentIndex(){
    return seeking?.index??transport?.current().phrase.number??shown.number;
  }
  async function goToPhrase(index,resume=seeking?.resume??active){
    halt();editingDepth=false;depthInput.value=String(index+1);
    const request={index,resume,controller:new AbortController()};
    seeking=request;$('prevPhrase').disabled=index===0;
    $('playState').textContent='定位中';$('runLabel').textContent='取消定位';$('runIcon').textContent='■';
    try{
      const phrase=await timeline.seek(index,request.controller.signal,n=>{
        $('playState').textContent='定位中 · '+(n+1)+' / '+(index+1);
      });
      if(seeking!==request)return;
      seeking=null;preview=phrase;runState();status('');showFrame(preview,0,true);
      if(resume)void start();
    }catch(e){
      if(seeking===request){halt();resetPreview();status(e.message)}
    }
  }
  function scoreEdited(){
    const at=active?timeline.cursor:currentIndex();
    timeline.configure(at,config());
    if(!active)void goToPhrase(at);
  }
  function commitDepth(){
    const raw=depthInput.value.trim(),n=Number(raw);
    editingDepth=false;
    if(!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<1){
      depthInput.value=String(currentIndex()+1);status('乐句编号须为从 1 开始的正整数。');return;
    }
    void goToPhrase(n-1);
  }
  $('prevPhrase').onclick=()=>void goToPhrase(Math.max(0,currentIndex()-1));
  $('nextPhrase').onclick=()=>void goToPhrase(currentIndex()+1);
  depthInput.onfocus=()=>depthInput.select();
  depthInput.oninput=()=>{editingDepth=true};
  depthInput.onblur=()=>{if(editingDepth)commitDepth()};
  depthInput.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();commitDepth();depthInput.blur()}
    if(e.key==='Escape'){editingDepth=false;depthInput.value=String(currentIndex()+1);depthInput.blur()}
  };
  $('run').onclick=()=>{
    if(seeking)void goToPhrase(shown.number,false);
    else if(active)void goToPhrase(currentIndex(),false);
    else void start();
  };
  function trackStatus(){
    const tracks=mix(),hasSolo=tracks.some(t=>t.solo&&t.enabled);
    if(shown){
      const lead=tracks.findIndex(t=>t.role==='melody');
      const audibleLead=shown.tracks.some(part=>part.index===lead&&part.role==='melody'&&tracks[lead]?.enabled&&(!hasSolo||tracks[lead].solo));
      $('themeField').hidden=!audibleLead||!shown.theme;
      $('themeName').textContent=shown.theme;
      const sounding=shown.tracks.filter(part=>HarmonyParts.isHarmony(part.role)&&tracks[part.index]?.enabled&&(!hasSolo||tracks[part.index].solo));
      const patterns=[...new Set(sounding.map(part=>part.detail))];
      const summary=patterns[0]??'休止';
      $('rhythmName').textContent=patterns.length>1?summary+' 等 '+patterns.length+' 种':summary;
      $('rhythmName').title=patterns.join(' / ');
      if($('trackDialog').open)showTechnique();
    }
    [...$('tracks').children].forEach((row,i)=>{
      const t=tracks[i];if(!t)return;
      const part=shown?.tracks.find(x=>x.index===i);
      const text=!t.enabled||hasSolo&&!t.solo?'静音':!active?'待奏':part?'演奏':'休止';
      if(row.dataset.state!==text){row.dataset.state=text;row.querySelector('small').textContent=text}
      row.querySelector('small').title=active&&part?part.detail||Ensemble.roles[part.role]:text;
    });
  }
  function applyMix(){
    const tracks=mix(),hasSolo=tracks.some(t=>t.enabled&&t.solo);
    tracks.forEach((t,i)=>{
      transport?.setTrackEnabled(i,t.enabled&&(!hasSolo||t.solo));
      transport?.setTrackVolume(i,t.volume);transport?.setTrackPan(i,t.pan);
    });
    trackStatus();if(lastView&&!active)noteRolls.render(lastView,tracks,false,state.volume);
  }
  function edit(i,values,{refresh=false,musical=false}={}){
    custom();Object.assign(mix()[i],values);save();
    if(refresh)renderTracks();
    if(musical||Object.hasOwn(values,'enabled'))scoreEdited();
    if(musical&&active)$('mixNote').textContent='新生成的乐句将采用当前配器。';
    applyMix();
  }
  function tagged(tag,cls,text){
    const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;
  }
  function field(text,css,input){
    const label=tagged('label',css);label.append(tagged('span','mobileLabel',text),input);return label;
  }
  function setSound(i,sound){
    const track=mix()[i],role=HarmonyParts.isHarmony(track.role)?HarmonyParts.role(sound):track.role;
    edit(i,{sound,role},{refresh:true,musical:true});
  }
  function renderTracks(){
    const tracks=mix(),pure=state.mode==='harmony',leads=tracks.filter(t=>t.role==='melody').length;
    const rows=tracks.map((t,i)=>{
      const n=trackNumber(t),row=tagged('div','trackStrip');
      const id=tagged('div','stripId'),details=tagged('button','',n);
      details.setAttribute('aria-label','音轨 '+n+' 设置与试听');details.title='试听、声像与音轨 risk';
      details.onclick=()=>openInspector(i);id.append(details,tagged('small','','待奏'));
      const toggle=document.createElement('input');toggle.type='checkbox';toggle.className='enableBox';toggle.checked=t.enabled;
      toggle.setAttribute('aria-label','音轨 '+n+' 演奏');toggle.onchange=()=>edit(i,{enabled:toggle.checked});
      const role=document.createElement('select');
      for(const [k,v] of Object.entries(Ensemble.roles)){
        if(pure&&!HarmonyParts.isHarmony(k))continue;
        const o=opt(k,v);if(k==='melody'&&leads>=2&&t.role!=='melody')o.disabled=true;role.add(o);
      }
      role.value=t.role;role.setAttribute('aria-label','音轨 '+n+' 角色');
      role.onchange=()=>{
        const newRole=role.value;
        let sound=validSound(t.sound,newRole==='drums')?t.sound:newRole==='drums'?'auto':'piano';
        if(HarmonyParts.isHarmony(newRole)&&HarmonyParts.role(sound)!==newRole)sound=HarmonyParts.defaults[newRole];
        edit(i,{role:newRole,sound,support:false},{refresh:true,musical:true});
        $('tracks').children[i].querySelector('.trackRole select').focus();
      };
      const sound=document.createElement('select');sound.setAttribute('aria-label','音轨 '+n+' 音色');fillSounds(sound,t);
      sound.onchange=()=>{setSound(i,sound.value);$('tracks').children[i].querySelector('.trackSound select').focus()};
      const style=document.createElement('select');style.setAttribute('aria-label','音轨 '+n+' 演奏风格');
      fillStyles(style,true);style.value=t.style;style.onchange=()=>edit(i,{style:style.value},{musical:true});
      const vol=tagged('div','vol'),slider=document.createElement('input'),value=document.createElement('output');
      slider.type='range';slider.min=0;slider.max=150;slider.value=t.volume;slider.setAttribute('aria-label','音轨 '+n+' 相对音量');
      value.textContent=t.volume+'%';slider.setAttribute('aria-valuetext',value.textContent);
      slider.oninput=()=>{value.textContent=slider.value+'%';slider.setAttribute('aria-valuetext',value.textContent);edit(i,{volume:slider.valueAsNumber})};
      vol.append(slider,value);
      const solo=tagged('button','solo');solo.append(tagged('span','soloKey','S'),tagged('span','soloName','独奏'));solo.setAttribute('aria-label','音轨 '+n+' 独奏');solo.title='独奏';solo.setAttribute('aria-pressed',String(t.solo));
      solo.onclick=()=>{edit(i,{solo:!t.solo});solo.setAttribute('aria-pressed',String(t.solo))};
      const riskField=document.createElement('input');
      riskField.type='number';riskField.min=0;riskField.max=1;riskField.step='.01';
      riskField.value=t.risk??'';riskField.placeholder='跟随';riskField.title='0 至 1，留空跟随整曲';
      riskField.setAttribute('aria-label','音轨 '+n+' risk');
      riskField.onchange=()=>{
        if(riskField.validity.badInput||!riskField.reportValidity()){riskField.value=t.risk??'';return}
        edit(i,{risk:riskField.value===''?null:riskField.valueAsNumber},{musical:true});
      };
      const controls=tagged('div','mixGrid stripControls');
      controls.append(id,field('risk','trackRisk',riskField),field('演奏','enabled',toggle),field('角色','trackRole',role),field('音色','trackSound',sound),field('风格','trackStyle',style),vol,solo);
      const pane=tagged('div','rollPane'),canvas=tagged('canvas','noteRoll');
      canvas.setAttribute('role','img');canvas.setAttribute('aria-label','轨道 '+n+' 音符流，音高由低到高，音符向右经过播放线');
      pane.title='音符从左向右移动，右端到达播放线时起音';pane.append(canvas);row.append(controls,pane);return row;
    });
    $('tracks').replaceChildren(...rows);noteRolls.bind($('tracks').querySelectorAll('.noteRoll'));
    $('mixStatus').textContent=tracks.length+' 轨';trackStatus();
  }
  function panText(n){return n===0?'中央':(n<0?'左 ':'右 ')+Math.abs(n)}
  function openInspector(i){
    inspect=i;const t=mix()[i];
    $('trackTitle').textContent='音轨 '+trackNumber(t)+' · '+Ensemble.roles[t.role];
    $('soundFilter').value='';fillSounds($('inspectSound'),t);
    $('pan').value=t.pan;$('panValue').textContent=panText(t.pan);
    $('melodyFields').hidden=t.role!=='melody';showRisk(t);$('register').value=t.octaves;
    showPerformanceControls();showTechnique();$('previewStatus').textContent='';$('trackDialog').showModal();
  }
  function showTechnique(){
    const t=mix()[inspect],part=shown?.tracks.find(p=>p.index===inspect);
    $('techniqueField').hidden=!t||!HarmonyParts.isHarmony(t.role);
    $('techniqueName').textContent=part?.detail||'本句休止';
  }
  function showPerformanceControls(){
    const t=mix()[inspect],sound=config().tracks[inspect].sound,p=EnsembleRegisters.instrument(sound);
    const name=n=>['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n%12]+(Math.floor(n/12)-1);
    const lane=EnsembleRegisters.lane(t,inspect===mix().findIndex(x=>x.role==='melody'));
    $('laneField').hidden=t.role==='drums';$('voiceLane').value=t.lane??'auto';
    $('rangeInfo').textContent=EnsembleRegisters.lanes[lane]+(['effect','synth'].includes(p.family)?' · 采样工作区 ':' · 常用实音 ')+name(p.low)+'–'+name(p.high);
    $('guitarField').hidden=p.family!=='guitar'||t.role==='drums';$('guitarColor').value=t.guitarColor??'auto';
    $('touch').value=t.touch??50;$('touchValue').textContent=$('touch').value+'%';
  }
  $('voiceLane').onchange=()=>{edit(inspect,{lane:$('voiceLane').value},{musical:true});showPerformanceControls()};
  $('guitarColor').onchange=()=>edit(inspect,{guitarColor:$('guitarColor').value},{musical:true});
  $('touch').oninput=()=>$('touchValue').textContent=$('touch').value+'%';
  $('touch').onchange=()=>edit(inspect,{touch:$('touch').valueAsNumber},{musical:true});
  $('pan').oninput=()=>{const n=$('pan').valueAsNumber;edit(inspect,{pan:n});$('panValue').textContent=panText(n)};
  $('soundFilter').oninput=()=>fillSounds($('inspectSound'),mix()[inspect],$('soundFilter').value);
  $('inspectSound').onchange=()=>{setSound(inspect,$('inspectSound').value);$('trackTitle').textContent='音轨 '+trackNumber(mix()[inspect])+' · '+Ensemble.roles[mix()[inspect].role];showPerformanceControls();$('previewStatus').textContent=''};
  $('previewSound').onclick=()=>audio.preview(config().tracks[inspect].sound,mix()[inspect]).catch(e=>{$('previewStatus').textContent=e.message});
  function showRisk(track){
    $('risk').value=track.risk??'';
    $('riskValue').textContent=track.risk==null?'跟随整曲 · '+state.risk:'单轨覆盖 · '+track.risk;
  }
  function trackRisk(value){edit(inspect,{risk:value},{musical:true,refresh:true});showRisk(mix()[inspect])}
  $('inheritRisk').onclick=()=>trackRisk(null);
  $('risk').onchange=()=>{
    if(!$('risk').value){trackRisk(null);return}
    if($('risk').reportValidity())trackRisk($('risk').valueAsNumber);else showRisk(mix()[inspect]);
  };
  $('dynamicDepth').value=state.dynamics;$('dynamicValue').textContent=state.dynamics+'%';
  $('dynamicDepth').oninput=()=>$('dynamicValue').textContent=$('dynamicDepth').value+'%';
  $('dynamicDepth').onchange=()=>{
    state.dynamics=$('dynamicDepth').valueAsNumber;save();
    scoreEdited();if(active)$('mixNote').textContent='新生成的乐句将采用当前力度起伏。';
  };
  $('globalRisk').value=state.risk;
  $('globalRisk').onchange=()=>{
    const field=$('globalRisk');
    if(!field.value||!field.reportValidity()){field.value=state.risk;return}
    state.risk=field.valueAsNumber;save();scoreEdited();
    if(active)$('mixNote').textContent='新生成的乐句将采用当前整曲 risk。';
  };
  function setSeed(n){state.seed=n;$('seed').value=n;save();restart()}
  $('seed').value=state.seed;
  $('seed').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
  $('seed').onchange=()=>{
    const raw=$('seed').value.trim(),n=Number(raw);
    if(!/^[0-9]{1,10}$/.test(raw)||n>4294967295){$('seed').value=state.seed;status('种子范围为 0 至 4294967295。');return}
    if(n!==state.seed)setSeed(n);else $('seed').value=n;
  };
  $('rollSeed').onclick=()=>setSeed(crypto.getRandomValues(new Uint32Array(1))[0]);
  function showVolume(){
    audio.setVolume(state.volume);$('masterVolume').value=state.volume;
    $('volumeLabel').textContent=state.volume+'%';
    try{localStorage.setItem('chord-atlas-volume',String(state.volume))}catch{}
  }
  $('masterVolume').oninput=()=>{state.volume=$('masterVolume').valueAsNumber;showVolume();save()};
  showVolume();save();
  $('register').onchange=()=>edit(inspect,{octaves:Number($('register').value)},{musical:true});
  fillStyles($('globalStyle'));$('globalStyle').value=state.style;
  const workGroups=new Map();
  for(const work of BachWorks.presets){
    if(!workGroups.has(work.group)){
      const group=document.createElement('optgroup');group.label=work.group;
      workGroups.set(work.group,group);$('bachWork').append(group);
    }
    workGroups.get(work.group).append(opt(work.id,work.name));
  }
  $('bachWork').value=state.bachWork;
  function showWorkChoice(){
    $('bachWorkField').hidden=state.style!=='bach';
  }
  // A bookmarked work is an entry point. Once the player makes a new choice,
  // refresh should honor the saved mixer and selection, including on file URLs.
  function clearEntryLink(){
    const url=new URL(location.href);
    if(!url.searchParams.has('work')&&!url.searchParams.has('style'))return;
    url.searchParams.delete('work');url.searchParams.delete('style');
    try{history.replaceState(null,'',url.href)}catch{}
  }
  $('bachWork').onchange=()=>{state.bachWork=$('bachWork').value;clearEntryLink();save();restart()};
  showWorkChoice();
  $('tonic').append(...ChordCatalog.keys.map(key=>opt(key,key)));$('tonic').value=state.tonic;
  $('tonic').onchange=()=>{
    state.tonic=$('tonic').value;save();
    scoreEdited();if(active)showTonic();
  };
  $('globalStyle').onchange=()=>{
    state.style=$('globalStyle').value;
    clearEntryLink();showWorkChoice();
    if(!state.tempoEdited){state.bpm=byId.get(state.style).bpm;$('tempo').value=state.bpm}
    if(state.orchestration==='auto')applyBand();
    save();renderTracks();restart();
  };
  $('tempo').value=state.bpm;
  $('tempo').onchange=()=>{
    if(!$('tempo').value||!$('tempo').reportValidity()){$('tempo').value=state.bpm;return}
    state.bpm=$('tempo').valueAsNumber;state.tempoEdited=true;save();restart();
  };
  $('streamMode').value=state.mode;$('streamMode').onchange=()=>{state.mode=$('streamMode').value;save();renderTracks();restart()};
  $('orchestration').value=state.orchestration;
  $('orchestration').onchange=()=>{
    state.orchestration=$('orchestration').value;
    if(state.orchestration==='auto'){applyBand();renderTracks();restart()}
    save();
  };
  function showBank(){
    if(bank.installed){
      $('bankStatus').textContent='195 个预设 · '+(bank.cached?'已保存，可离线使用':'本次可用，可从文件重新导入');
      $('downloadBank').hidden=true;
      if(state.orchestration==='auto')applyBand();
      renderTracks();scoreEdited();if(active)applyMix();
    }
  }
  async function install(load){
    $('downloadBank').disabled=$('importBank').disabled=true;$('bankStatus').textContent='正在载入完整音色库…';
    try{await load();showBank()}catch(e){$('bankStatus').textContent=e.message}
    finally{$('downloadBank').disabled=$('importBank').disabled=false;$('bankFile').value=''}
  }
  $('methodButton').onclick=()=>$('methodsDialog').showModal();
  $('libraryButton').onclick=()=>$('libraryDialog').showModal();
  $('downloadBank').onclick=()=>install(()=>bank.download());
  $('importBank').onclick=()=>$('bankFile').click();
  $('bankFile').onchange=()=>{const file=$('bankFile').files[0];if(file)install(async()=>bank.install(await file.arrayBuffer()))};
  document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  window.addEventListener('pagehide',halt);
  window.addEventListener('pageshow',e=>{if(e.persisted)resetPreview()});
  renderTracks();resetPreview();bank.restored.then(showBank);
})();
