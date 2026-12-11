(() => {
  'use strict';
  const patterns=[
    ['block','柱式长音','和弦起点齐奏，保持至换和弦。'],
    ['arp','八分分解','每半拍拨一个音，从低音向上再折返。'],
    ['folk','民谣扫弦','四拍扫弦，低音重拍与轻上扫交替。'],
    ['swing','摇摆八分','长短八分的比例随速度变化，反拍轻弹。'],
    ['waltz','圆舞曲低音伴奏','每三拍一组，第一拍低音，第二、三拍奏上方和弦。'],
    ['funk','切分和弦','四拍内交错正拍与十六分反拍，短奏留出空隙。']
  ];
  // Offsets and gates are quarter-note beats. A pattern repeats on the shared
  // bar line, even if a chord changes in the middle of the bar.
  const grooves = {
    dreamSway:['低音与两次轻和弦',[[0,'bass',2.85,.77],[1,'upper',1.08,.64],[2,'upper',.87,.53]]],
    dreamRipple:['三连琶音与跨拍长音',[[0,'bass',2.8,.74],[1/3,'middle',.56,.55],[2/3,'upper',.74,.57],[1,'top',1.84,.68],[1+2/3,'middle',.63,.54],[2+1/3,'upper',.61,.56]]],
    memphisStab:['半速暗拍短击',[[0,'shell',.76,.81],[1.75,'upper',.24,.63],[3.5,'top',.32,.58]]],
    memphisEcho:['延音与弱拍回声',[[0,'all',1.68,.77],[2.75,'middle',.43,.62],[3.5,'upper',.24,.55]]],
    pianoHook:['钢琴弱起回勾',[[0,'bass',1.35,.82],[.5,'middle',.54,.62],[1.5,'upper',.86,.75],[2,'bass',1.25,.78],[2.75,'middle',.49,.62],[3.5,'top',.48,.71]]],
    guitarPocket:['十六分闷切应答',[[0,'bass',.67,.84],[.75,'upper',.22,.71],[1.5,'upper',.23,.75],[2,'bass',.78,.79],[2.75,'all',.26,.74],[3.25,'top',.17,.59],[3.75,'upper',.20,.64]]],
    narrativeArp:['三拍宽距分解',[[0,'bass',1.43,.87],[.5,'middle',.76,.64],[1,'top',1.34,.80],[1.5,'middle',.58,.60],[2,'upper',.92,.72]]],
    slowBallad:['半拍后叠入长和弦',[[0,'bass',2.85,.80],[.5,'middle',2.35,.64],[1,'upper',2.48,.73],[3.5,'top',.49,.59]]],
    shell:['疏奏和弦',[[0,'all',1.32,.78],[2.5,'upper',.78,.59]]],
    charleston:['查尔斯顿切分',[[0,'shell',.9,.85],[1+2/3,'upper',.68,.7],[3+2/3,'upper',.27,.54]]],
    bossa:['波萨错拍',[[0,'bass',.8,.87],[.5,'upper',.57,.65],[1.5,'upper',.68,.74],[2,'bass',.78,.78],[3,'upper',.76,.67]]],
    syncBossa:['波萨提前拍',[[0,'all',.75,.82],[1.5,'upper',.44,.69],[2,'bass',.8,.76],[2.75,'upper',.53,.61],[3.5,'upper',.41,.72]]],
    shuffle:['摇曳三连',[[0,'shell',.57,.87],[2/3,'upper',.28,.6],[1,'shell',.58,.76],[1+2/3,'upper',.26,.64],[2,'shell',.62,.83],[2+2/3,'upper',.28,.6],[3,'upper',.55,.77]]],
    backbeat:['反拍重音',[[0,'bass',.76,.85],[1,'all',.51,.84],[2,'shell',.73,.73],[3,'all',.59,.88]]],
    ballad:['低音与延音',[[0,'bass',1.62,.83],[.5,'upper',1.62,.70],[2,'shell',1.56,.76],[3.5,'top',.46,.59]]],
    pocket:['后半拍短切',[[.5,'all',.59,.75],[1.75,'upper',.26,.63],[2,'bass',.73,.76],[3.5,'upper',.39,.71]]],
    skank:['反拍短扫',[[.5,'upper',.22,.76],[1.5,'upper',.2,.65],[2.5,'upper',.23,.78],[3.5,'upper',.18,.69]]],
    doubleSkank:['反拍双击',[[.5,'upper',.15,.76],[.75,'top',.12,.53],[1.5,'upper',.2,.7],[2.5,'upper',.14,.74],[2.75,'top',.12,.53],[3.5,'upper',.22,.72]]],
    drive:['八分脉动',Array.from({length:8},(_,i)=>[i/2,i%2?'upper':'shell',i%2?.29:.43,i%2?.59:.79])],
    boomchick:['低音与扫弦',[[0,'bass',.75,.86],[1,'upper',.55,.72],[2,'shell',.74,.81],[3,'upper',.55,.7]]],
    alberti:['阿尔贝蒂低音',Array.from({length:8},(_,i)=>[i/2,['bass','top','middle','top'][i%4],.48,i%4===0?.84:.68])],
    triplet:['三连分解',Array.from({length:12},(_,i)=>[i/3,['bass','middle','top'][i%3],.36,i%3===0?.82:.64])],
    chorale:['圣咏换气',[[0,'all',1.92,.8],[2,'all',1.77,.70]]],
    cloud:['延迟叠入',[[0,'bass',3.82,.71],[.5,'middle',3.25,.65],[1,'upper',2.85,.58]]],
    waltzArp:['三拍分解',[[0,'bass',1.36,.88],[1,'middle',.78,.69],[1.5,'top',.52,.59],[2,'upper',.78,.66]]],
    waltzLift:['三拍弱起',[[0,'bass',.79,.86],[1,'upper',.74,.71],[2.5,'upper',.43,.60]]]
  };
  for(const [id,[name]] of Object.entries(grooves))patterns.push([id,name]);
  const names=Object.fromEntries(patterns.map(([id,name])=>[id,name]));

  // 欧几里得节奏：将 k 个落点尽可能均匀地分在 n 格，旋转只移动重音相位。
  // Toussaint (2005), https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf
  // 低音和鼓在已有风格律动上共享这一层轻重音，保留每种风格的基本拍形。
  function evenPulses(slots,hits,rotation=0){
    const steps=[];
    if(!Number.isInteger(slots)||slots<=0)return steps;
    const count=Math.max(0,Math.min(slots,Math.round(hits)));
    for(let i=0;i<slots;i++){
      const phase=((i-rotation)%slots+slots)%slots;
      if((phase*count)%slots<count)steps.push(i);
    }
    return steps;
  }
  function accentPattern(profile,form,meter){
    const counts={funk:5,bossa:3,hiphop:3,memphis:3,soul:5,reggae:3};
    const hits=counts[profile.drums];
    if(!hits)return [];
    const slots=meter*4;
    const count=form.stage.energy<.4?Math.max(2,hits-2):hits;
    const rotation=(form.cycle%slots+(form.stage.id==='development'?2:0))%slots;
    return evenPulses(slots,count,rotation).map(slot=>slot/4);
  }
  // Friberg 与 Sundström 的演奏测量显示，速度升高时爵士镲的摇摆八分趋于均分。
  // https://acoustics.org/pressroom/httpdocs/137th/friberg.html
  // 这是本机合奏共用的近似曲线。返回后一个八分音符落在一拍中的位置。
  function swingFraction(bpm){
    return Math.max(.51,Math.min(.75,.695-(bpm-110)*.00145));
  }

  // 主题提供谱面起音，演奏律动只调整成对的八分音符。保留三连音、十六分
  // 细分、和弦边界与呼吸区间；这里和旋律使用相同的 12 格/拍坐标。
  function timeMelody(notes,{meter,bpm,ticks,bounds,gaps,adaptiveSwing}){
    const divided=new Set();
    for(const n of notes){
      if([3,4,9].includes(n.at%12))divided.add(n.bar*meter+Math.floor(n.at/12));
    }
    const offbeat=adaptiveSwing?12*swingFraction(bpm):8;
    for(const n of notes){
      const sub=n.at%12;
      if((sub!==6&&sub!==8)||divided.has(n.bar*meter+Math.floor(n.at/12))||bounds.includes(n.tick))continue;
      const tick=n.tick+offbeat-sub;
      if(tick>=0&&tick<ticks&&!gaps.some(g=>g.from<=tick&&tick<g.to))n.tick=tick;
    }
  }

  function patternPicker(rng,saved){
    const memory=new Map(saved?.memory);
    const choose=values=>values[Math.floor(rng()*values.length)];
    const next=(profile,desk,stage,meter,risk=.35)=>{
      const pool=profile.meter===3&&meter!==3?['boomchick','arp','ballad']:profile.patterns;
      const old=memory.get(desk);
      let pattern=stage.id==='intro'?pool[0]:choose(pool),runs=1;
      if(old?.id===profile.id){
        if(old.runs<Math.round(5-3*risk)&&rng()<(.88-.57*risk-.2*stage.energy)){pattern=old.pattern;runs=old.runs+1}
        else if(pool.length>1)pattern=choose(pool.filter(p=>p!==old.pattern));
      }
      memory.set(desk,{id:profile.id,pattern,runs});
      return pattern;
    };
    next.snapshot=()=>({random:rng.snapshot(),memory});
    return next;
  }

  const strummed=new Set(['folk','boomchick','drive','backbeat','skank','doubleSkank','funk','pocket','guitarPocket']);
  function compile(steps,pattern,bpm,{previous,beatOffset=0,meter=4,voices=HarmonyLab.voicings(steps,previous),figure}={}) {
    const sec=60/bpm,events=[],boundaries=[];
    let cursor=beatOffset;
    for (const [index,step] of steps.entries()) {
      const voiced=voices[index].map(n=>n.midi);
      const lightComp=['shell','charleston','swing'].includes(pattern)&&!step.pitches;
      const shell=lightComp?HarmonyLab.guideVoicing(step,voiced):[voiced[0],voiced.at(-1)];
      const compUpper=lightComp?shell.slice(1):voiced.slice(1);
      const end=cursor+step.beats;
      boundaries.push((cursor-beatOffset)*sec);
      const hit=(at,notes,span,strength,spread=0,articulation)=>{
        const duration=Math.min(span,end-at)*sec;
        const attack=(at-beatOffset)*sec;
        const stroke=articulation?({up:'up',down:'down',muteUp:'up',muteDown:'down'})[articulation]:
          strummed.has(pattern)?(at%1<.02?'down':'up'):null;
        const brush=notes.length>1?stroke??null:null;
        notes.forEach((midi,i)=>{
          const offset=figure?i*Math.min(spread,duration*.45/Math.max(1,notes.length-1)):Math.min(spread*i,duration*.25);
          events.push({midi,attack,brush,articulation,start:attack+offset,duration:Math.max(.001,duration-offset),velocity:Math.min(1,strength*(step.dynamic??1)*(midi===voiced[0]?1:.96))})
        })
      };
      if(figure)figure({voiced,step,cursor,end,hit});
      else if(pattern==='block')hit(cursor,voiced,step.beats,.86);
      else if(pattern==='chorale'){
        const middle=Math.floor(cursor/meter)*meter+meter/2;
        hit(cursor,voiced,(middle>cursor&&middle<end?middle-cursor:step.beats)*.94,.82);
        if(middle>cursor&&middle<end)hit(middle,voiced,(end-middle)*.92,.71);
      }else if(grooves[pattern]){
        const top=voiced.at(-1), upper=compUpper;
        const groups={all:lightComp?shell:voiced,upper:upper.length?upper:voiced,bass:[voiced[0]],
          shell:[...new Set(shell)],middle:[voiced[Math.floor(voiced.length/2)]],top:[top]};
        const slots=grooves[pattern][1];
        let attacks=0;
        for(let bar=Math.floor(cursor/meter)*meter;bar<end;bar+=meter){
          for(const [offset,part,gate,velocity] of slots){
            const swung=pattern==='charleston'&&Math.abs(offset%1-2/3)<1e-6;
            const at=bar+(swung?Math.floor(offset)+swingFraction(bpm):offset);
            if(offset>=meter||at<cursor-1e-7||at>=end-1e-7)continue;
            hit(at,groups[part],gate,velocity);attacks++;
          }
        }
        if(!attacks)hit(cursor,voiced,step.beats*.9,.72);
      }else {
        let count=0;
        const emit=(at,slot)=>{
          const top=voiced.slice(1),beat=Math.floor(at+1e-7);
          if(pattern==='arp'){
            const cycle=voiced.concat(voiced.slice(1,-1).reverse());
            hit(at,[cycle[count++%cycle.length]],.58,slot===0?.90:.70);
          } else if(pattern==='waltz'){
            hit(at,beat%meter===0?[voiced[0]]:top,.84,beat%meter===0?.96:.70);
          } else if(pattern==='folk'){
            const down=slot%2===0;
            hit(at,down?voiced:[...top].reverse(),down?.8:.36,down?.87:.61,.011);
          } else if(pattern==='swing'){
            hit(at,slot===0?shell:compUpper,slot===0?.55:.26,slot===0?.90:.67);
          } else hit(at,voiced,slot===0?.37:.19,slot===0?.94:.71);
        };
        let placedStart=false;
        const schedule=[];
        for(let beat=Math.floor(cursor);beat<end;beat++){
          let offsets;
          if(pattern==='waltz')offsets=[0];
          else if(pattern==='swing')offsets=[0,swingFraction(bpm)];
          else if(pattern==='folk')offsets=[[0],[0,.5],[.5],[0,.5]][beat%4];
          else if(pattern==='funk')offsets=[[0,.75],[.5],[0,.75],[.5]][beat%4];
          else offsets=[0,.5];
          for(const offset of offsets){
            const at=beat+offset;
            if(at<cursor-1e-7||at>=end-1e-7)continue;
            if(Math.abs(at-cursor)<1e-7)placedStart=true;
            schedule.push([at,offset===0?0:1]);
          }
        }
        if(!placedStart)schedule.unshift([cursor,0]);
        for(const [at,slot] of schedule)emit(at,slot);
      }
      cursor=end;
    }
    return {events:events.sort((a,b)=>a.start-b.start),boundaries,length:(cursor-beatOffset)*sec,voices};
  }
  window.HarmonyRhythm={patterns,names,compile,patternPicker,accentPattern,evenPulses,swingFraction,timeMelody,
    resolve:HarmonyLab.resolve,voicings:HarmonyLab.voicings};
})();
