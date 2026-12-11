// 全部使用实音 MIDI，C4 = 60。边界是这套编曲采用的演奏范围，
// 内侧两个数是常用音区，极端独奏技巧与特殊定弦不计入默认配器。
// https://pressbooks.macalester.digital/multimodalmusicianship/chapter/instrument-transpositions-ranges/
(() => {
  'use strict';
  const spec=(lo,hi,low,high,family)=>({lo,hi,low,high,family});
  const keys=spec(21,108,42,86,'keys'), synth=spec(24,108,42,88,'synth');
  const guitar=spec(40,83,45,76,'guitar'),steel=spec(40,84,45,77,'guitar'),electric=spec(40,88,44,79,'guitar');
  const bass=spec(28,67,32,55,'bass'), cello=spec(36,86,43,72,'bow');
  const violin=spec(55,100,60,88,'bow'), viola=spec(48,88,52,77,'bow');
  const horn=spec(34,77,46,70,'wind'),clarinet=spec(50,92,55,82,'wind');
  const strings=spec(36,98,47,81,'bow'), mallet=spec(48,96,54,86,'mallet');
  const harp=spec(24,103,40,89,'pluck');
  const synthBass=spec(24,67,29,49,'synth');
  const starter={nylon:guitar,steel,piano:keys,bass,cello,violin,horn,clarinet,harp,synthbass:synthBass,musicbox:mallet};
  const gm=Array(128).fill(synth);
  const group=(from,to,profile)=>gm.fill(profile,from,to+1);
  group(0,7,keys);group(8,15,mallet);group(16,23,keys);group(24,25,guitar);
  gm[25]=steel;group(26,31,electric);group(32,39,bass);group(40,51,strings);
  const wind=(lo,hi,low,high)=>spec(lo,hi,low,high,'wind');
  Object.assign(gm,{
    8:spec(60,108,65,96,'mallet'),9:spec(79,108,81,101,'mallet'),
    11:spec(53,89,56,83,'mallet'),12:spec(36,96,48,84,'mallet'),
    13:spec(65,108,69,98,'mallet'),14:spec(60,77,61,76,'mallet'),
    21:spec(41,89,48,81,'reed'),22:wind(60,96,62,83),23:spec(43,88,49,79,'reed'),
    38:synthBass,40:violin,41:viola,42:cello,43:spec(28,72,32,58,'bow'),
    45:spec(36,94,46,80,'pluck'),46:harp,47:spec(38,59,41,55,'mallet'),
    52:spec(40,84,48,77,'voice'),53:spec(40,84,48,77,'voice'),54:spec(40,84,48,77,'voice'),
    56:wind(52,83,55,77),57:wind(40,72,45,66),58:wind(28,60,32,54),
    59:wind(52,83,57,76),60:horn,61:wind(35,86,46,76),
    64:wind(56,89,60,81),65:wind(49,81,54,74),66:wind(44,76,49,70),67:wind(36,68,41,61),
    68:wind(58,88,62,82),69:wind(52,81,55,75),70:wind(34,76,40,67),71:clarinet,
    72:wind(74,108,78,98),73:wind(60,96,65,88),74:wind(60,91,65,82),
    75:wind(55,86,60,80),76:wind(62,90,64,84),77:wind(60,89,62,80),
    78:wind(67,96,71,88),79:wind(60,86,63,80),
    104:spec(48,84,52,76,'pluck'),105:spec(50,85,55,78,'pluck'),
    106:spec(48,84,52,76,'pluck'),107:spec(45,86,50,78,'pluck'),
    108:mallet,109:wind(55,84,60,78),110:violin,111:wind(55,89,60,82),
    112:spec(60,96,67,88,'mallet'),113:spec(48,84,55,76,'mallet'),
    114:spec(48,90,60,83,'mallet'),115:spec(48,84,55,76,'mallet'),
    116:spec(30,66,36,52,'mallet'),117:spec(36,72,42,58,'mallet'),
    118:spec(30,78,40,64,'synth'),119:spec(48,84,54,72,'effect')
  });
  // 拟音音色没有传统的乐器音域，限制采样移速，以中区作为工作区。
  group(120,127,spec(48,76,55,69,'effect'));
  const variants={'sf-8-24':spec(60,84,60,79,'guitar'),'sf-16-25':spec(55,91,57,82,'guitar')};
  function instrument(sound){
    if(variants[sound]||starter[sound])return variants[sound]||starter[sound];
    const match=/^sf-(\d+)-(\d+)$/.exec(sound);
    return match&&+match[1]!==128?gm[+match[2]]??synth:synth;
  }
  const lanes={lead:'主旋律',high:'高声部',middle:'中声部',low:'低声部'};
  function lane(track,first){
    return lanes[track.lane]?track.lane:track.role==='bass'?'low':track.role==='melody'&&first?'lead':
      track.role==='melody'||track.role==='winds'?'high':'middle';
  }
  function placements(midi,p){
    const notes=[];
    for(let n=p.lo+(midi-p.lo+132)%12;n<=p.hi;n+=12)notes.push(n);
    return notes;
  }
  // 比较整条声部的八度路径，同时保留轮廓与声部次序。和弦内禁止交叉。
  function path(line,p,shift,prior,ordered){
    let states=[{pitch:prior,cost:0}];
    for(const [i,m] of line.entries()){
      const next=[];
      for(const n of placements(m,p)){
        const registerCost=.6*Math.abs(n-m-shift)+.9*Math.max(0,p.low-n,n-p.high);
        let cost=Infinity,parent;
        for(const s of states){
          if(ordered&&i&&n<=s.pitch)continue;
          const motion=s.pitch==null?0:n-s.pitch;
          const bend=i?Math.abs(motion-(m-line[i-1])):Math.abs(motion)*.45;
          const trial=s.cost+registerCost+bend*(ordered?.65:1.45);
          if(trial<cost){cost=trial;parent=s}
        }
        if(parent)next.push({pitch:n,cost,parent});
      }
      // 极窄音域容不下开排列时，从可用八度中重新安排各个和弦音。
      if(!next.length)return path(line,p,shift,prior,false);
      states=next;
    }
    let tail=states.reduce((a,b)=>a.cost<=b.cost?a:b);
    return line.map(()=>{const n=tail.pitch;tail=tail.parent;return n}).reverse();
  }
  function place(track,cfg,first,phrase,prior){
    const notes=track.events,p=instrument(track.sound),part=lane(cfg,first);
    const sorted=notes.map(n=>n.midi).sort((a,b)=>a-b),median=sorted[sorted.length>>1];
    const lowCenter=track.role==='bass'&&track.style==='memphis'?33:40;
    const pitchTarget={lead:78,high:66,middle:54,low:lowCenter}[part];
    const octave=cfg.role==='melody'&&(!cfg.lane||cfg.lane==='auto')?(cfg.octaves??1)-1:0;
    const center=Math.max(p.low,Math.min(p.high,pitchTarget+12*octave));
    const shift=12*Math.round((center-median)/12);
    if(!HarmonyParts.isHarmony(track.role)){
      const pitches=path(notes.map(n=>n.midi),p,shift,prior,false);
      return notes.map((n,i)=>({...n,midi:pitches[i]}));
    }
    const result=[];let chord=0,last=prior;
    for(let i=0;i<notes.length;){
      while(chord+1<phrase.boundaries.length&&notes[i].start>=phrase.boundaries[chord+1]-1e-7)chord++;
      const end=phrase.boundaries[chord+1]??Infinity;
      let j=i+1;while(j<notes.length&&notes[j].start<end-1e-7)j++;
      const group=notes.slice(i,j),line=[...new Set(group.map(n=>n.midi))].sort((a,b)=>a-b);
      const written=phrase.steps[chord].pitches&&(!cfg.lane||cfg.lane==='auto');
      const pitches=written&&line[0]>=p.lo&&line.at(-1)<=p.hi?line:path(line,p,shift,last,true);
      const mapping=new Map(line.map((n,k)=>[n,pitches[k]]));
      result.push(...group.map(n=>({...n,midi:mapping.get(n.midi)})));last=pitches[0];i=j;
    }
    return result;
  }
  window.EnsembleRegisters={instrument,lanes,lane,place};
})();
