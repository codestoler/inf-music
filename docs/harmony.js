/* Offline harmony exercises. All pitch spelling and chord IDs refer to ChordCatalog. */
(() => {
  "use strict";

  const source = (title, chapter) => ({
    title:"Open Music Theory · "+title,
    url:"https://viva.pressbooks.pub/openmusictheory/chapter/"+chapter+"/"
  });
  const classicalSource = source("Introduction to Harmony, Cadences, and Phrase Endings","intro-to-harmony");
  const popSource = source("Four-Chord Schemas","4-chord-schemas");
  const modalSource = source("Modal Schemas","modal-schemas");
  const jazzSource = source("ii–V–I","ii-v-i");
  const variants = pairs => pairs.map(([id,name]) => ({id,name}));
  const styles = [
    // Stylistic starting points for original phrases. Sources describe the harmonic vocabulary.
    {id:"popDescent",name:"级进低音与流行回环",formula:"I → V⁶ → vi → iii⁶ → IV → I⁶ → ii → V",source:popSource,
      explanation:"低音先逐级下行，再从二级走向属和弦。挂留与加九音给旋律留出空间。",
      variants:variants([["suspend","悬在属和弦"],["resolve","句末回主音"]])},
    {id:"soulTurn",name:"九和弦与副属回转",formula:"Imaj9 → iii7 → V7/ii → ii9 → V13",source:jazzSource,
      explanation:"先延长主功能，再从副属七引向二级。属和弦的延伸音和提前拍构成句尾应答。",
      variants:variants([["turn","属和弦留给下句"],["home","提前回主和弦"]])},
    {id:"minorNarrative",name:"小调叙事与半终止",formula:"i → ♭VI → iv⁶ → iiø7 → V7",source:classicalSource,
      explanation:"小调主题向降六级展开，前属功能逐渐集中，长属音等待答句。",
      variants:variants([["open","半终止悬停"],["home","解决回小主和弦"]])},
    {id:"plagalSong",name:"下属延展与慢歌回落",formula:"I → I⁶ → IV → iv 或 V → I",source:classicalSource,
      explanation:"主和弦延长后抬高低音。下属和弦可借用同主音小调的色彩，再回到主音。",
      variants:variants([["plagal","小下属回落"],["suspend","挂留后解决"]])},
    {id:"dreamPedal",name:"主音踏板与借用和弦",formula:"Imaj9 → IVmaj7/I → ♭VIIadd9 → iv/I 或 I6/9",source:modalSource,
      explanation:"前两小节保留主音低音；降七级把色彩推远，再从小下属悬回主音，或落在六九和弦。",
      variants:variants([["hover","小下属悬停"],["settle","回到六九和弦"]])},
    {id:"memphisLoop",name:"孟菲斯小调短循环",formula:"i → ♭VI 或 ♭II，两小节回环",source:modalSource,
      explanation:"小主和弦占据大半个循环，句尾短暂移向降六级或降二级。相同的两小节重复一次，给鼓与铃音留下应答空间。",
      variants:variants([["sixth","降六级回落"],["neighbor","半音邻接"]])},
    {id:"classical",name:"古典功能句",mood:"安定、收束",formula:"I → (vi) → IV 或 ii⁶ → V(7) → I 或 vi",
      explanation:"从主功能出发，在属和弦前安放前属。终止方式决定最后落在主和弦还是下中音和弦。",source:classicalSource,
      variants:variants([["authentic","落回主和弦"],["deceptive","转向 vi"]])},
    {id:"axis",name:"流行四和弦",mood:"明亮、开阔",formula:"I → V → vi → IV，循环或轮换起点",
      explanation:"四个和弦按同一顺序循环。从不同位置进入，再尝试用转位连接低音或在三和弦上加九音。",source:popSource,
      variants:variants([["tonic","从主和弦进入"],["relative","从关系小和弦进入"]])},
    {id:"doowop",name:"Doo-wop 循环",mood:"温暖、怀旧",formula:"I → vi → IV 或 ii → V",
      explanation:"第三个位置可在两个前属和弦之间替换。在属和弦上先挂四再还原三音，可以延迟返回主音。",source:popSource,
      variants:variants([["loop","停在属和弦以循环"],["close","加主和弦收尾"]])},
    {id:"jazz",name:"爵士二五一",mood:"圆润、松弛",formula:"ii7 → V7 → Imaj7 ／ iiø7 → V7 → i7",
      explanation:"按下行五度连接根音。大调可用九音添色，小调可在属和弦加降九音。允许在句首加入一小节引向二级。",source:jazzSource,
      variants:variants([["major","大调落点"],["minor","小调落点"]])},
    {id:"lament",name:"小调下行低音",mood:"感伤、蓄势",formula:"i → ♭VII → ♭VI → v 或 V(7)",
      explanation:"低音依次下行到第五级。小属保留自然小调的七级音，大属引入导音，为下一轮回到主音积聚张力。",source:source("Classical Schemas (in a Pop Context)","classical-schemas"),
      variants:variants([["leading","大属与导音"],["natural","自然小调小属"]])},
    {id:"dorian",name:"多利亚往返",mood:"沉静、透亮",formula:"i ↔ IV，四级可加小七音",
      explanation:"保留小主和弦与大下属和弦的对比。IV 的大三音呈现多利亚的大六度，可拉长主和弦来比较这个色彩音。",source:modalSource,
      variants:variants([["loop","落在 IV 以循环"],["close","回到小主和弦"]])},
    {id:"mixolydian",name:"混合利底亚摇滚",mood:"舒展、洒脱",formula:"I ↔ ♭VII ／ ♭VII → IV → I",
      explanation:"用降七级大三和弦引出调式色彩。双重变格进行经 IV 回到 I，双和弦往返则保留悬浮感。",source:modalSource,
      variants:variants([["plagal","双重变格返回"],["shuttle","两和弦往返"]])},
    {id:"blues",name:"十二小节布鲁斯",mood:"粗粝、有弹性",formula:"I7 区四小节 → IV7、I7 各两小节 → V7、IV7、I7、句尾",
      explanation:"每四拍一小节，保留第 5、9 小节的换根位置。第二小节可提早到 IV7，最后一小节决定收束或接回开头。",source:source("Blues Harmony","blues-harmony"),
      variants:variants([["turn","用 V7 引回下一轮"],["close","在 I7 收束"]])}
  ];

  // Roots are measured against the parallel major scale, including minor-mode labels.
  const letters = "CDEFGAB", natural = [0,2,4,5,7,9,11];
  const numbers = ["I","II","III","IV","V","VI","VII"];
  const chordIds = new Map(window.ChordCatalog.types.map(t => [t.suffix,t.id]));
  function rootAt(key,degree,alteration) {
    const tonic = letters.indexOf(key[0]);
    let accidental = key.slice(1).split("").reduce((n,a)=>n+(a==="♯"?1:-1),0);
    const target = tonic+degree-1;
    const offset = natural[tonic]+accidental+natural[degree-1]+alteration-natural[target%7]-12*Math.floor(target/7);
    return letters[target%7]+(offset>=0?"♯":"♭").repeat(Math.abs(offset));
  }
  const random=MusicRandom.create;

  function generate({style=styles[0].id,key="C",variant,seed=0}={}, fourBars=false) {
    const model = styles.find(s => s.id===style);
    if (!model || !window.ChordCatalog.keys.includes(key)) throw new Error("请选择目录中的风格与主音。");
    variant = model.variants.some(v=>v.id===variant) ? variant : model.variants[0].id;
    const rng = random(seed);
    const chance = (prob=.5) => Number(seed)!==0 && rng()<prob;
    const steps = [], details = [];
    function emit(degree,suffix="",beats=4,{flat=false,inv=0,label}={}) {
      const root = rootAt(key,degree,flat?-1:0);
      let roman = numbers[degree-1], quality = suffix;
      if (suffix==="m" || (suffix.startsWith("m") && !suffix.startsWith("maj"))) {
        roman=roman.toLowerCase();quality=suffix.slice(1);
      }
      if (suffix==="m7♭5") quality="ø7";
      if (inv===1 && suffix==="") quality="⁶";
      if (inv===1 && suffix==="m") quality="⁶";
      steps.push({root,type:chordIds.get(suffix),inversion:inv,beats,roman:label || ((flat?"♭":"")+roman+quality)});
    }
    function dominant(beats=4) {
      if(chance(.5)) {
        emit(5,"7sus4",beats/2);emit(5,"7",beats/2);
        details.push("属和弦上的挂四音在同一小节内解决。");
      } else emit(5,chance(.55)?"7":"",beats);
    }

    switch(style) {
      case "dreamPedal":
        emit(1,chance(.4)?"maj7":"maj9");
        emit(4,"maj7",4,{inv:2,label:"IVmaj7/I"});
        emit(7,chance(.4)?"":"add9",4,{flat:true});
        if(variant==="hover")emit(4,"m",4,{inv:2,label:"iv/I"});else emit(1,"6/9");
        break;
      case "memphisLoop": {
        const rootQuality=chance(.35)?"m7":"m",neighbor=variant==="neighbor"?2:6;
        const color=chance(.3)?"add9":"",hold=chance(.4)?7:6;
        for(let repeat=0;repeat<2;repeat++){
          emit(1,rootQuality,hold);emit(neighbor,color,8-hold,{flat:true});
        }
        break;
      }
      case "popDescent":
        emit(1,chance()?"add9":"",2);emit(5,"",2,{inv:1});emit(6,chance()?"m7":"m",2);
        emit(3,"m",2,{inv:1});emit(4,chance()?"maj7":"add9",2);emit(1,"",2,{inv:1});
        emit(2,chance()?"m7":"m",2);
        if(variant==="resolve"){emit(5,"7",1);emit(1,"",1)}else dominant(2);
        break;
      case "soulTurn": {
        emit(1,chance()?"maj9":"6/9",4);emit(3,"m7",2);
        const applied=chance()?"9":"7";
        emit(6,applied,2,{label:"V"+applied+"/ii"});
        emit(2,chance()?"m9":"m7",4);
        if(variant==="home"){emit(5,"13",2);emit(1,"maj7",2)}else emit(5,chance()?"13":"9",4);
        break;
      }
      case "minorNarrative":
        emit(1,chance()?"m(add9)":"m",4);emit(6,chance()?"maj7":"",4,{flat:true});
        emit(4,"m",2,{inv:1});emit(2,"m7♭5",2);
        if(variant==="home"){emit(5,"7",2);emit(1,"m",2)}else dominant();
        break;
      case "plagalSong":
        emit(1,chance()?"add9":"",4);emit(1,"",4,{inv:1});emit(4,chance()?"maj7":"add9",4);
        if(variant==="plagal")emit(4,chance()?"m6":"m",2);else dominant(2);
        emit(1,chance()?"add9":"",2);
        break;
      case "classical": {
        if (chance()) { emit(1,"",2);emit(6,"m",2);details.push("vi 把主功能区延长到前属之前。"); }
        else emit(1);
        if (chance()) emit(2,"m",4,{inv:1}); else emit(4);
        emit(5,chance(.65)?"7":"");
        if (variant==="deceptive") {emit(6,"m");details.push("属和弦转向 vi，暂缓回到主音。");}
        else {emit(1);details.push("属和弦解决到主和弦。");}
        break;
      }
      case "axis": {
        const first=variant==="relative"?2:0;
        for(let i=0;i<4;i++) {
          const degree=[1,5,6,4][(i+first)%4];
          if (degree===5 && chance()) {emit(5,"",4,{inv:1});details.push("V 的三音作低音，连接一级和六级。");}
          else if (degree===1 || degree===4) emit(degree,chance(.4)?"add9":"");
          else emit(degree,degree===6?"m":"");
        }
        details.push(variant==="relative"?"从 vi 进入同一循环。":"从 I 进入四和弦循环。");
        break;
      }
      case "doowop":
        const openingBeats=fourBars && variant==="close" ? 2 : 4;
        emit(1,chance()?"6":"",openingBeats);emit(6,"m",openingBeats);
        if (chance()) {emit(2,"m");details.push("第三个位置以 ii 替代 IV，继续充当前属。");}
        else emit(4);
        dominant();
        if(variant==="close")emit(1);
        break;
      case "jazz": {
        const minor=variant==="minor";
        const introduction=chance(.5);
        if(introduction) {
          emit(1,minor?"m7":"maj7",2);
          if (minor) {
            emit(4,"m7",2);
            details.push("先加一小节小主和弦与 iv7，从 iv7 的三个共同音连接 iiø7。");
          } else {
            emit(6,"7",2,{label:"V7/ii"});
            details.push("先加一小节主和弦与指向二级的副属七。");
          }
        }
        const approachBeats=fourBars ? 4 : 2;
        const tonicBeats=fourBars && !introduction ? 8 : 4;
        emit(2,minor?"m7♭5":chance()?"m9":"m7",approachBeats);
        emit(5,minor&&chance(.65)?"7♭9":chance()?"9":"7",approachBeats);
        emit(1,minor?(chance()?"m6":"m7"):(chance()?"maj9":"maj7"),tonicBeats);
        details.push("二级和属和弦各占"+approachBeats+"拍，主和弦保持"+tonicBeats+"拍。");
        break;
      }
      case "lament": {
        emit(1,chance(.4)?"m(add9)":"m");
        const shortened = chance();
        emit(7,"",shortened?2:4,{flat:true});
        emit(6,"",shortened?2:4,{flat:true});
        if (variant==="natural")emit(5,chance()?"m7":"m",shortened?8:4);
        else dominant(shortened?8:4);
        details.push(shortened?"中间两个低音各占两拍，让末尾的属音延长到八拍。":"四个根音各占一小节。");
        break;
      }
      case "dorian": {
        const early=chance();
        for(let i=0;i<2;i++) {
          const factor = fourBars && variant==="close" && i===1 ? .5 : 1;
          emit(1,chance()?"m7":"m",(early?6:4)*factor);
          emit(4,chance()?"7":"",(early?2:4)*factor);
        }
        if(variant==="close")emit(1,"m");
        details.push(early?"小主和弦与 IV 的时长按三比一分配。":"两个和弦用相等时值往返。");
        break;
      }
      case "mixolydian": {
        if(variant==="shuttle") {
          const early=chance();for(let i=0;i<2;i++) {
            emit(1,chance()?"add9":"",early?6:4);emit(7,"",early?2:4,{flat:true});
          }
          details.push("I 和 ♭VII 交替两次。");
        } else {
          emit(1,chance()?"add9":"");emit(7,"",4,{flat:true});emit(4,chance()?"add9":"");
          if(chance()){emit(1,"sus4",2);emit(1,"",2);details.push("收尾在主音上做挂四到三音的解决。");}
          else emit(1);
        }
        break;
      }
      case "blues": {
        const quick=chance(), ninth=chance();
        const bars=[1,quick?4:1,1,1,4,4,1,1,5,4,1,variant==="turn"?5:1];
        bars.forEach((d,i) => emit(d,ninth && [4,5].includes(d) && i>3 ? "9":"7"));
        details.push(quick?"第 2 小节先到 IV7，第 3 小节即返回 I7。":"前四小节保持主和弦。");
        if(ninth)details.push("后两乐句的下属与属和弦加入九音。");
        break;
      }
    }
    return {style,key,variant,seed,steps,formula:steps.map(s=>s.roman).join(" → "),
      explanation:details.join("") || model.explanation};
  }
  function harmonicKey(steps) {
    return steps.map(({root,type,inversion}) => root+":"+type+":"+inversion).join("|");
  }

  // One local rewrite per candidate leaves the structural chords and cadence intact.
  function elaborate(phrase, rng) {
    if (rng()>.42) return;
    const {steps,style,key}=phrase;
    let index=-1, suffix, roman, comment;
    switch(style) {
      case "classical":
        index=steps.findIndex(s=>s.roman==="IV");
        if(index<0)return;
        steps.splice(index,1,{...steps[index],beats:2},
          {root:rootAt(key,2,0),type:chordIds.get("m"),inversion:1,beats:2,roman:"ii⁶"});
        phrase.explanation+="前属小节分作 IV、ii⁶，低音保持第四级。";
        return;
      case "axis":
      case "doowop":
        index=steps.findIndex(s=>s.roman==="vi");
        suffix="m7";roman="vi7";comment="六级加入七音，带往下一个和弦。";
        break;
      case "jazz":
        if(phrase.variant==="major") {
          index=steps.length-1;
          suffix="6/9";roman="I6/9";comment="主和弦用六音与九音收尾，保留二五一的落点。";
        } else {
          index=steps.length-1;suffix="m6/9";roman="i6/9";comment="小主和弦以六音和九音收尾。";
        }
        break;
      case "lament":
        index=steps.findIndex(s=>s.roman==="♭VI");
        suffix="maj7";roman="♭VImaj7";comment="降六级加入大七音，保留下行低音。";
        break;
      case "dorian":
        index=steps.findIndex(s=>s.root===key);
        suffix="m9";roman="i9";comment="句首小主和弦加入九音。";
        break;
      case "mixolydian":
        index=steps.findIndex(s=>s.roman==="♭VII");
        suffix="add9";roman="♭VIIadd9";comment="降七级加入九音。";
        break;
      case "blues":
        index=rng()<.5?2:6;
        suffix="9";roman="I9";comment="第 "+(index+1)+" 小节在主属七上加入九音。";
        break;
    }
    if(index<0)return;
    steps[index]={...steps[index],type:chordIds.get(suffix),roman};
    phrase.explanation+=comment;
  }

  // Estimate the density of extra color relative to the selected idiom. A
  // basic blues I7 or jazz ii7 carries less weight than an altered dominant.
  function colorDensity(phrase) {
    let weighted=0, beats=0;
    const suffixAt=t=>window.ChordCatalog.types[t].suffix;
    for (const step of phrase.steps) {
      const suffix=suffixAt(step.type);
      let color=["","m"].includes(suffix) ? 0 : .36;
      if(phrase.style==="blues" && suffix==="7")color=.12;
      if(phrase.style==="jazz" && ["m7","7","maj7","m7♭5"].includes(suffix))color=.18;
      if(/9|sus|13/.test(suffix))color=.74;
      if(/7♭9|maj7\)/.test(suffix))color=1;
      if(step.roman==="V7/ii")color=.86;
      weighted+=(color+.12*Number(step.inversion>0))*step.beats;
      beats+=step.beats;
    }
    return weighted/beats;
  }

  function stream({style=styles[0].id,key="C",variant,seed=0}={},saved) {
    const options={style,key,variant};
    const rng=random(saved?.random??seed);
    const fullTurn=2*Math.PI;
    // π 的周期控制整句色彩密度；按 e 的负代价指数给候选进行加权。
    let phase=saved?.phase??fullTurn*rng(), previousDensity=saved?.previousDensity??.32;
    const recent=saved?.recent??[];
    function nextPhrase(risk=.35) {
      // A bounded 18-phrase wave changes the preference for simple or colorful
      // harmonies slowly. A busy previous phrase lowers the next density target.
      const target=.14+.5*risk+(.09+.26*risk)*Math.sin(phase)-.30*(previousDensity-.32);
      const candidates=new Map();
      function offer(phrase) {
        const signature=harmonicKey(phrase.steps);
        if(signature===recent[0] || candidates.has(signature))return;
        const density=colorDensity(phrase);
        const age=recent.indexOf(signature);
        const recencyCost=age<0 ? 0 : 1.8/(age+1);
        const densityCost=10*(density-target)**2;
        const crowdingCost=4*Math.max(0,previousDensity+density-.86);
        const weight=Math.exp(-densityCost-recencyCost-crowdingCost);
        candidates.set(signature,{signature,density,phrase,weight});
      }
      for(let attempt=0;attempt<7;attempt++) {
        const proposal=generate({...options,seed:Math.floor(rng()*4294967296)},true);
        elaborate(proposal,rng);
        offer(proposal);
      }
      // Even a run of identical proposals must not repeat the previous harmony.
      // Each idiom has at least two distinct basic realizations in seeds 0..31.
      for(let fallback=0;candidates.size===0 && fallback<32;fallback++) {
        offer(generate({...options,seed:fallback},true));
      }
      const pool=[...candidates.values()];
      let ticket=rng()*pool.reduce((sum,item)=>sum+item.weight,0);
      const chosen=pool.find(item=>(ticket-=item.weight)<=0) || pool[pool.length-1];
      recent.unshift(chosen.signature);
      if(recent.length>4)recent.pop();
      previousDensity=chosen.density;
      phase=(phase+fullTurn/18)%fullTurn;
      chosen.phrase.formula=chosen.phrase.steps.map(s=>s.roman).join(" → ");
      return chosen.phrase;
    }
    nextPhrase.snapshot=()=>({random:rng.snapshot(),phase,previousDensity,recent});
    return nextPhrase;
  }
  function pitchClass(name){
    return (({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[name[0]]+
      [...name.slice(1)].reduce((a,c)=>a+(c==='♯'?1:c==='♭'?-1:0),0))%12+12)%12;
  }
  function resolve(s) {
    const chord=window.ChordCatalog.resolve({kind:'chord',key:s.root,type:s.type,inversion:s.inversion});
    return s.sourceSymbol ? {...chord,symbol:s.sourceSymbol} : chord;
  }
  // Plan octave placement across the phrase so a locally convenient low
  // note does not force an octave jump on the next chord. E2 is guitar low E.
  function bassLine(chords,initialBass) {
    let prior=[{note:initialBass??49,cost:0}];
    for(const chord of chords){
      const pc=chord.notes[0].midi%12, next=[];
      for(let note=40+(pc-40%12+12)%12;note<=64;note+=12){
        let best;
        for(const from of prior){
          const cost=from.cost+(note-from.note)**2+.09*(note-51)**2;
          if(!best || cost<best.cost)best={note,cost,from};
        }
        next.push(best);
      }
      prior=next;
    }
    let end=prior.reduce((a,b)=>a.cost<=b.cost?a:b);
    const result=new Array(chords.length);
    for(let i=result.length-1;i>=0;i--){result[i]=end.note;end=end.from}
    return result;
  }
  // 声部连接参考 Huron, Tone and Voice (2001)：
  // https://www.musanim.com/articles/Huron.ToneAndVoice.2001.pdf
  // 先选择连续的低音，再用动态规划比较整句的排列。共同音、近距离和音区
  // 分离的代价是程序的启发式权重。带有实际四声部的乐谱直接使用谱面。
  function candidates(chord,bass) {
    const upper=chord.notes.slice(1).map(n=>n.midi%12);
    if(!upper.length)return [[bass]];
    const low=bass+(upper.length>4?3:5), choices=[];
    for(const start of new Set(upper)){
      const first=low+(start-low%12+12)%12;
      for(const floor of [first,first+12]){
        const pitches=upper.map(pc=>floor+(pc-floor%12+12)%12).sort((a,b)=>a-b);
        if(pitches.at(-1)<=83)choices.push([bass,...pitches]);
      }
    }
    return choices.length?choices:[[bass,...upper.map(pc=>low+(pc-low%12+12)%12).sort((a,b)=>a-b)]];
  }
  function connection(from,to){
    let cost=0;
    for(let i=1;i<to.length;i++){
      const pitch=to[i], register=57+4*(i-1);
      const prior=from?.[Math.min(i,from.length-1)]??register;
      cost+=Math.abs(pitch-prior)+.28*Math.abs(pitch-register);
      if(pitch<64&&pitch-to[i-1]<=2)cost+=7;
      if(from?.includes(pitch))cost-=1.5;
    }
    return cost;
  }
  function voicings(steps,previous){
    if(!steps.length)return [];
    const written=steps.map(s=>s.pitches?.length&&s.names?.length===s.pitches.length?
      s.pitches.map((midi,i)=>({midi,name:s.names[i]})).sort((a,b)=>a.midi-b.midi):null);
    if(written.every(Boolean))return written;
    const chords=steps.map(resolve), bass=bassLine(chords,previous?.[0]);
    let paths=[{pitches:previous,cost:0}];
    for(const [i,chord] of chords.entries()){
      const options=written[i]?[written[i].map(n=>n.midi)]:candidates(chord,bass[i]);
      paths=options.map(pitches=>{
        let cost=Infinity, parent;
        for(const p of paths){
          const trial=p.cost+connection(p.pitches,pitches);
          if(trial<cost){cost=trial;parent=p}
        }
        return {pitches,cost,parent};
      });
    }
    let best=paths.reduce((a,b)=>a.cost<=b.cost?a:b);
    const result=new Array(steps.length);
    for(let i=steps.length-1;i>=0;i--){
      result[i]=written[i]??best.pitches.map(midi=>({midi,name:chords[i].notes.find(n=>n.midi%12===midi%12).name}));
      best=best.parent;
    }
    return result;
  }

  // 三音和七音区分性质并连接二五一。六和弦取六音，挂留和弦保留挂音。
  // https://online.berklee.edu/takenote/basic-piano-voicing-techniques/
  function guideVoicing(step,voiced){
    const tones=ChordCatalog.types[step.type].tones, root=pitchClass(step.root);
    const third=tones.find(([d])=>d===3)??tones.find(([d])=>d===4||d===2);
    const color=tones.find(([d])=>d===7)??tones.find(([d])=>d===6)??tones.find(([d])=>d===5);
    const pcs=[third,color].filter(Boolean).map(([,s])=>(root+s)%12);
    const chosen=voiced.slice(1).filter(n=>pcs.includes(n%12));
    return [voiced[0],...(chosen.length?chosen:voiced.slice(-1))];
  }

  // 临时把二级当成小调的主和弦，如 C 大调的 Eø7–A7–Dm7。
  // 保留小节长度，以较快的局部和声节奏明确目标。来源见 jazzSource。
  function appliedTurn(steps,key){
    const target=steps.findIndex(s=>s.root===rootAt(key,2,0)&&s.roman.startsWith('ii'));
    if(target<0)return steps;
    const hasDominant=steps[target-1]?.roman==='V7/ii';
    const i=hasDominant?target-1:target, span=steps[i].beats;
    const lead=hasDominant?span/2:span/4;
    const turn=[
      {root:rootAt(key,3,0),type:chordIds.get('m7♭5'),inversion:0,beats:lead,roman:'iiø7/ii'},
      {root:rootAt(key,6,0),type:chordIds.get('7'),inversion:0,beats:lead,roman:'V7/ii'}
    ];
    if(!hasDominant)turn.push({...steps[i],beats:span-2*lead});
    return [...steps.slice(0,i),...turn,...steps.slice(i+1)];
  }

  // 返回至多一乐句，每次完整读完当前进行或 BWV 后才开始下一首。
  function createProgressions(home,seed,work,loopWork=false,saved={}){
    const rng=random(saved.random??seed), choose=items=>items[Math.floor(rng()*items.length)];
    const flows=new Map(), bach=home.id==='bach';
    let {source=[],key=home.key,meter=home.meter,model=home.models[0],variant,modelRuns=0,beatOffset=0,workIndex=0}=saved;
    let preset=saved.preset&&BachWorks.presets.find(p=>p.id===saved.preset);
    for(const [id,memory] of saved.flows??[]){
      const [style,variant]=id.split('/');
      flows.set(id,stream({style,key,variant},memory));
    }
    if(bach&&saved.random===undefined){
      const requested=BachWorks.presets.findIndex(p=>p.id===work);
      workIndex=requested<0?Math.floor(rng()*BachWorks.presets.length):requested;
    }
    function nextWork(){
      preset=BachWorks.presets[workIndex];
      if(!loopWork||work!==preset.id)workIndex=(workIndex+1)%BachWorks.presets.length;
      key=preset.key;meter=parseInt(preset.meter,10);
      source=BachWorks.generate(preset.id,key);
      let pickup=0;
      for(const step of source){if(step.bar!==0)break;pickup+=step.beats}
      beatOffset=(meter-pickup%meter)%meter;
    }
    function nextProgression(form,previous){
      const role=form.stage.id,risk=form.risk??.35;
      const homeModel=home.models[0], contrast=[...new Set(home.models)].filter(m=>m!==homeModel);
      let next=model;
      if(role==='intro'||role==='recap'&&(form.part===0||form.ending))next=homeModel;
      else if(contrast.length&&((['answer','development'].includes(role)&&rng()<.25+.75*risk)||modelRuns>=Math.round(6-4*risk))){
        const others=contrast.filter(m=>m!==model);
        next=others.length?choose(others):homeModel;
      }else if(role==='theme'||role==='space')next=homeModel;
      modelRuns=next===model?modelRuns+1:1;model=next;
      const variants=styles.find(s=>s.id===model).variants;
      variant=role==='intro'?variants[0].id:choose(variants).id;
      if(role==='recap'&&form.ending){
        const closure={classical:'authentic',doowop:'close',dorian:'close',blues:'close',mixolydian:'plagal'};
        variant=closure[model]??variant;
      }
      const id=model+'/'+variant;
      if(!flows.has(id))flows.set(id,stream({style:model,key,variant,seed:Math.floor(rng()*4294967296)}));
      const draw=flows.get(id);
      let phrase=draw(risk);
      if(previous&&(role==='answer'||modelRuns===1)&&rng()>.7*risk){
        const pcs=new Set(previous.map(p=>p%12));
        const shared=p=>resolve(p.steps[0]).notes.filter(n=>pcs.has(n.midi%12)).length;
        for(let i=0;i<2&&shared(phrase)<2;i++){const alt=draw(risk);if(shared(alt)>shared(phrase))phrase=alt}
      }
      const vary=model==='jazz'&&variant==='major'&&['theme','answer','development'].includes(role)&&rng()<.12+.8*risk;
      const steps=vary?appliedTurn(phrase.steps,key):phrase.steps;
      source=steps.map(s=>({...s,beats:s.beats*meter/4}));
    }
    const advance=(form,previous)=>{
      if(!source.length){if(bach)nextWork();else nextProgression(form,previous)}
      let count=0,beats=0;
      while(count<source.length&&beats<meter*4-1e-6)beats+=source[count++].beats;
      const steps=source.splice(0,count), start=beatOffset;
      beatOffset=(beatOffset+beats)%meter;
      const mode=preset?.modeName?.includes('多利亚')?'dorian':preset?.mode??
        (['lament','minorNarrative','memphisLoop'].includes(model)||model==='jazz'&&variant==='minor'?'minor':model);
      return {steps,key,meter,mode,beatOffset:start,progression:preset?.name??styles.find(s=>s.id===model).name};
    };
    advance.snapshot=()=>({random:rng.snapshot(),source,key,meter,model,variant,modelRuns,
      preset:preset?.id,beatOffset,workIndex,flows:Array.from(flows,([id,draw])=>[id,draw.snapshot()])});
    return advance;
  }
  window.HarmonyLab = {styles,generate,stream,random,resolve,voicings,pitchClass,guideVoicing,createProgressions,usage:"级数根音按同主音大调计量，♭VI 表示降六级。四拍为一小节。听感标签供选材，具体感受随速度、节奏和配器而变。教材链接说明基础骨架，配色、转位和节奏变化是本页的练习规则。"};
})();
