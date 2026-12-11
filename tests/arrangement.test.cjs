// Run with node --test tests/arrangement.test.cjs. No browser or network is needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve, join} = require('node:path');

const dist = process.env.ATLAS_TEST_DIST || resolve(__dirname, '../docs');
const engine = new Set(['catalog','random','bach-works','harmony','rhythms','theme','melody','drums','styles','orchestration','accompaniment','registers','performance','ensemble','phrase-timeline']);
global.window = globalThis;
for (const [,name] of readFileSync(join(dist,'index.html'),'utf8').matchAll(/<script src="([\w-]+)\.js"/g)) {
  if (engine.has(name)) require(join(dist,name+'.js'));
}

function player(style, seed=15, modify=tracks=>tracks) {
  const profile=StudioStyles.byId.get(style), tracks=modify(EnsembleOrchestration.tracks(profile,false));
  return Ensemble.create({style,seed,bpm:profile.bpm},()=>({tracks}));
}
const desk=(frame,index)=>frame.tracks.find(t=>t.index===index)?.events??[];
const near=(a,b)=>Math.abs(a-b)<1e-6;
const shape=section=>({section,cycle:0,stage:{technique:'test'}});

test('孟菲斯以两小节小调循环、低位贝司和第三拍军鼓起奏，单轨覆盖保留其他声部',()=>{
  const style=StudioStyles.byId.get('memphis'),frame=player(style.id)();
  assert.equal(frame.mode,'minor');
  assert.equal(frame.bpm,140);
  assert.equal(frame.key,'F');
  assert.deepEqual(frame.steps.slice(0,2),frame.steps.slice(2));
  assert.equal(frame.steps[0].beats+frame.steps[1].beats,8);
  assert.equal(frame.tracks.find(t=>t.role==='drums').sound,'tr808');
  assert.equal(desk(frame,5)[0].midi,29);
  assert.deepEqual(StudioStyles.tracks(style,true).slice(5).map(t=>t.sound),['sf-0-38','tr808']);
  const beat=60/frame.bpm, rolls=new Set();
  for(let seed=1;seed<=20;seed++){
    const drums=EnsembleDrums.generate({id:'memphis',meter:4,bpm:140,length:16*beat,
      phase:'body',energy:.9,risk:.9,ending:true},MusicRandom.create(seed));
    const strong=drums.filter(n=>n.midi===38&&n.velocity>.6);
    assert.equal(strong.length,4);
    for(const [bar,n] of strong.entries())assert(Math.abs(n.start/beat-(bar*4+2))<.05);
    for(const bar of [1,3]){
      const hats=drums.filter(n=>n.midi===42&&n.start/beat>=bar*4+2.98&&n.start/beat<bar*4+3.98);
      if(hats.length>=3)rolls.add(hats.length);
    }
  }
  assert.deepEqual([...rolls].sort(),[3,4]);
  const replaceDrummer=tracks=>tracks.map(t=>t.role==='drums'?{...t,style:'memphis',sound:'auto'}:t);
  const plain=player('waltz')(),mixed=player('waltz',15,replaceDrummer)();
  assert.deepEqual(desk(plain,0),desk(mixed,0));
  assert.deepEqual(plain.steps,mixed.steps);
  assert.equal(mixed.tracks.find(t=>t.role==='drums').sound,'tr808');
});

test('和声随基础与 GM 音色分三类，同一谱面用各自的发音方式演奏',()=>{
  const P=HarmonyParts;
  for(const [family,sounds] of Object.entries({
    harmony:['piano','sf-0-4','sf-0-19','sf-0-21'],strings:['nylon','steel','harp','violin','cello','sf-0-46','sf-0-45','sf-0-107','sf-0-110'],
    winds:['horn','clarinet','sf-0-56','sf-0-65','sf-0-73','sf-0-109']
  }))for(const sound of sounds)assert.equal(P.role(sound),family,sound);
  function take(style,sound){
    const p=StudioStyles.byId.get(style),track={...StudioStyles.tracks(p,false)[0],role:P.role(sound),sound};
    return Ensemble.create({style,bpm:p.bpm,seed:21},()=>({tracks:[track],pure:true,risk:.55}))();
  }
  const harp=take('pop','harp'),piano=take('pop','piano'),bow=take('pop','violin'),wind=take('pop','horn');
  for(const f of [piano,bow,wind])assert.deepEqual(f.steps,harp.steps);
  const rolled=desk(harp,0).filter(n=>n.attack===0);
  assert(rolled.length>=3);
  assert(rolled.every((n,i)=>!n.brush&&n.articulation==='rollUp'&&(!i||n.start>rolled[i-1].start&&n.midi>rolled[i-1].midi)));
  assert(desk(bow,0).every(n=>n.articulation==='bow'&&!n.brush));
  assert(desk(wind,0).every(n=>n.articulation==='breath'&&!n.brush));
  assert(desk(wind,0).every(n=>n.duration<wind.meter*60/wind.bpm));
  const muted=desk(take('funk','sf-0-28'),0).filter(n=>n.articulation.startsWith('mute'));
  assert(muted.length>8&&muted.every(n=>n.gesture.releaseScale<.35));
  assert(desk(take('folk','sf-0-45'),0).every(n=>n.articulation==='pizz'));
  const sonata=take('chamber','piano'),first=desk(sonata,0).slice(0,4).map(n=>n.midi);
  assert.match(sonata.tracks[0].detail,/阿尔贝蒂/);
  assert(first[0]<first[2]&&first[2]<first[1]&&first[1]===first[3]);
});

test('全部和声织体在三拍、四拍、弱起和小节中途换和弦时保持拍长与和弦音',()=>{
  for(const meter of [3,4]){
    const steps=[{root:'C',type:0,beats:.5,inversion:0},{root:'G',type:4,beats:1.5,inversion:1},
      {root:'A',type:1,beats:meter+1,inversion:0},{root:'F',type:5,beats:3,inversion:1}];
    const bpm=117,sec=60/bpm,context={meter,beatOffset:meter-.5},voices=HarmonyLab.voicings(steps);
    const score=HarmonyRhythm.compile(steps,'block',bpm,{...context,voices});
    const frame={steps,context,meter,part:1,stage:{id:'theme',energy:.71}};
    for(const id of Object.keys(HarmonyParts.names)){
      const notes=HarmonyParts.render(id,frame,'arp',voices,bpm);
      assert(notes.length>0,id);
      for(const [i,n] of notes.entries()){
        const chord=score.boundaries.findLastIndex(at=>at<=n.start+1e-7);
        assert(n.start>=0&&n.duration>0&&n.start+n.duration<=score.length+1e-6,id);
        assert(voices[chord].some(p=>p.midi%12===n.midi%12)||id==='jazzComp'||id==='swingBrush',id);
        assert(!i||n.start>=notes[i-1].start,id);
      }
      if(id!=='longBow')for(const [i,start] of score.boundaries.entries()){
        const end=score.boundaries[i+1]??score.length;
        assert(notes.some(n=>n.start>=start-1e-7&&n.start<end-1e-7),id);
      }
    }
    const pulse=HarmonyParts.render('jigPick',frame,'arp',voices,bpm);
    assert(pulse.some(n=>Math.abs((n.start/sec+context.beatOffset)%1-1/3)<1e-6));
  }
});

test('从检查点往返跳转与连续演奏逐音一致，包含力度、对位、鼓轨和巴赫乐章的弱起',async()=>{
  for(const [style,work] of [['davidtao'],['ballade'],['memphis'],['bach','bwv244-44']]){
    const profile=StudioStyles.byId.get(style);
    const options={style,work,loopWork:!!work,bpm:profile.bpm,seed:4873};
    const config={tracks:EnsembleOrchestration.tracks(profile,false),risk:.64,tonic:'F'};
    config.tracks[0].style='swing';config.tracks[0].risk=.56;
    const continuous=Ensemble.create(options,()=>config),tape=PhraseTimeline.create(options,config);
    const reference=Array.from({length:85},continuous),signal=new AbortController().signal;
    for(const index of [61,18,63,16,0,79,3,31,32]){
      assert.deepEqual(await tape.seek(index,signal),reference[index]);
      assert.deepEqual(tape.next(),reference[index+1]);
    }
  }
});

test('定位保留各句的演奏设置，中断远跳后可立即选择另一个目标',async()=>{
  const profile=StudioStyles.byId.get('cool'),options={style:profile.id,seed:386,bpm:profile.bpm};
  let config={tracks:EnsembleOrchestration.tracks(profile,false),risk:.1};
  const continuous=Ensemble.create(options,()=>config),tape=PhraseTimeline.create(options,config);
  const reference=[];
  for(let i=0;i<82;i++){
    if(i===19){config={...config,risk:.91,tonic:'B♭'};tape.configure(i,config)}
    reference.push(continuous());tape.next();
  }
  const signal=new AbortController().signal;
  for(const i of [20,18,19,32])assert.deepEqual(await tape.seek(i,signal),reference[i]);
  const cancel=new AbortController();
  const pending=tape.seek(1000000,cancel.signal,()=>cancel.abort());
  assert.equal(await pending,undefined);
  assert.deepEqual(await tape.seek(81,signal),reference[81]);
  const newConfig={...config,tonic:'E'};
  tape.configure(17,newConfig);
  assert.deepEqual(await tape.seek(16,signal),reference[16]);
  assert.equal(tape.next().key,'E');
  assert.equal((await tape.seek(37,signal)).key,'E');
});

test('两小节动机在再现时回归，在展开中被截短并移位，主题也实际进入旋律音轨',()=>{
  const book=HarmonyTheme.createBook(891), art=HarmonyMelody.styles.find(s=>s.id==='bossa');
  const opening=book(shape(1),art,4).bars;
  assert.deepEqual(book(shape(5),art,4).bars,opening);
  const stretch=book(shape(4),art,4).bars.flatMap((bar,i)=>bar.map(n=>({...n,tick:n.tick+i*48})));
  assert.deepEqual(stretch,opening[0].map(n=>({...n,tick:n.tick*2})));
  const answer=book(shape(2),art,4).bars;
  assert.deepEqual(answer[0],opening[0].map(n=>({...n,offset:n.offset+3})));
  const [development]=book(shape(3),art,4).bars;
  const head=development.filter(n=>n.tick<24);
  assert.deepEqual(development.slice(head.length),head.map(n=>({tick:n.tick+24,offset:n.offset+2})));

  const next=player('bossa'), heard=new Map();
  for(let i=0;i<20&&!heard.has('再现');i++){
    const f=next();
    if(!heard.has(f.stage))heard.set(f.stage,desk(f,1).map(n=>Math.round(n.start*f.bpm/60*12)));
  }
  assert(heard.get('主题').length>=8);
  assert.deepEqual(heard.get('主题'),heard.get('再现'));
  assert.notDeepEqual(heard.get('展开'),heard.get('主题'));
});

test('三拍、四拍中的欧几里得重音均匀分布，爵士摇摆随速度收紧，完整三连音等分',()=>{
  for(const slots of [12,16])for(let hits=1;hits<=slots;hits++)for(const rotation of [0,3,9]){
    const on=HarmonyRhythm.evenPulses(slots,hits,rotation);
    assert.equal(on.length,hits);
    const gaps=on.map((n,i)=>(on[i+1]??on[0]+slots)-n);
    assert(Math.max(...gaps)-Math.min(...gaps)<=1);
  }
  const step={root:'C',type:0,inversion:0,beats:4};
  for(const bpm of [68,117,198,240]){
    const ticks=pattern=>[...new Set(HarmonyRhythm.compile([step],pattern,bpm).events.map(n=>n.start*bpm/60))];
    assert(near(ticks('swing')[1],HarmonyRhythm.swingFraction(bpm)));
    assert(near(ticks('triplet')[1],1/3));
  }
  assert(HarmonyRhythm.swingFraction(68)>HarmonyRhythm.swingFraction(198));
});

test('弱拍张力随冒险程度变化，连续经过音之间保留解决音',()=>{
  const steps=HarmonyLab.generate({style:'jazz',key:'C',variant:'major',seed:0}).steps;
  const bpm=100, score=HarmonyRhythm.compile(steps,'block',bpm);
  const ratios=[];
  for(const risk of [0,.43,1]){
    const compose=HarmonyMelody.create(543), book=HarmonyTheme.createBook(311);
    const art=HarmonyMelody.styles.find(s=>s.id==='swing');
    let attacks=0,outside=0,lastOutside=false;
    for(let i=0;i<20;i++){
      const form=shape(i%6), gaps=HarmonyTheme.breaths(form,4,0,score.length*bpm/60);
      const {events}=compose(score,{id:art.id,risk,bpm,key:'C',mode:'major',pattern:'swing',steps,
        nextStep:steps[0],idea:book(form,art,4),gaps,beatOffset:0,adaptiveSwing:true});
      for(const n of events){
        const index=score.boundaries.findLastIndex(t=>t<=n.start+1e-7);
        const pcs=HarmonyMelody.pitchClasses(steps[index],score.voices[index]);
        const chromatic=!pcs.has(n.midi%12);
        assert(!(chromatic&&lastOutside));
        attacks++;outside+=Number(chromatic);lastOutside=chromatic;
      }
    }
    ratios.push(outside/attacks);
  }
  assert.equal(ratios[0],0);assert(ratios[0]<ratios[1]&&ratios[1]<ratios[2]);
});

test('管乐在应答的换气处接句，主旋律与第二旋律都给它留出时间',()=>{
  const next=player('cool'), seconds=[];
  let replies=0;
  for(let i=0;i<64;i++){
    const f=next();
    if(f.tracks[0])seconds.push(...f.tracks.filter(t=>t.index===2).map(t=>t.detail));
    if(f.stage!=='应答')continue;
    for(const w of desk(f,4)){
      for(const n of [...desk(f,1),...desk(f,2)])
        assert(n.start+n.duration<=w.start+1e-6||w.start+w.duration<=n.start+1e-6);
      replies++;
    }
  }
  assert(replies>8);
  assert(seconds.includes('卡农')&&seconds.includes('对位应答'));
});

test('爵士局部二五一保持句长，伴奏保留三七音，行走低音能预告下一句',()=>{
  const next=player('swing'), frames=Array.from({length:96},next);
  assert(frames.some(f=>f.steps.some((s,i)=>s.roman==='iiø7/ii'&&
    f.steps[i+1]?.roman==='V7/ii'&&f.steps[i+2]?.roman.startsWith('ii'))));
  for(const f of frames)assert(near(f.length*f.bpm/60,4*f.meter));
  const steps=HarmonyLab.generate({style:'jazz',key:'C',variant:'major',seed:0}).steps;
  const voices=HarmonyLab.voicings(steps);
  const guides=steps.map((s,i)=>HarmonyLab.guideVoicing(s,voices[i].map(n=>n.midi)).map(n=>n%12).sort((a,b)=>a-b));
  assert.deepEqual(guides[0],[0,2,5]);  // D, F, C
  assert.deepEqual(guides[1],[5,7,11]); // G, B, F
  let approaches=0;
  for(let i=0;i+1<frames.length;i++){
    const f=frames[i], last=desk(f,5).at(-1), arrival=desk(frames[i+1],5)[0];
    if(!last||!arrival||(f.length-last.start)*f.bpm/60>1.05)continue;
    assert([1,2].includes(Math.abs(last.midi-arrival.midi)));
    approaches++;
  }
  assert(approaches>12);
});

test('单轨覆盖只改该轨的演奏；弦乐可以延续共同音；固定种子可重放',()=>{
  const base=player('film'), edited=player('film',15,tracks=>tracks.map((t,i)=>i===5?{...t,style:'swing'}:t));
  let changed=false,ties=0;
  for(let i=0;i<60;i++){
    const a=base(),b=edited();
    assert.deepEqual(a.steps,b.steps);
    assert.deepEqual(a.tracks.filter(t=>t.index!==5),b.tracks.filter(t=>t.index!==5));
    if(JSON.stringify(desk(a,5))!==JSON.stringify(desk(b,5)))changed=true;
    for(const n of desk(a,3))if(a.boundaries.some(t=>n.start<t&&t<n.start+n.duration-1e-6))ties++;
  }
  assert(changed&&ties>0);
});

test('巴赫全库轮播连续读完独立圣咏与受难曲乐章，保留弱起、原转位与四声部',()=>{
  const first=BachWorks.presets[0], profile=StudioStyles.byId.get('bach');
  const tracks=EnsembleOrchestration.tracks(profile,false).slice(0,1);
  const next=Ensemble.create({style:'bach',seed:11,bpm:76,work:first.id},()=>({tracks,pure:true}));
  for(const work of BachWorks.presets){
    const expected=BachWorks.generate(work.id,work.key),actual=[];
    while(actual.length<expected.length){
      const f=next();
      assert.equal(f.progression,work.name);assert.deepEqual(f.tracks.map(t=>t.role),['harmony']);
      for(const [i,s] of f.steps.entries())
        assert.deepEqual(f.voices[i].map(n=>n.midi),[...s.pitches].sort((a,b)=>a-b));
      actual.push(...f.steps);
    }
    assert.deepEqual(actual,expected);
  }
});

test('单选乐章保留完整谱本和弱起，连续播放到末尾后回到所选乐章',()=>{
  const lengths={'244/3':44,'244/37':48,'244/44':64,'245/3':44,'245/5':48,'245/15':68};
  const movements=BachWorks.presets.filter(w=>w.movement);
  assert.equal(BachWorks.presets.length-movements.length,10);
  assert.deepEqual(movements.map(w=>w.bwv),Object.keys(lengths));
  for(const w of movements){
    const reference=BachWorks.generate(w.id,w.key);
    assert.equal(reference.reduce((sum,event)=>sum+event.beats,0),lengths[w.bwv]);
    const next=HarmonyLab.createProgressions(StudioStyles.byId.get('bach'),77,w.id,true);
    for(let pass=0;pass<2;pass++){
      const steps=[];
      while(steps.length<reference.length){
        const f=next();
        assert.equal(f.progression,w.name);
        if(!steps.length)assert.equal(f.beatOffset,w.bwv==='245/15'?0:3);
        steps.push(...f.steps);
      }
      assert.deepEqual(steps,reference);
    }
  }
});

test('四种新风格分别生成自己的伴奏、主题与配器，维持拍号和种子重放',()=>{
  const fingerprints=new Set();
  for(const [id,meter] of [['jaychou',4],['davidtao',4],['ballade',3],['ballad',4]]){
    const profile=StudioStyles.byId.get(id), next=player(id), first=next();
    assert.deepEqual(first,player(id)());
    assert.equal(first.pattern,profile.patterns[0]);
    const opening=HarmonyLab.styles.find(s=>s.id===profile.models[0]);
    assert.equal(first.progression,opening.name);
    fingerprints.add(JSON.stringify([first.steps.map(s=>s.roman),desk(first,0).map(n=>n.start)]));
    const sections=new Set(), bands=new Set();
    for(let i=0;i<28;i++){
      const f=next();sections.add(f.stage);
      assert.equal(f.meter,meter);
      assert(near(f.length*f.bpm/60,meter*4));
      for(const t of f.tracks){
        if(t.events.length)bands.add(t.role);
        for(const n of t.events)assert(Number.isFinite(n.midi)&&n.duration>0&&Number.isFinite(n.start));
      }
    }
    assert([...bands].some(HarmonyParts.isHarmony)&&bands.has('melody'));
    assert(sections.has(id==='ballade'?'再现':'副歌'));
  }
  assert.equal(fingerprints.size,4);
});

test('两条旋律可独立冒险，旋律中心随谱面和八度控制升降',()=>{
  const next=player('cool',37,tracks=>tracks.map((t,i)=>i===1?{...t,risk:0}:i===2?{...t,risk:1}:t));
  let total=0,outside=0;
  for(let f=0;f<48;f++){
    const phrase=next();
    for(const voice of [1,2])for(const n of desk(phrase,voice)){
      const i=phrase.boundaries.findLastIndex(at=>at<=n.start+1e-7);
      const foreign=!HarmonyMelody.pitchClasses(phrase.steps[i],phrase.voices[i]).has(n.midi%12);
      if(voice===1)assert(!foreign);
      else{total++;outside+=Number(foreign)}
    }
  }
  assert(total>100&&outside>0&&outside<total/2);

  const steps=['C','F♯','B♭','E','A♭','D'].map((root,i)=>({root,type:0,inversion:i%3,beats:4}));
  const score=HarmonyRhythm.compile(steps,'block',60);
  for(const octave of [0,1,2]){
    const composer=HarmonyMelody.create(137);
    let delta=0,count=0;
    for(let i=0;i<8;i++){
      const {events}=composer(score,{id:'swing',risk:.4,bpm:60,key:'C',mode:'major',pattern:'swing',
        steps,nextStep:steps[0],octaves:octave});
      for(const n of events){
        const voices=score.voices[Math.floor(n.start/4)];
        delta+=n.midi-voices.reduce((sum,v)=>sum+v.midi,0)/voices.length;
        count++;
      }
    }
    assert(Math.abs(delta/count-12*octave)<3.5);
  }
});

test('同种子重放、换种子与整曲 risk；七种轨位分别响应局部覆盖',()=>{
  const profile=StudioStyles.byId.get('cool');
  const make=(seed,risk,deskIndex=-1,override=null)=>{
    const tracks=EnsembleOrchestration.tracks(profile,false);
    if(deskIndex>=0)tracks[deskIndex].risk=override;
    return Ensemble.create({style:profile.id,seed,bpm:profile.bpm},()=>({tracks,risk}));
  };
  for(const seed of [0,4294967295]){
    const a=make(seed,.42),b=make(seed,.42);
    for(let i=0;i<20;i++)assert.deepEqual(a(),b());
  }
  const summarize=next=>Array.from({length:44},()=>{const f=next();return [f.stage,f.steps,f.pattern]});
  assert.notDeepEqual(summarize(make(31,0)),summarize(make(31,1)));
  assert.notDeepEqual(summarize(make(31,.4)),summarize(make(32,.4)));
  for(let target=0;target<7;target++){
    const a=make(31,.35,target,0),b=make(31,.35,target,1);
    let changed=false;
    for(let i=0;i<40;i++){
      const f=a(),g=b();assert.deepEqual(f.steps,g.steps);
      if(JSON.stringify(desk(f,target))!==JSON.stringify(desk(g,target)))changed=true;
      for(let j=0;j<7;j++)if(j!==target&&!(target===1&&j===2))assert.deepEqual(desk(f,j),desk(g,j));
    }
    assert(changed,'track '+target);
  }
});

test('引子弱进，流行副歌推强，任意相邻乐句的力度端点连续',()=>{
  let depth=1;
  const profile=StudioStyles.byId.get('pop'),tracks=StudioStyles.tracks(profile,false);
  const next=Ensemble.create({style:'pop',seed:0,bpm:92},()=>({tracks,dynamics:depth}));
  const first=next();assert(first.curve.from<.4&&first.curve.peak>first.curve.from);
  let end=first.curve.to,chorus=0;
  for(let i=0;i<42;i++){
    if(i===22)depth=0;
    const f=next();assert.equal(f.curve.from,end);end=f.curve.to;
    if(f.stage==='副歌'&&depth){assert(f.curve.peak>1.1);chorus++}
    if(!depth&&i>22)assert(near(f.curve.peak,f.curve.from)&&near(end,.9));
  }
  assert(chorus>0);
});

test('换调后各音色留在实音范围，保留音级和鼓键，各声部音区有别',()=>{
  const R=EnsembleRegisters;
  const melody=Array.from({length:12},(_,i)=>({midi:37+i*4,start:i*.3,duration:.2,velocity:.75}));
  const phrase={steps:[{}],boundaries:[0]};
  for(const sound of [...Object.keys(Ensemble.instruments),...Array.from({length:128},(_,i)=>'sf-0-'+i),'sf-8-24','sf-16-25']){
    const p=R.instrument(sound);
    for(const lane of ['lead','high','middle','low']){
      const notes=R.place({sound,role:'melody',events:melody},{role:'melody',lane},true,phrase);
      notes.forEach((n,i)=>{assert(n.midi>=p.lo&&n.midi<=p.hi,sound);assert.equal(n.midi%12,melody[i].midi%12)});
    }
  }
  const centers=['lead','high','middle','low'].map(lane=>{
    const notes=R.place({sound:'piano',role:'melody',events:melody},{role:'melody',lane},true,phrase);
    return notes.reduce((sum,n)=>sum+n.midi,0)/notes.length;
  });
  assert(centers[0]>centers[1]&&centers[1]>centers[2]&&centers[2]>centers[3]);
  const tracks=StudioStyles.tracks(StudioStyles.byId.get('swing'),false);
  tracks[1].sound='sf-0-72';tracks[5].sound='violin';tracks[3].sound='sf-0-58';
  const opts={style:'swing',seed:87,bpm:113};
  const a=Ensemble.create(opts,()=>({tracks})),b=Ensemble.create(opts,()=>({tracks,tonic:'E'}));
  for(let i=0;i<30;i++){
    const original=a(),moved=b();assert.deepEqual(desk(original,6),desk(moved,6));
    const shift=ChordCatalog.transposition(original.key,'E').semitones;
    for(const t of moved.tracks.filter(t=>t.role!=='drums')){
      const p=R.instrument(t.sound),before=desk(original,t.index);
      const pcs=a=>a.map(n=>n.midi%12).sort((x,y)=>x-y);
      assert(t.events.every(n=>n.midi>=p.lo&&n.midi<=p.hi));
      assert.deepEqual(pcs(t.events),pcs(before.map(n=>({midi:n.midi+shift}))));
    }
  }
});

test('吉他扫弦的方向、色彩与触音力度进入实际事件',()=>{
  const style=StudioStyles.byId.get('folk'),seed=27;
  function take(color,touch){
    const tracks=StudioStyles.tracks(style,false);Object.assign(tracks[0],{guitarColor:color,touch});
    return Ensemble.create({style:'folk',bpm:96,seed},()=>({tracks}))().tracks[0].events;
  }
  const soft=take('distant',15),bright=take('bright',85);let up=false,down=false;
  for(const [i,n] of soft.entries()){
    const b=bright[i];assert.equal(b.midi,n.midi);assert.equal(b.start,n.start);
    assert(b.velocity>n.velocity&&b.gesture.color>n.gesture.color&&b.gesture.space<n.gesture.space);
    if(i&&soft[i-1].attack===n.attack&&n.brush){
      assert(n.start>soft[i-1].start);
      if(n.brush==='up'){assert(n.midi<soft[i-1].midi);up=true}
      else{assert(n.midi>soft[i-1].midi);down=true}
    }
  }
  assert(up&&down);
});
