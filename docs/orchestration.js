// 配器：将同一份乐句分给各声部。配器决策以段落为单位，音量、声像与静音由混音台实时控制。
// 音区、主次关系及音色交替参考 Rimsky-Korsakov, Principles of Orchestration, II–III：
// https://www.gutenberg.org/cache/epub/33900/pg33900-images.html
(() => {
  'use strict';
  const defaults=[
    ['harmony','piano'],['melody','nylon'],['melody','clarinet'],
    ['strings','cello'],['winds','horn'],['bass','bass'],['drums','auto']
  ];
  const roles={...HarmonyParts.labels,melody:'旋律',bass:'低音',drums:'鼓机'};
  const instruments={piano:'钢琴',nylon:'古典吉他',steel:'民谣吉他',bass:'原声贝司',
    cello:'大提琴',violin:'小提琴',clarinet:'单簧管',horn:'圆号',harp:'竖琴',synthbass:'合成贝司',musicbox:'八音盒'};
  const kits={auto:'随律动选鼓组',jazzkit:'Virtuosity 爵士套鼓',rockkit:'Black Pearl 摇滚套鼓',tr808:'TR-808 电子鼓'};
  // Optional GM colors resolve to an acoustic substitute with the starter library.
  const colors = {
    rhodes:['piano',4], keys:['piano',5], vibes:['piano',11], celesta:['piano',8],
    marimba:['piano',12], clav:['piano',7], pipeOrgan:['piano',19], organ:['piano',16],
    jazzGuitar:['nylon',26], clean:['steel',27], muted:['steel',28], electric:['steel',29],
    fiddle:['violin',110], harmonica:['clarinet',22], sax:['clarinet',65], tenor:['clarinet',66],
    trumpet:['horn',56], mutedBrass:['horn',59], flute:['clarinet',73], oboe:['clarinet',68],
    strings:['cello',48], viola:['violin',41], pad:['cello',89], harp:['harp',46],
    fingerBass:['bass',33], pickBass:['bass',34], slapBass:['bass',36], subBass:['bass',38],
    synthbass:['synthbass',38],musicbox:['musicbox',10]
  };
  // Slots are harmony, lead, answering voice, strings, winds, bass and drums.
  // Parenthesized desks are available to the mixer but start muted.
  const bands = {
    dream:'piano clean (harp) strings (flute) fingerBass jazzkit',
    memphis:'piano musicbox (keys) (pad) (mutedBrass) synthbass tr808',
    mandopop:'piano nylon flute strings (clarinet) fingerBass rockkit',
    mandosoul:'muted rhodes tenor (strings) mutedBrass fingerBass jazzkit',
    ballade:'piano piano (clarinet) cello (horn) (bass) (jazzkit)',
    ballad:'piano steel (violin) strings (flute) fingerBass rockkit',
    cool:'rhodes sax vibes cello mutedBrass bass jazzkit', swing:'piano tenor trumpet (strings) clarinet bass jazzkit',
    bop:'piano sax trumpet (cello) tenor bass jazzkit', bossa:'nylon flute jazzGuitar (strings) clarinet bass jazzkit',
    blues:'jazzGuitar harmonica tenor (cello) organ fingerBass rockkit',
    soul:'piano tenor clean strings trumpet fingerBass rockkit',
    rhodes:'rhodes clean sax pad mutedBrass fingerBass jazzkit', funk:'clav muted tenor (strings) trumpet slapBass rockkit',
    beats:'keys vibes (tenor) pad (mutedBrass) subBass rockkit', lofi:'rhodes jazzGuitar (vibes) pad flute bass jazzkit',
    reggae:'muted organ clean (cello) trumpet fingerBass rockkit', rock:'electric electric organ (strings) (horn) pickBass rockkit',
    indie:'clean steel piano strings (clarinet) pickBass rockkit', pop:'piano steel clarinet strings (horn) fingerBass rockkit',
    folk:'steel nylon violin cello (flute) bass (jazzkit)', country:'steel fiddle clean (cello) harmonica bass rockkit',
    chamber:'piano violin clarinet cello oboe bass (jazzkit)', chorale:'pipeOrgan violin oboe cello horn (bass) (jazzkit)',
    nocturne:'piano piano clarinet cello (flute) (bass) (jazzkit)', waltz:'piano violin clarinet cello horn bass (jazzkit)',
    minimal:'marimba piano vibes strings clarinet bass (jazzkit)', ambient:'pad celesta harp strings flute (bass) (jazzkit)',
    film:'piano violin oboe strings horn bass (jazzkit)'
  };
  const slotRoles = ['harmony','melody','melody','strings','winds','bass','drums'];
  function tracks(style, expanded) {
    return bands[style.band].split(' ').map((entry,i) => {
      const enabled = !entry.startsWith('(');
      const color = entry.replace(/[()]/g,'');
      const mapped = colors[color];
      const sound=mapped?(expanded?'sf-0-'+mapped[1]:mapped[0]):color;
      return {
        role:HarmonyParts.isHarmony(slotRoles[i])?HarmonyParts.role(sound):slotRoles[i],sound,support:i===3||i===4,
        style:'follow', enabled, solo:false, volume:[88,96,82,66,72,91,80][i],
        pan:[0,-9,14,-23,23,0,0][i], risk:null, octaves:1
      };
    });
  }
  const articulations=new Map(HarmonyMelody.styles.map(p=>[p.id,p]));
  function closest(voices,target,lo,hi,avoid=[]) {
    const pcs=new Set(voices.map(n=>n.midi%12));
    let best,minimum=Infinity;
    for(let n=lo;n<=hi;n++){
      if(!pcs.has(n%12))continue;
      const cost=Math.abs(n-target)+(avoid.includes(n%12)?3.5:0);
      if(cost<minimum){minimum=cost;best=n}
    }
    return best;
  }
  const bassPatterns={
    jazz:[0,1,2,3], swing:[0,1,2,3], blues:[0,1+2/3,2,3], bossa:[0,1.5,2,3.5],
    funk:[0,.75,2,2.75,3.5], soul:[0,1.5,2,3.5], hiphop:[0,1.75,2.5],
    dream:[0],
    memphis:[0,1.75,3.25],reggae:[0,.75,2,3.5], rock:[0,1.5,2,2.5,3], country:[0,2], chamber:[0,2]
  };
  const bassVariations={
    jaychou:[0,1.5,2,3.75],davidtao:[0,.75,2.5,3.75],ballade:[0],ballad:[0,2],
    cool:[0,2],bebop:[0,1,2,3,3+2/3],slowblues:[0,1+2/3,2,3+2/3],
    neosoul:[0,.75,2.5,3.75],rnb:[0,1.5,2.75],lofi:[0,2.5],indie:[0,.5,2,3.5],
    pop:[0,2,3.5],folk:[0,2],nocturne:[0],waltz:[0,2],minimal:[0,1,2,3],ambient:[0],film:[0,2.5]
  };
  const bassPitch=voices=>36+voices[0].midi%12;
  const onAccent=(beat,accents,meter)=>accents.some(at=>Math.abs(at-beat%meter)<1e-6);

  // Walking bass 的弱拍趋近下一和弦低音，目标包括转位低音与下一句首音。
  // Chris Fitzgerald, Walking Bass Line Theory Basics：
  // https://www.chrisfitzgeraldmusic.com/wp-content/uploads/2014/11/Walking-Bass-Line-Theory-Basics-PDF-File.pdf
  function bassPart(frame,next,profile,sec,accents,rng,risk){
    const {score,meter,beatOffset,stage}=frame, genre=profile.drums, events=[];
    const walking=genre==='jazz'||genre==='swing';
    const pulse=walking&&frame.stage.id==='development'?bassPatterns.jazz:bassVariations[profile.id]??bassPatterns[genre];
    const gate=genre==='funk'||genre==='reggae'?.63:genre==='chamber'||genre==='memphis'?.94:.84;
    for(const [i,start] of score.boundaries.entries()){
      const chord=score.voices[i], bass=bassPitch(chord);
      const goal=bassPitch(score.voices[i+1]??next.score.voices[0]);
      const beat=beatOffset+start/sec, span=((score.boundaries[i+1]??score.length)-start)/sec;
      const grid=[0];
      for(let bar=Math.floor(beat/meter)*meter;bar<beat+span;bar+=meter){
        for(const offset of pulse){
          const off=walking&&Math.abs(offset%1-2/3)<1e-6?Math.floor(offset)+HarmonyRhythm.swingFraction(60/sec):offset;
          const at=bar+off-beat;
          if(offset<meter&&at>.01&&at<span-.01&&(stage.energy>.4||offset%2===0))grid.push(at);
        }
      }
      let last=bass;
      for(const [j,at] of grid.entries()){
        let midi=bass;
        if(j){
          if(walking&&j===grid.length-1&&span-at<=1.05){
            const side=Math.sign(last-goal)||(rng()<.5?-1:1);
            midi=goal+side*(rng()<.28+.68*risk?1:2);
          }else if(genre==='memphis'){
            // 重击锚定根音，只在句尾偶尔用低八度或五度引向下一次落点。
            if(j===grid.length-1&&rng()<.2+.45*risk)midi=closest(chord,bass+(rng()<.5?-12:7),28,52);
          }else{
            const target=walking?bass+(goal-bass)*at/span+(j%2?3:-2):
              last+(goal-last)*at/span+(rng()-.4)*(4+8*risk);
            midi=closest(chord,target+(rng()-.5)*risk*14,32,55);
          }
        }
        const gain=(j?.55:.72)+(onAccent(beat+at,accents,meter)?.08:0);
        events.push({midi,start:start+at*sec,duration:((grid[j+1]??span)-at)*sec*gate,velocity:gain});
        last=midi;
      }
    }
    return events;
  }

  function bowedInnerPart(frame,profile,sec,previous,risk,rng){
    const {score,stage,meter}=frame,events=[];
    const art=articulations.get(profile.lead);
    const center=55+(art.center-75)*.6;
    for(const [i,start] of score.boundaries.entries()){
      const span=((score.boundaries[i+1]??score.length)-start)/sec, chord=score.voices[i];
      let offsets=[0];
      if(art.gate<.85){
        offsets=art.bars[i%4].map(t=>t/12).filter(t=>t<span-.04&&t<meter);
        if(stage.energy<.5)offsets=offsets.filter((_,j)=>j%2===0);
        offsets=offsets.slice(0,3);
      }
      for(const [j,at] of offsets.entries()){
        const target=(previous??center)*.69+center*.31+art.contour[Math.floor(rng()*art.contour.length)]*(.25+risk*1.5);
        const time=start+at*sec, length=((offsets[j+1]??span)-at)*sec;
        const hold=art.gate>=.85&&rng()>.45*risk&&at===0&&chord.some(v=>v.midi%12===previous%12);
        const midi=hold?previous:closest(chord,target,46,67);
        const prior=events.at(-1),duration=length*art.gate;
        if(hold&&prior?.midi===midi&&time-(prior.start+prior.duration)<sec*.55){
          prior.duration=time+duration-prior.start;
        }else events.push({midi,start:time,duration,velocity:.48,articulation:'bow'});
        previous=midi;
      }
    }
    return events;
  }

  function windReply(frame,profile,sec,gaps,idea,previous,risk){
    const {score}=frame, art=articulations.get(profile.lead), events=[];
    const center=65+(art.center-75)*.6;
    for(const {from,to} of gaps){
      const start=from*sec/12, end=to*sec/12;
      const intervals=art.gate>.93?[0]:[0,art.gate<.7?.75:2/3];
      for(const [j,beat] of intervals.entries()){
        const at=start+beat*sec;
        if(at>=end-.015)continue;
        let chord=0;
        while(chord+1<score.boundaries.length&&score.boundaries[chord+1]<=at+1e-7)chord++;
        const target=center+4*(risk-.35)+(idea.incipit[j%idea.incipit.length]??0)*(.5+risk);
        const midi=closest(score.voices[chord],target*.73+(previous??target)*.27,55,78);
        const until=Math.min(end,score.boundaries[chord+1]??end,start+(intervals[j+1]??Infinity)*sec);
        events.push({midi,start:at,duration:(until-at)*Math.min(.97,art.gate+.12),velocity:j?.51:.62,articulation:'tongue'});
        previous=midi;
      }
    }
    return events;
  }

  function create(home,bpm,seed,saved={}){
    const sec=60/bpm, rng=MusicRandom.create(saved.random??(seed^0x67d5b3));
    // The book derives each motif from its seed and cycle, so it can be rebuilt on demand.
    const book=HarmonyTheme.createBook(seed^0x2ae941), pencils=new Map(), trackPatterns=new Map();
    for(const [i,s] of saved.pencils??[])pencils.set(i,HarmonyMelody.create(seed+97*i,s));
    for(const [i,s] of saved.patterns??[])trackPatterns.set(i,HarmonyRhythm.patternPicker(MusicRandom.create(s.random),s));
    const lastNotes=new Map(saved.lastNotes),counterRisk=new Map(saved.counterRisk);
    const styleOf=t=>StudioStyles.byId.get(t.style)??home;
    let {preceding=new Set(),tail=[],previousChord,lastCounter,counter,counterOn,drumOn,stringsOn,windsOn}=saved;
    function texture(stage,risk){
      // 段落能量、上一段的在场状态和已有织体共同决定下一次入场。
      const energy=stage.energy,contrast=risk*(rng()-.5);
      counter=rng()<.8-.48*risk?'canon':'poly';
      counterOn=stage.id!=='intro'&&rng()<energy*(.48+.66*risk);
      drumOn=rng()<energy*(.94+.4*risk)+(drumOn?.13:0)+contrast;
      stringsOn=rng()<.82-.43*energy+(stringsOn?.17:0)-contrast;
      windsOn=stage.id==='answer'||rng()<energy*(stringsOn?.30:.72)+contrast;
    }
    const arrange=(frame,next,cfg)=>{
      const {score,stage,part,ending,meter,beatOffset,pattern,steps}=frame;
      const section=stage.id;
      const globalRisk=cfg.risk??.35;
      if(part===0)texture(stage,globalRisk);
      const now=new Set(), tracks=[], melodic=cfg.tracks.flatMap((t,i)=>t.role==='melody'?[i]:[]);
      const deskPatterns=cfg.tracks.map((t,i)=>{
        if(!HarmonyParts.isHarmony(t.role)||t.style==='follow'&&(t.risk==null||t.risk===globalRisk))return pattern;
        if(!trackPatterns.has(i))trackPatterns.set(i,HarmonyRhythm.patternPicker(MusicRandom.create(seed^((i+1)*65537))));
        return trackPatterns.get(i)(styleOf(t),i,stage,meter,t.risk??globalRisk);
      });
      const gaps=HarmonyTheme.breaths(frame,meter,beatOffset,score.length/sec);
      let lead=[],theme='';
      if(melodic.length){
        const i=melodic[0],t=cfg.tracks[i],profile=styleOf(t);
        if(!pencils.has(i))pencils.set(i,HarmonyMelody.create(seed+97*i));
        const idea=book(frame,articulations.get(profile.lead),meter);
        lead=pencils.get(i)(score,{id:profile.lead,risk:t.risk??globalRisk,bpm,key:frame.key,mode:frame.mode,meter,
          pattern:['swing','jazz','blues'].includes(profile.drums)?'swing':t.style==='follow'?pattern:profile.patterns[0],
          steps,nextStep:next.steps[0],octaves:t.octaves,idea,beatOffset,gaps,adaptiveSwing:['jazz','swing'].includes(profile.drums),
          cadence:ending&&['theme','recap'].includes(section)}).events;
        theme=idea.name;
      }
      cfg.tracks.forEach((t,i)=>{
        const profile=styleOf(t), art=articulations.get(profile.lead), feel=profile.drums;
        const trackRng=MusicRandom.create(seed+frame.number*337+(i+1)*4259);
        const risk=t.risk??globalRisk;
        let events=[],sound=t.sound,detail='';
        switch(t.role){
          case 'harmony':case 'strings':case 'winds': {
            const own=deskPatterns[i];
            const family=HarmonyParts.role(sound),supported=t.support===true;
            if(supported&&!cfg.pure&&!(family==='winds'?windsOn:stringsOn))break;
            const figure=HarmonyParts.select(sound,profile,frame,own,risk,seed,i,supported&&!cfg.pure);
            if(supported&&family==='winds'&&section==='answer'&&melodic.length){
              events=windReply(frame,profile,sec,gaps,book(frame,art,meter),lastNotes.get(i),risk);
              detail=HarmonyParts.labels[family]+' · 换气处接答';break;
            }
            if(supported&&figure==='longBow'){
              events=bowedInnerPart(frame,profile,sec,lastNotes.get(i),risk,trackRng);
              detail=HarmonyParts.labels[family]+' · 共同音长弓';break;
            }
            // 为该轨选择开放排列。低音及巴赫谱面固定，其他轨仍读共享和声。
            let opened=false;
            const voices=score.voices.map((chord,j)=>{
              if(steps[j].pitches||chord.length<3||trackRng()>=risk*risk)return chord;
              const upper=chord.slice(),inner=upper.length-2;
              if(upper[inner].midi-12>upper[0].midi+2){
                upper[inner]={...upper[inner],midi:upper[inner].midi-12};
              }else if(upper.at(-1).midi<=71){
                upper[upper.length-1]={...upper.at(-1),midi:upper.at(-1).midi+12};
              }else return chord;
              opened=true;return upper.sort((a,b)=>a.midi-b.midi);
            });
            const part=figure==='grid'&&own===pattern&&!opened?score.events:HarmonyParts.render(figure,frame,own,voices,bpm);
            events=part.map(e=>({...e,velocity:e.velocity*(supported?.62:cfg.pure?.93:.76)}));
            detail=HarmonyParts.labels[family]+' · '+(HarmonyParts.names[figure]??HarmonyRhythm.names[own]);break;
          }
          case 'melody':
            if(i===melodic[0]){
              events=lead;detail=art.name+' · '+theme;
            }else if(i===melodic[1]&&counterOn){
              const pools=score.voices.map((v,j)=>HarmonyMelody.pitchPool(v,steps[j],t.octaves));
              if(!counterRisk.has(i))counterRisk.set(i,{endedOutside:false});
              events=HarmonyMelody.secondVoice(counter,lead,preceding.has(i)?tail:[],score,{sec,meter,prior:lastCounter,pools,
                risk:t.risk??globalRisk,rng:trackRng,previousChord,
                nextChord:HarmonyMelody.pitchClasses(next.steps[0],next.score.voices[0]),articulation:art,gaps,beatOffset,riskMemory:counterRisk.get(i)});
              detail=counter==='canon'?'卡农':'对位应答';lastCounter=events.at(-1)?.midi;
            }
            break;
          case 'drums': {
            if(sound==='auto')sound=feel==='memphis'?'tr808':['rock','country','hiphop','reggae','funk'].includes(feel)?'rockkit':'jazzkit';
            detail=EnsembleDrums.styles[feel].name;
            // 以该风格的实际节奏密度调节鼓手力度和加花机会。
            const attacksPerBeat=art.bars.reduce((sum,bar)=>sum+bar.filter(t=>t<meter*12).length,0)/(art.bars.length*meter);
            const anchored=feel==='memphis'&&['intro','theme','recap'].includes(section);
            if(drumOn||anchored)events=EnsembleDrums.generate({risk,id:feel,length:score.length,bpm,meter,
              energy:Math.min(1,stage.energy*(.6+.85*risk)*(.65+.28*Math.min(2,attacksPerBeat))),ending,
              accents:HarmonyRhythm.accentPattern(profile,frame,meter),
              changes:score.boundaries.map(at=>at/sec),beatOffset,phase:!preceding.has(i)?'entry':ending&&section==='development'?'exit':'body'},trackRng);
            break;
          }
          case 'bass':
            if(section!=='space')events=bassPart(frame,next,profile,sec,HarmonyRhythm.accentPattern(profile,frame,meter),trackRng,risk);
            detail=['jazz','swing'].includes(feel)?'行走低音':'节奏低音';break;
        }
        if(!events.length)return;
        if(t.support||t.role==='bass'){
          lastNotes.set(i,events.at(-1).midi);
          events=events.map(e=>({...e,velocity:e.velocity*(!preceding.has(i)&&e.start<sec?.72:1)*
            (ending&&e.start+e.duration>score.length-sec?.82:1)}));
        }
        const role=HarmonyParts.isHarmony(t.role)?HarmonyParts.role(sound):t.role;
        now.add(i);tracks.push({index:i,role,sound,events,style:profile.id,detail});
      });
      tail=lead.filter(e=>e.start>=score.length-2*sec).map(e=>({...e,start:e.start-score.length}));
      preceding=now;previousChord=HarmonyMelody.pitchClasses(steps.at(-1),score.voices.at(-1));
      const first=cfg.tracks.findIndex(t=>HarmonyParts.isHarmony(t.role)&&t.enabled);
      return {tracks,theme,pattern:deskPatterns[first]??pattern};
    };
    arrange.snapshot=()=>({random:rng.snapshot(),lastNotes,counterRisk,preceding,tail,previousChord,lastCounter,
      counter,counterOn,drumOn,stringsOn,windsOn,pencils:Array.from(pencils,([i,p])=>[i,p.snapshot()]),
      patterns:Array.from(trackPatterns,([i,p])=>[i,p.snapshot()])});
    return arrange;
  }
  window.EnsembleOrchestration={defaults,roles,instruments,kits,tracks,create};
})();
