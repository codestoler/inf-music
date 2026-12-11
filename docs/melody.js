(() => {
  'use strict';
  // A quarter note has twelve ticks, so straight sixteenths and triplets share a grid.
  // Each profile has four one-bar rhythms, a contour in semitones, a register and an articulation.
  function profile(id,name,hint,bars,contour,center,gate,chromatic) {
    return {id,name,hint,bars,contour,center,gate,chromatic};
  }
  const styles=[
    profile('dreamLine','浮动长线','两拍长音接三连音回落',[[0,24,28,32],[6,18],[0,16,20,24],[0,18,30]],[2,2,-1,-3,0,2],76,.94,.28),
    profile('memphisBell','暗色铃音钩句','同音回击，句尾以短小的三连音应答',[[0,9,30],[6,24],[0,9,30],[6,24,40,44]],[0,0,-2,0,3,-1],72,.59,.24),
    profile('mandopop','华语流行钩句','同音弱起，短句后留出长音',[[0,6,9,18,30],[6,12,18,33],[0,9,12,24,30],[6,12,24]],[0,0,2,3,-2,-3],74,.89,.22),
    profile('soulAnswer','R&B 应答','十六分错拍与三连音收句',[[3,9,18,30],[6,15,24,40,44],[0,9,21,33],[6,18,28,32]],[0,3,2,-1,-2,-2],73,.84,.48),
    profile('narrative','叙事长线','三拍歌唱主题，跳进后回落',[[0,18,24],[0,12,16,20,30],[6,12,24,30],[0,24]],[5,-2,-1,-2,3,-2],76,.96,.25),
    profile('longline','慢歌长句','弱起后延长句腹，句末留白',[[6,12,30],[0,24],[6,18,24,36],[0,30]],[2,2,-1,0,-2],74,.97,.13),
    profile('nocturne','夜曲','弱起、长音与下行回句',[[0,18,24,42],[6,12,30],[0,24,32,40],[0,18,30]],[2,3,-1,-2,-2],75,.97,.18),
    profile('pop','流行抒情','重复短钩句，句尾留白',[[0,12,18,30],[0,18,24,36],[6,12,24,30,42],[0,12,30]],[0,2,3,-2,-3],74,.87,.14),
    profile('folk','民谣','轻快弱起与级进应答',[[0,9,12,24,36],[0,12,18,30,36],[6,12,18,24,42],[0,12,24]],[2,2,-3,2,-2,-2],72,.83,.09),
    profile('baroque','巴洛克模进','短动机逐级移位，以回音收束',[[0,6,12,18,24,30,36,42],[0,6,12,24,30,36],[0,4,8,12,24,30,36,42],[0,6,12,18,24]],[3,-2,-2,3,-2,-2],76,.83,.26),
    profile('waltz','圆舞曲','长短相间的舞步与上行小跳',[[0,18,24,36],[6,12,24,42],[0,12,18,24,36],[0,24]],[5,-2,-2,3,-2],76,.91,.17),
    profile('swing','摇摆爵士','长短八分与反拍重音',[[0,8,12,20,32,36],[8,12,24,32,44],[0,8,20,24,32,36,44],[0,20,24,36]],[3,2,-1,-3,2,-2],75,.78,.65),
    profile('bebop','比博普','密集八分线条与半音趋近',[[0,8,12,20,24,32,36,44],[8,12,20,24,28,32,36,44],[0,4,8,12,20,24,36,44],[0,8,12,20,24,32,36]],[3,2,2,-1,-2,-3,-2,2],77,.88,.88),
    profile('blues','布鲁斯','三连音短句与停顿应答',[[0,8,12,28,32,36],[8,12,20,24,44],[0,4,8,12,24,32,36],[0,12,20,24]],[3,0,2,-3,-2],72,.82,.56),
    profile('bossa','波萨诺瓦','轻触反拍，提前进入长音',[[0,9,18,30,42],[6,18,24,39],[0,15,24,30,42],[6,18,30]],[2,-1,3,-2,-2],73,.88,.44),
    profile('funk','放克','短促十六分切分与重复音',[[3,9,18,24,33,42],[0,9,15,27,36,45],[3,12,18,27,33,42],[0,9,21,30]],[0,0,5,-2,-3,0],72,.56,.40),
    profile('reggae','雷鬼','拍后短音与疏朗的问答',[[6,18,30,42],[6,18,33],[6,15,18,30,42],[6,18,36]],[0,3,-2,0,-2],72,.67,.17),
    profile('soul','灵魂乐','延音、弱起与三连音尾花',[[6,12,30,40,44],[0,18,32,36],[0,18,24,36,40,44],[6,12,30]],[2,3,0,-1,-2,-2],75,.96,.43),
    profile('celtic','凯尔特吉格','每拍三分的起伏与跳进',[[0,4,8,12,16,20,24,32,36,40,44],[0,8,12,16,20,24,28,32,36],[0,4,8,12,20,24,28,32,36,44],[0,4,8,12,24,32,36]],[5,-2,-2,4,-2,-2],78,.79,.07),
    profile('minimal','极简重复','循环音型每次稍作移位',[[0,6,12,24,30,36],[0,6,12,18,24,36],[0,6,18,24,30,36],[0,6,12,24,30]],[0,4,-2,-2],74,.73,.11),
    profile('ambient','氛围长线','跨拍长音，留出呼吸空间',[[0,30],[6,36],[0,24],[12]],[2,-2,3,-2],77,.98,.14)
  ];
  function scaleFor(key,mode){
    const intervals={minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],mixolydian:[0,2,4,5,7,9,10]};
    return new Set((intervals[mode]||[0,2,4,5,7,9,11]).map(i=>(i+HarmonyLab.pitchClass(key))%12));
  }
  function pickPitch(candidates,cost,rng){
    let best,minimum=Infinity;
    for(const pitch of candidates){
      const value=cost(pitch)-.65*Math.log(-Math.log(Math.max(1e-12,rng())));
      if(value<minimum){minimum=value;best=pitch}
    }
    return best;
  }
  function pitchClasses(step,voices=[]){
    const pcs=new Set(voices.map(n=>n.midi%12));
    if(step){
      const spelled=step.sourceSymbol&&step.pitches?step.pitches:
        HarmonyLab.resolve(step).notes.map(n=>n.midi);
      for(const midi of spelled)pcs.add(midi%12);
    }
    return pcs;
  }
  function pitchPool(voices,step,octaves=1){
    const pcs=pitchClasses(step,voices);
    const anchors=voices.map(n=>n.midi);
    const center=anchors.reduce((sum,p)=>sum+p,0)/anchors.length;
    // A scored voicing may omit a fifth. Place missing members near the
    // written voices before enumerating their five octave equivalents.
    for(const pc of pcs)if(!anchors.some(p=>p%12===pc))
      anchors.push(pc+12*Math.round((center-pc)/12));
    const candidates=new Set();
    for(const p of anchors)for(const shift of [-24,-12,0,12,24]){
      const midi=p+shift;
      if(midi>=0&&midi<=127)candidates.add(midi);
    }
    const tones=[...candidates].sort((a,b)=>a-b);
    const range=Array.from({length:tones.at(-1)-tones[0]+1},(_,i)=>tones[0]+i);
    return {pcs,tones,range,center:center+12*octaves};
  }
  // 发音机会取决于拍位、时值和邻和弦，经过音之间保留解决音。
  function passingAttacks(notes,risk,memory,allowLast,rng){
    const outside=new Set();
    let tension=memory.endedOutside;
    for(const [i,n] of notes.entries()){
      const opportunity=(n.tick%12!==0 ? .48 : .09)+(n.span<=10 ? .13 : 0)+(n.neighbor?.size ? .12 : 0);
      tension=!tension&&(i<notes.length-1||allowLast)&&rng()<risk*opportunity;
      if(tension)outside.add(i);
    }
    if(notes.length)memory.endedOutside=tension;
    return outside;
  }

  // The Continuator 的可变阶上下文思想。匹配最近三、二或一个音程，
  // 从本次演奏过的后继音程按出现次数采样。窗口固定，适合持续播放。
  // https://www.francoispachet.fr/wp-content/uploads/2021/01/pachet-02f.pdf
  function continuation(history,context,risk,rng){
    const order=rng()<risk*.5?1:3;
    for(let size=Math.min(order,context.length);size>0;size--){
      const choices=[];
      for(let i=size;i<history.length;i++){
        let matches=true;
        for(let j=1;j<=size;j++)if(history[i-j]!==context.at(-j)){matches=false;break}
        if(matches)choices.push(history[i]);
      }
      if(choices.length)return choices[Math.floor(rng()*choices.length)];
    }
    return 0;
  }
  function create(seed,saved={}){
    const rng=MusicRandom.create(saved.random??(seed^0xa341316c));
    let {lastPitch,interval=0,repeats=0,previousChord,cursor=0}=saved;
    const riskMemory=saved.riskMemory??{endedOutside:false};
    const defaultBook=HarmonyTheme.createBook(seed);
    const history=saved.history??[];
    function compose(score,{id,risk,bpm,key,mode,meter=4,pattern,steps,previousStep,nextStep,octaves=1,pools,idea,gaps=[],beatOffset,adaptiveSwing=false,cadence=false}){
      const style=styles.find(s=>s.id===id);
      if(!style||!Number.isFinite(risk)||risk<0||risk>1)throw new Error('请选择旋律风格，并将 risk 设为 0 到 1。');
      const sec=60/bpm, ticks=Math.round(score.length/sec*12), barTicks=meter*12;
      const bounds=score.boundaries.map(t=>Math.round(t/sec*12));
      pools??=score.voices.map((v,i)=>pitchPool(v,steps?.[i],octaves));
      const chords=pools.map(p=>p.pcs);
      const following=nextStep?pitchClasses(nextStep):undefined;
      if(previousStep)previousChord=pitchClasses(previousStep);
      const scale=scaleFor(key,mode);
      const scales=chords.map((_,i)=>{
        const local=steps?.[i].roman?.match(/^([A-G][♭♯]*) (大调|小调) /);
        return local?scaleFor(local[1],local[2]==='小调'?'minor':'major'):scale;
      });
      // 对齐谱面小节，包括巴赫的弱起。独立调用旋律模块时也可直接演奏主题。
      idea??=defaultBook({cycle:0,section:1,stage:{technique:'主题陈述'}},style,meter);
      const offset=beatOffset??(cursor/12)%meter;
      const notes=HarmonyTheme.attacks(idea,meter,offset,ticks,gaps);
      if(pattern==='swing')HarmonyRhythm.timeMelody(notes,{meter,bpm,ticks,bounds,gaps,adaptiveSwing});
      let chord=0;
      for(const n of notes){
        while(chord+1<bounds.length&&bounds[chord+1]<=n.tick)chord++;
        n.chord=chord;
      }
      const tonic=HarmonyLab.pitchClass(key);
      // 实际和声音区按时值加权，再应用音轨的八度设置。用最近的主三和弦音
      // 锚定主题中心，变换和弦转位时保持可辨的轮廓，并随调性移动。
      const register=pools.reduce((sum,p,i)=>sum+p.center*((bounds[i+1]??ticks)-bounds[i])/ticks,0)+
        (style.center-75)*.35-(idea.centerOffset??0);
      const minorThird=mode==='minor'||mode==='dorian';
      const anchors=[tonic,tonic+(minorThird?3:4),tonic+7].map(pc=>pc+12*Math.round((register-pc)/12));
      const anchor=anchors.reduce((best,p)=>Math.abs(p-register)<Math.abs(best-register)?p:best);
      const startPitch=lastPitch, context=history.slice(-3);

      for(let i=0;i<notes.length;i++){
        const n=notes[i],pool=pools[n.chord];
        const center=pool.center, prior=lastPitch??center;
        const until=(bounds[n.chord+1]??ticks)-n.tick, since=n.tick-bounds[n.chord];
        const before=chords[n.chord-1]??previousChord, after=chords[n.chord+1]??following;
        // Near a change, the releasing and arriving harmonies give weak notes direction.
        if(after && until<=12 && (!before||until<=since||since>6))n.neighbor=after;
        else if(before && since<=9)n.neighbor=before;
        // Temperley 的旋律感知模型将调性、音区和邻近性作为独立倾向。
        // https://onlinelibrary.wiley.com/doi/10.1080/03640210701864089
        // 此处另加主题目标、连续轮廓与大跳后的反向级进，再在合适音级间加权选音。
        const themePitch=anchor+n.offset*(.65+risk);
        const contour=i?n.offset-notes[i-1].offset:0;
        const motion=Math.abs(interval)>=6?-Math.sign(interval)*2:contour;
        const learned=continuation(history,context,risk,rng);
        const target=prior+motion*(1-risk*.5)+learned*(.25+.7*risk);
        const closing=cadence&&i===notes.length-1&&steps?.[n.chord];
        const root=closing?HarmonyLab.pitchClass(closing.root):0;
        const third=closing?ChordCatalog.types[closing.type].tones.find(([degree])=>degree===3)?.[1]:undefined;
        const stable=p=>!closing||p%12===root||p%12===(root+third)%12;
        n.midi=pickPitch(pool.tones,p=>
          (stable(p)?0:5)+.94*Math.abs(p-themePitch)+.40*Math.abs(p-target)+.16*Math.abs(p-center)+
          (1.5-risk)*Math.max(0,Math.abs(p-prior)-(3+6*risk))+(p===prior&&repeats>=2?3.7:0),rng);
        context.push(n.midi-prior);interval=n.midi-prior;repeats=interval===0?repeats+1:0;lastPitch=n.midi;
        n.span=(notes[i+1]?.tick??ticks)-n.tick;
      }
      // 和声张力集中在可解决的拍位。
      const outside=passingAttacks(notes,risk,riskMemory,!!following&&!cadence,rng);
      for(const i of outside){
        const n=notes[i],pool=pools[n.chord],prior=notes[i-1]?.midi??startPitch??n.midi;
        const next=notes[i+1]?.midi??pickPitch(pool.range.filter(p=>following.has(p%12)),p=>Math.abs(p-prior),rng);
        const outsideTones=pool.range.filter(p=>!pool.pcs.has(p%12));
        const nearby=outsideTones.filter(p=>n.neighbor?.has(p%12)&&Math.abs(p-next)<=5&&Math.abs(p-prior)<=7);
        const options=nearby.length&&rng()<.84?nearby:outsideTones;
        const chromatic=rng()<style.chromatic*risk;
        n.midi=pickPitch(options,p=>(n.neighbor&&p===next?-2.0:0)+2.8*Math.abs(Math.abs(next-p)-1.3)+.55*Math.abs(p-prior)+
          (scales[n.chord].has(p%12)===chromatic?3:0),rng);
      }
      if(notes.length){
        lastPitch=notes.at(-1).midi;
        interval=lastPitch-(notes.at(-2)?.midi??startPitch??lastPitch);
      }
      previousChord=chords.at(-1);
      const events=notes.map(n=>{
        let duration=n.span*style.gate;
        if(n.span>=12 && n.bar%2===1 && n.at+n.span>=barTicks){
          // Leave space for an answering entrance on the following downbeat.
          duration=Math.min(duration,Math.max(5,n.span-(style.gate>.9?3:6)));
        }
        // A common tone may cross a change. Release before the first harmony
        // that no longer supports it, including during sparsely written Bach bars.
        for(let j=n.chord+1;j<bounds.length && bounds[j]<n.tick+duration;j++){
          if(!chords[j].has(n.midi%12)){duration=bounds[j]-n.tick;break}
        }
        const breath=gaps.find(g=>g.from>n.tick&&g.from<n.tick+duration);
        if(breath)duration=breath.from-n.tick;
        if(n.bar%4===3 && n.at>=barTicks/2)duration*=.91;
        const off=n.at%12!==0, swingAccent=off&&(id==='swing'||id==='funk'||id==='bossa');
        const velocity=.77+(n.at===0?.07:0)+(swingAccent?.05:off?-.05:0)+.05*rng();
        return {midi:n.midi,start:n.tick*sec/12,duration:duration*sec/12,velocity};
      });
      let previous=startPitch;
      for(const n of events){if(previous!==undefined)history.push(n.midi-previous);previous=n.midi}
      if(history.length>96)history.splice(0,history.length-96);
      cursor+=ticks;
      return {events,outside:outside.size};
    }
    compose.snapshot=()=>({random:rng.snapshot(),lastPitch,interval,repeats,previousChord,cursor,riskMemory,history});
    return compose;
  }
  function chordIndex(score,t){
    let i=0;
    while(i+1<score.boundaries.length&&score.boundaries[i+1]<=t+1e-7)i++;
    return i;
  }
  // 卡农复述主声部的节奏和轮廓，随当前和声调整模仿音程；自由对位优先反向运动。
  function secondVoice(kind,lead,tail,score,{sec,meter,prior,pools,risk,rng,previousChord,nextChord,articulation,gaps=[],beatOffset=0,riskMemory={endedOutside:false}}){
    const out=[];
    if(!lead.length)return out;
    function add(start,duration,target,held,velocity){
      if(start<0||start>=score.length)return;
      const tick=start/sec*12;
      if(gaps.some(g=>g.from<=tick&&tick<g.to))return;
      const i=chordIndex(score,start);
      const pool=pools[i], before=pools[i-1]?.pcs??previousChord, after=pools[i+1]?.pcs??nextChord;
      const until=(score.boundaries[i+1]??score.length)-start, since=start-score.boundaries[i];
      const adjacent=until<=sec&&until<since?after:since<=sec*.75?before:undefined;
      const regular=pool.tones.filter(p=>p<held);
      const allowed=regular.length?regular:pool.tones;
      const cost=p=>Math.abs(p-target)+.21*Math.abs(p-(pool.center-5))+
        ([held%12,(held+6)%12].includes(p%12)?2.4:0);
      const midi=allowed.reduce((best,p)=>cost(p)<cost(best)?p:best);
      let end=Math.min(start+duration,score.length);
      const breath=gaps.find(g=>g.from>tick&&g.from*sec/12<end);
      if(breath)end=breath.from*sec/12;
      if(end-start>.015)out.push({midi,start,duration:end-start,velocity,chord:i,held,tick,span:(end-start)/sec*12,neighbor:adjacent});
      return midi;
    }
    if(kind==='canon'){
      const delay=(risk>.72?3:articulation.gate<.7?1:2)*sec;
      for(const e of tail.concat(lead)){
        const start=e.start+delay;
        if(start<0||start>=score.length)continue;
        const held=lead.findLast(n=>n.start<=start)?.midi??e.midi;
        add(start,e.duration*Math.min(1,articulation.gate+.12),e.midi-12,held,e.velocity*.74);
      }
    }else{
      let lastLead=lead[0].midi, last=prior??pools[0].center-5;
      for(let bar=0;(bar*meter-beatOffset)*sec<score.length;bar++){
        const shape=articulation.bars[bar%4];
        for(const tick of shape.filter((_,i)=>i%2===0).slice(0,3)){
          const at=(bar*meter-beatOffset+tick/12)*sec;
          if(tick>=meter*12||at<0||at>=score.length)continue;
          const sounding=lead.findLast(n=>n.start<=at);
          const pitch=sounding?.midi??lastLead;
          const direction=Math.sign(pitch-lastLead);
          last=add(at,sec*(direction?1.2:.82),last-direction*3+.3*(pools[chordIndex(score,at)].center-5-last),pitch,.59)??last;
          lastLead=pitch;
        }
      }
    }
    // 在已确定的卡农或对位节奏上选择经过音，优先走向下一个稳定音。
    const outside=passingAttacks(out,risk,riskMemory,!!nextChord,rng);
    for(const i of outside){
      const n=out[i],pool=pools[n.chord];
      const following=out[i+1]?.midi??pickPitch(pool.range.filter(p=>nextChord.has(p%12)),p=>Math.abs(p-n.midi),rng);
      const foreign=pool.range.filter(p=>!pool.pcs.has(p%12));
      const lower=foreign.filter(p=>p<n.held), allowed=lower.length?lower:foreign;
      n.midi=pickPitch(allowed,p=>2.6*Math.abs(Math.abs(p-following)-1)+.44*Math.abs(p-n.midi)+
        (n.neighbor?.has(p%12)?-.9:0)+([0,6].includes(Math.abs(p-n.held)%12)?2:0),rng);
    }
    return out.map((n,i)=>{
      let end=Math.min(n.start+n.duration,out[i+1]?.start??score.length);
      for(let j=n.chord+1;j<score.boundaries.length&&score.boundaries[j]<end;j++)
        if(!pools[j].pcs.has(n.midi%12)){end=score.boundaries[j];break}
      return {midi:n.midi,start:n.start,duration:end-n.start,velocity:n.velocity};
    });
  }
  window.HarmonyMelody={styles,create,pitchPool,pitchClasses,secondVoice};
})();
