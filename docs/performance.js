// 演奏层读取已经移调的总谱，输出实音、触弦时刻、键速及音色包络。
// 总音量与轨道推子留在混音器。相同种子使用相同的呼吸及触弦变化。
(() => {
  'use strict';
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const smooth=x=>x*x*(3-2*x);
  const songStyles=new Set(['rock','indie','pop','soul','neosoul','rnb','reggae','country','folk','funk','jaychou','davidtao','ballad']);
  const strength=(stage,song)=>stage.id==='intro'?.66:stage.id==='recap'&&song?1.16:.54+stage.energy*.69;
  function levelAt(curve,fraction){
    const t=clamp(fraction,0,1);
    if(t<=.58)return curve.from+(curve.peak-curve.from)*smooth(t/.58);
    return curve.peak+(curve.to-curve.peak)*smooth((t-.58)/.42);
  }
  function marking(n){
    return n<.47?'pp':n<.68?'p':n<.85?'mp':n<1?'mf':n<1.12?'f':'ff';
  }

  // 近琴桥的明亮触弦与较圆润的触弦有不同的高频能量；
  // 此处以滤波、起音和早期反射模拟色彩，保留原采样的弦振动。
  function pluck(color,level,jitter){
    const brightness=color==='bright'?.89:color==='distant'?.19:clamp(.15+.74*(level-.38)+jitter*.08,.18,.92);
    return {color:brightness,space:(1-brightness)**2*.38,attackScale:1.65-brightness,body:1};
  }
  function create(seed,home,saved){
    const song=songStyles.has(home.id),histories=new Map(saved?.histories);
    let level=saved?.level;
    const perform=(phrase,frame,next,config)=>{
      const depth=config.dynamics??.76, sec=60/phrase.bpm;
      const target=s=>.9+depth*(strength(s,song)-.9);
      const middle=target(frame.stage),following=target(next.stage);
      const curve={from:level??.9-.61*depth,peak:middle+.045*depth,to:middle+.36*(following-middle)};
      level=curve.to;
      const lead=config.tracks.findIndex(t=>t.role==='melody');
      const tracks=phrase.tracks.map(track=>{
        const cfg=config.tracks[track.index],drum=track.role==='drums';
        const p=EnsembleRegisters.instrument(track.sound);
        const history=histories.get(track.index),same=history?.sound===track.sound&&history.role===track.role&&history.key===phrase.key;
        const rng=MusicRandom.create(seed^Math.imul(frame.number+1,741103)^Math.imul(track.index+1,7919));
        const notes=drum?track.events:EnsembleRegisters.place(track,cfg,track.index===lead,phrase,same?history.pitch:null);
        const pressure=(cfg.touch??50)/100,oldPressure=same?history.pressure:pressure;
        const support=drum||cfg.support||track.role==='bass'||track.role==='melody'&&track.index!==lead;
        const entering=support&&frame.number>0&&(!same||history.number!==frame.number-1);
        const easingOut=support&&frame.stage.id!==next.stage.id&&following<middle;
        let touch=same?history.touch:0;
        const events=[];
        for(let i=0;i<notes.length;){
          const at=notes[i].attack??notes[i].start;
          let j=i+1;
          while(j<notes.length&&(notes[j].attack??notes[j].start)===at)j++;
          let group=notes.slice(i,j);
          const beat=phrase.beatOffset+at/sec;
          const weight=levelAt(curve,at/phrase.length);
          touch=.67*touch+.33*(rng()*2-1);
          const metric=beat%phrase.meter<.02?.035:Math.abs(beat-Math.round(beat))<.02?.008:-.024;
          const force=oldPressure+(pressure-oldPressure)*smooth(clamp(at/(2*sec),0,1));
          const entry=entering?1-.28*depth*(1-smooth(clamp(at/(1.5*sec),0,1))):1;
          const exit=easingOut?1-.19*depth*smooth(clamp((at-phrase.length+2*sec)/(2*sec),0,1)):1;
          const motion=entry*exit*2**((force-.5)*1.2)*weight*(1+depth*(metric+.09*touch));
          const guitar=p.family==='guitar'&&!drum;
          const stroke=guitar&&group.length>1&&group[0].brush;
          if(stroke)group.sort((a,b)=>stroke==='up'?b.midi-a.midi:a.midi-b.midi);
          const span=stroke?Math.min(sec*.1,(.021+.021*(1.25-weight))*(1+touch*.15),
            .32*Math.min(...group.map(n=>n.duration)),.7*((notes[j]?.attack??notes[j]?.start??phrase.length)-at)):0;
          group.forEach((n,k)=>{
            const start=stroke?at+span*k/(group.length-1):n.start;
            const duration=Math.max(.001,n.start+n.duration-start);
            const velocity=clamp(n.velocity*motion*(stroke?1-.12*k/(group.length-1):1),.015,1);
            const sustained=!drum&&['bow','wind','reed','voice','synth'].includes(p.family);
            const gesture=guitar?pluck(cfg.guitarColor,weight,touch):{
              color:drum?1:clamp(.48+.5*velocity,.45,1),space:0,
              attackScale:sustained?1.4-.55*velocity:1
            };
            if(sustained){
              const midNote=levelAt(curve,(start+.43*duration)/phrase.length);
              gesture.body=clamp(midNote/weight,.48,2.7)*(1+.14*depth*Math.min(1,duration/sec));
              gesture.end=clamp(levelAt(curve,(start+duration)/phrase.length)/weight,.42,2.7)*(1-.05*depth);
            }
            if(n.articulation==='muteUp'||n.articulation==='muteDown'){
              gesture.color*=.64;gesture.releaseScale=.28;
            }else if(['spiccato','pizz','tremolo','tongue','detache'].includes(n.articulation)){
              gesture.attackScale*=n.articulation==='detache'?.8:.48;
              gesture.releaseScale=n.articulation==='detache'?.7:.39;
            }else if(n.articulation==='breath'){
              gesture.body=(gesture.body??1)*1.05;gesture.end=(gesture.end??1)*.82;
            }
            events.push({...n,start,duration,midi:n.midi,velocity,gesture});
          });
          i=j;
        }
        histories.set(track.index,{sound:track.sound,role:track.role,key:phrase.key,number:frame.number,pitch:notes.at(-1).midi,touch,pressure});
        return {...track,events:events.sort((a,b)=>a.start-b.start)};
      });
      return {...phrase,stage:frame.stage.id==='recap'&&song?'副歌':phrase.stage,tracks,curve};
    };
    perform.snapshot=()=>({histories,level});
    return perform;
  }
  window.EnsemblePerformance={create,levelAt,marking,pluck};
})();
