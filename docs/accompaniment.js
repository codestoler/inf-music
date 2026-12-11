// 和声织体。曲风给出节奏语汇，实际音色决定演奏动作；每个乐段沿用同一组动机。
// 钢琴分解织体：https://openbooks.library.baylor.edu/pianobasics/chapter/accompaniment-styles-broken-chord-alberti-bass-and-waltz-bass/
// 竖琴分解与轮拨：https://philharmonia.co.uk/resources/instruments/harp/
// 吉格的复拍分组：https://www.irishtune.info/rhythm/ 。这里把三分律动适配到总谱的拍号。
(() => {
  'use strict';
  const labels={harmony:'键盘和声',strings:'弦乐和声',winds:'管乐和声'};
  const isHarmony=role=>Object.hasOwn(labels,role);
  function instrument(sound){
    const program=Number(/^sf-\d+-(\d+)$/.exec(sound)?.[1]);
    if(sound==='harp'||program===46)return 'harp';
    if(program===45)return 'pizz';
    if(program===15)return 'picked'; // 扬琴类击弦，与钢琴的分手织体分开
    if(program===62||program===63)return 'wind';
    if(program===38||program===39)return 'keys'; // 合成贝司
    const family=EnsembleRegisters.instrument(sound).family;
    return ({guitar:'guitar',bow:'bow',pluck:'picked',bass:'picked',wind:'wind'})[family]??'keys';
  }
  function role(sound){
    const player=instrument(sound);
    return player==='keys'?'harmony':player==='wind'?'winds':'strings';
  }
  const defaults={harmony:'piano',strings:'nylon',winds:'horn'};
  function substitute(sound){
    return ({guitar:'nylon',harp:'harp',picked:'nylon',pizz:'cello',bow:'cello',wind:'horn',keys:'piano'})[instrument(sound)];
  }
  const categories={
    dream:'dream',
    chamber:'sonata',waltz:'waltz',ballade:'romantic',nocturne:'romantic',
    folk:'folk',country:'folk',jaychou:'mandopop',bossa:'latin',reggae:'offbeat',ambient:'space',film:'space',
    cool:'jazz',swing:'jazz',bebop:'jazz',blues:'blues',slowblues:'blues',funk:'pocket',memphis:'memphis',
    rnb:'pocket',neosoul:'pocket',davidtao:'pocket',boombap:'pocket',lofi:'pocket',rock:'rock',indie:'rock'
  };
  // Each pool is ordered from a characteristic opening to more mobile variations.
  // “grid” retains the selected style's original comping (including jazz guide tones).
  const pools={
    keys:{dream:'grid grid widePiano',pop:'grid widePiano popRipple',memphis:'grid',sonata:'albertiBass octaveBass sonataAnswer tripletPiano',
      romantic:'widePiano tripletPiano sonataAnswer',waltz:'waltzBass widePiano sonataAnswer',
      folk:'jigKeys silkOrnaments popRipple',mandopop:'grid silkOrnaments widePiano',latin:'grid tresilloKeys popRipple',jazz:'grid jazzComp',
      blues:'jazzComp tripletPiano grid',offbeat:'grid popRipple',pocket:'grid popRipple tresilloKeys',
      rock:'grid octaveBass popRipple',space:'widePiano grid'},
    guitar:{dream:'slowBrush fingerpick',pop:'popStrum fingerpick boomChick',memphis:'doubleChop muted16',sonata:'fingerpick jigPick',romantic:'fingerpick slowBrush',
      waltz:'boomChick slowBrush fingerpick',folk:'folkStrum jigPick boomChick fingerpick',mandopop:'fingerpick silkOrnaments popStrum',latin:'bossaPick tresilloStrum',
      offbeat:'skank doubleChop',jazz:'swingBrush fingerpick',blues:'shufflePick swingBrush',pocket:'muted16 doubleChop',
      rock:'rockStrum popStrum muted16',space:'slowBrush fingerpick'},
    harp:{pop:'rolledHarp harpArch harpHands',folk:'harpDance silkOrnaments harpArch',mandopop:'silkOrnaments harpHands',latin:'harpHands harpDance',
      romantic:'harpArch rolledHarp harpHands',space:'rolledHarp harpArch'},
    picked:{pop:'fingerpick harpHands',folk:'jigPick silkOrnaments fingerpick',mandopop:'silkOrnaments fingerpick',latin:'bossaPick harpHands'},
    pizz:{pop:'pizzBass pizzOff',folk:'pizzOff pizzBass',pocket:'pizzOff pizzBass'},
    bow:{dream:'longBow',pop:'longBow bowPulse spiccato',memphis:'longBow bowPulse',sonata:'detache longBow tremolo',folk:'fiddleDance detache spiccato',
      latin:'bowPulse spiccato',waltz:'detache longBow fiddleDance',romantic:'longBow tremolo detache',
      rock:'bowPulse tremolo',pocket:'spiccato bowPulse',space:'longBow tremolo'},
    wind:{pop:'windChoir windReply hornHits',memphis:'windReply windChoir',sonata:'windRelay windChoir windReply',folk:'windDance windRelay',
      latin:'hornHits windDance',romantic:'windChoir windRelay',jazz:'windReply hornHits windChoir',
      blues:'windReply hornHits',pocket:'hornHits windReply',rock:'hornHits windChoir',space:'windChoir windRelay'}
  };
  const names={
    score:'圣咏四声部',albertiBass:'阿尔贝蒂低音',octaveBass:'交替八度低音',sonataAnswer:'双手分句应答',silkOrnaments:'丝竹式加花分解',
    tripletPiano:'三连音分解',widePiano:'跨八度波形琶音',waltzBass:'低音与弱拍和弦',jigKeys:'吉格式三连分解',
    popRipple:'流行切分分解',tresilloKeys:'3+3+2 键盘重音',jazzComp:'摇摆导音和弦',
    popStrum:'流行空拍扫弦',folkStrum:'民谣下上扫',fingerpick:'拇指交替指弹',boomChick:'交替低音与短扫',
    slowBrush:'缓扫延音',bossaPick:'波萨拇指与反拍',tresilloStrum:'3+3+2 重音扫弦',jigPick:'吉格式三连拨弦',
    skank:'雷鬼反拍短扫',doubleChop:'双击闷扫',muted16:'十六分闷切',rockStrum:'八分推动扫弦',
    swingBrush:'摇摆轻扫',shufflePick:'洗牌长短拨弦',rolledHarp:'竖琴滚奏',harpArch:'竖琴上下行琶音',
    harpHands:'竖琴双手交替',harpDance:'竖琴三连舞步',pizzBass:'拨弦低音跳进',pizzOff:'反拍拨弦',
    longBow:'共同音长弓',bowPulse:'切分短弓',spiccato:'跳弓',detache:'交替分弓',tremolo:'定量震弓',
    fiddleDance:'民间舞步分弓',windChoir:'分部和声与换气',windRelay:'高低管交接',windReply:'切分短答',
    windDance:'舞步吐音',hornHits:'铜管式切分齐奏'
  };
  function select(sound,profile,frame,pattern,risk,seed,index,support){
    const player=instrument(sound),category=categories[profile.id]??'pop';
    if(!support&&frame.steps[0].pitches)return 'score';
    const set=pools[player], pool=(set[category]??set.pop).split(' ').filter(id=>frame.meter===4||!id.startsWith('tresillo'));
    if(frame.stage.id==='space')return ({bow:'longBow',wind:'windChoir',guitar:'fingerpick',harp:'rolledHarp'})[player]??pool[0];
    if(frame.stage.id==='intro')return pool[0];
    let salt=seed^Math.imul(index+1,2654435761)^Math.imul(frame.number-frame.part+1,1597334677);
    for(const c of pattern)salt=Math.imul(salt^c.charCodeAt(0),16777619);
    const rng=MusicRandom.create(salt);
    const variety=.32+.34*frame.stage.energy+.31*risk;
    return rng()<variety?pool[Math.floor(rng()*pool.length)]:pool[0];
  }

  // Entries contain a beat offset, a pitch group, a gate in beats and an articulation.
  // Brush direction follows the right hand, even when a downbeat is deliberately silent.
  function bar(id,meter,bpm,varied){
    const result=[];
    function add(at,pitch,gate,gesture='plain',gain){
      if(at<meter)result.push({at,pitch,gate,gesture,gain:gain??(at===0?.85:at%1===0?.74:.64)});
    }
    function grid(perBeat,sequence,gate,gesture){
      for(let i=0;i<meter*perBeat;i++)add(i/perBeat,sequence[i%sequence.length],gate,gesture);
    }
    function beats(offsets,seq,gate,gesture){
      offsets.forEach((at,i)=>add(at,seq[i%seq.length],gate,gesture));
    }
    const swing=HarmonyRhythm.swingFraction(bpm);
    switch(id){
      case 'albertiBass':grid(2,['bass','top','mid','top'],.54);break;
      case 'octaveBass':
        grid(2,['bass','oct'],.45);beats([0,2],['upper'],1.36);break;
      case 'sonataAnswer':
        beats([0,.5,1],['bass','mid','top'],.48);beats([1.5,2.5,3],['upper','mid','upper'],.62);break;
      case 'tripletPiano':grid(3,['bass','mid','top','mid','top','high'],.39);break;
      case 'widePiano':case 'harpArch':
        grid(2,['bass','mid','top','high','crest','high','top','mid'],id==='harpArch'?1.44:.88);break;
      case 'waltzBass':
        add(0,'bass',1.5);for(let t=1;t<meter;t++)add(t,'upper',.69);break;
      case 'jigKeys':case 'jigPick':case 'harpDance':
        grid(3,['bass','mid','top','oct','top','mid'],id==='harpDance'?.79:.37);break;
      case 'silkOrnaments':
        // 取江南丝竹加花变奏的疏密关系，在偶数小节的同一骨架音之间嵌入轻拨。
        // https://www.ihchina.cn/project_details/12530/
        beats([0,1,2,3],['bass','mid','top','mid'],.83);
        if(varied){add(.5,'mid',.38,'plain',.55);add(1.5,'top',.25,'plain',.62);add(1.75,'mid',.2,'plain',.52)}
        break;
      case 'popRipple':
        beats([0,.75,1.5,2,2.75,3.5],['bass','mid','upper','bass','top','mid'],.79);break;
      case 'tresilloKeys':case 'tresilloStrum':
        [0,1.5,3].forEach((at,i)=>add(at,i===1?'upper':'all',i===2?.78:1.12,id==='tresilloStrum'?(i===1?'up':'down'):'plain',.81));break;
      case 'jazzComp':case 'swingBrush':
        add(0,'guide',.77,id==='swingBrush'?'down':'plain');
        add(1+swing,'guide',.47,id==='swingBrush'?'up':'plain');add(3,'guide',.58,id==='swingBrush'?'down':'plain');break;
      case 'folkStrum':case 'popStrum':
        beats(id==='folkStrum'?[0,1,3]:[0,2],['all'],.79,'down');
        beats(id==='folkStrum'?[1.5,2.5,3.5]:[.5,1.5,3.5],['upper'],.36,'up');
        if(varied&&meter===4)add(3.75,'upper',.16,'muteUp',.49);break;
      case 'boomChick':
        for(let t=0;t<meter;t++)add(t,t%2?'upper':t===0?'bass':'mid',t%2?.48:.8,t%2?'down':'plain');break;
      case 'slowBrush':add(0,'all',meter*.64,'down');add(meter-.5,'upper',.5,'up');break;
      case 'fingerpick':grid(2,['bass','mid','top','mid','fifth','mid','top','mid'],.78);break;
      case 'bossaPick':beats([0,2],['bass','fifth'],.84);beats([.5,1.5,2.75,3.5],['upper'],.44,'pluck');break;
      case 'shufflePick':
        for(let t=0;t<meter;t++){add(t,t%2?'pair':'bass',swing*.89);add(t+swing,'mid',(1-swing)*.82)}break;
      case 'rockStrum':
        for(let t=0;t<meter;t++){add(t,'all',.43,'down');add(t+.5,'upper',.28,t%2?'up':'muteUp')}break;
      case 'muted16':case 'doubleChop':case 'skank':
        for(let t=0;t<meter;t++){
          if(id==='muted16'&&t%2===0)add(t,'bass',.38);
          if(id!=='muted16'||t%2)add(t+.5,'upper',.23,'muteDown');
          if(id!=='skank'&&(id==='muted16'||t%2===0))add(t+.75,'upper',.15,'muteUp');
        }break;
      case 'rolledHarp':add(0,'all',meter*.83,'rollUp');add(meter-.75,'upper',.72,'rollDown');break;
      case 'harpHands':
        beats([0,.5,1.5,2,2.5,3.5],['bass','pair','high','fifth','upper','top'],1.05);break;
      case 'pizzBass':beats([0,1.5,2,3],['bass','top','mid','top'],.4,'pizz');break;
      case 'pizzOff':for(let t=0;t<meter;t++)add(t+.5,t%2?'mid':'top',.22,'pizz');break;
      case 'longBow':add(0,'pair',meter,'bow');break;
      case 'detache':grid(1,['mid','top','pair','mid'],.83,'detache');break;
      case 'bowPulse':beats([0,.75,1.5,2.5,3.5],['pair','mid','pair','top'],.51,'detache');break;
      case 'spiccato':grid(2,['mid','top','pair','top'],.23,'spiccato');break;
      case 'tremolo':{
        const perBeat=bpm>145?2:4;grid(perBeat,['pair'],.90/perBeat,'tremolo');break;
      }
      case 'fiddleDance':grid(3,['mid','top','mid','pair','mid','top'],.27,'detache');break;
      case 'windChoir':add(0,'windChord',meter-.25,'breath');break;
      case 'windRelay':
        add(0,'bass',1.22,'breath');add(1,'pair',1.29,'breath');add(meter-.75,'top',.52,'tongue');break;
      case 'windReply':
        beats([.5,1+swing,2.5],['mid','top','pair'],.55,'tongue');break;
      case 'hornHits':
        beats([0,1.5,2.75,3.5],['windChord','pair','windChord','pair'],.32,'tongue');break;
      case 'windDance':beats([0,2/3,1,2,2+2/3,3],['mid','top','pair'],.45,'tongue');break;
      default:throw new Error('未知和声奏法 '+id);
    }
    return result.sort((a,b)=>a.at-b.at);
  }
  function figure(id,frame,bpm){
    const {meter,part,stage}=frame;
    const base=bar(id,meter,bpm,false);
    const answer=stage.energy>.45?bar(id,meter,bpm,true):base;
    return ({voiced,step,cursor,end,hit})=>{
      const bass=voiced[0],top=voiced.at(-1),mid=voiced[Math.floor(voiced.length/2)];
      const guide=id==='jazzComp'||id==='swingBrush'?HarmonyLab.guideVoicing(step,voiced):null;
      const upper=voiced.slice(1);
      const pair=[...new Set([mid,top])];
      const high=bass+12*(Math.floor((top-bass)/12)+1);
      const groups={bass:[bass],top:[top],mid:[mid],oct:[bass+12],high:[high],crest:[mid+12*Math.ceil((high+1-mid)/12)],
        fifth:[voiced.find(n=>(n-bass)%12===7)??mid],pair,upper,all:voiced,guide,windChord:[...new Set([bass,mid,top])]};
      function emit(at,slot){
        const notes=groups[slot.pitch],roll=slot.gesture==='rollUp'||slot.gesture==='rollDown';
        const pitches=slot.gesture==='rollDown'?[...notes].reverse():notes;
        hit(at,pitches,slot.gate,slot.gain,roll?Math.min(.039,60/bpm*.062):0,slot.gesture);
      }
      // Keep held harmony aligned to chord changes, including a pickup or a mid-bar change.
      if(id==='longBow'||id==='windChoir'){
        const gap=id==='windChoir'?Math.min(.18,(end-cursor)*.13):0;
        for(let at=cursor;at<end-1e-7;at+=meter){
          const span=Math.min(meter,end-at);
          hit(at,groups[base[0].pitch],span-Math.min(gap,span*.15),base[0].gain,0,base[0].gesture);
        }
        return;
      }
      let sounded=false;
      for(let start=Math.floor(cursor/meter)*meter;start<end;start+=meter){
        const slots=(Math.floor(start/meter)+part)%2===0?base:answer;
        for(const slot of slots){
          const at=start+slot.at;
          if(at<cursor-1e-7||at>=end-1e-7)continue;
          emit(at,slot);sounded=true;
        }
      }
      if(!sounded)emit(cursor,base[0]);
    };
  }
  function render(id,frame,pattern,voices,bpm){
    const chosen=id==='score'?'block':pattern;
    const custom=id!=='score'&&id!=='grid';
    const events=HarmonyRhythm.compile(frame.steps,chosen,bpm,{...frame.context,voices,
      figure:custom?figure(id,frame,bpm):undefined}).events;
    if(id!=='longBow')return events;
    const sustained=new Map(),line=[];
    for(const note of events){
      const prev=sustained.get(note.midi),limit=2*frame.meter*60/bpm;
      if(prev&&Math.abs(prev.start+prev.duration-note.start)<1e-6&&prev.duration+note.duration<=limit+1e-6){
        prev.duration=note.start+note.duration-prev.start;
      }else{line.push(note);sustained.set(note.midi,note)}
    }
    return line;
  }
  window.HarmonyParts={labels,defaults,instrument,isHarmony,role,substitute,select,render,names};
})();
