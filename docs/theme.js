// 主题与曲式。输出相对音高（半音）和起音、换气位置（每四分音符 12 格）。
// 基本乐思、变化重复和片段化参考 Open Music Theory 的乐句章：
// https://viva.pressbooks.pub/openmusictheory/chapter/phrase-archetypes-unique-forms/
// 段落长度、主题指纹及各风格的变奏幅度是本程序的编曲选择。
(() => {
  'use strict';
  const stages = [
    {id:'intro',name:'引子', technique:'预示主题', energy:.32, length:1},
    {id:'theme',name:'主题', technique:'主题陈述', energy:.62, length:2},
    {id:'answer',name:'应答', technique:'移位应答', energy:.68, length:2},
    {id:'development',name:'展开', technique:'动机片段模进', energy:.86, length:2},
    {id:'space',name:'留白', technique:'主题增值', energy:.26, length:1},
    {id:'recap',name:'再现', technique:'主题再现', energy:.71, length:2}
  ];

  function createForm(rng, saved={}) {
    let {section=0,part=0,length=1,cycle=0,route=[0,1,2,3,4,5],position=0}=saved;
    const next=(risk=.35) => {
      const stage=stages[section];
      const form={stage, section, part, cycle, risk, ending:part===length-1};
      if(++part===length){
        if(++position>=route.length){
          // 主题与再现作为锚点，按冒险程度延展、穿插或省略中间的对比段落。
          cycle++;position=0;route=[1,2];
          if(rng()<.25+.73*risk)route.push(3);
          if(rng()<risk*.6)route.push(2);
          if(rng()<.85-.3*risk)route.push(4);
          route.push(5);
        }
        section=route[position];
        part=0;
        length=stages[section].length+Number(section!==4&&rng()<.16+.48*risk);
      }
      return form;
    };
    next.snapshot=()=>({random:rng.snapshot(),section,part,length,cycle,route,position});
    return next;
  }

  // 两小节为一组。每轮在陈述前写好，独立于其他声部的随机序列。
  // 主题与再现取用同一原型，下一轮保留开头的轮廓，更新后续节奏与间距。
  function createBook(seed) {
    const cells=new Map();
    let cycle;
    function cellFor(style,meter,chapter) {
      if(cycle!==chapter){cells.clear();cycle=chapter}
      const id=style.id+'/'+meter;
      if(cells.has(id))return cells.get(id);
      let signature=seed>>>0;
      for(const ch of id)signature=Math.imul(signature^ch.charCodeAt(0),16777619);
      const family=MusicRandom.create(signature), variant=MusicRandom.create(signature^Math.imul(chapter+1,2654435761));
      // Impro-Visor 的 slope 描述一段音高趋势。用风格音程统计决定步幅，
      // 采样方向、目标音域与转折点，再把音高留给旋律模块按和声实现。
      const shape=Math.floor(family()*style.bars.length), width=12*meter;
      const slope=family()<.5?-1:1, reach=3+family()*4;
      const makeBar=(rhythm,bar)=>{
        const line=rhythm.filter(t=>t<width), turn=.35+.4*variant();
        const breadth=reach*(bar?.65+variant()*.7:1);
        return line.map((tick,i)=>{
          const phase=i/Math.max(1,line.length-1);
          const arch=phase<=turn?phase/turn:(1-phase)/(1-turn);
          const step=style.contour[Math.floor(variant()*style.contour.length)];
          return {tick,offset:Math.round(slope*(bar?-1:1)*breadth*arch+(i?step*.32:0))};
        });
      };
      const bars=[makeBar(style.bars[shape],0),makeBar(style.bars[(shape+1+Math.floor(variant()*3))%4],1)];
      cells.set(id,bars);
      return bars;
    }
    return function material(form,style,meter) {
      const base=cellFor(style,meter,form.cycle);
      const width=meter*12, repeat=(form.part??0)%2;
      const bars=base.map((bar,i)=>{
        switch(form.section){
          case 0: return bar.slice(0,Math.max(1,Math.ceil(bar.length/2)));
          case 2: return bar.map(n=>({...n,offset:n.offset+(i?-2:3)}));
          case 3: {
            const half=width/2;
            const head=base[0].slice(0,Math.max(1,Math.ceil(base[0].length/2)));
            const fragment=head.filter(n=>n.tick-head[0].tick<half);
            return [0,1].flatMap(copy=>fragment.map(n=>({
              tick:copy*half+n.tick-head[0].tick,offset:n.offset+(repeat?-1:1)*(copy+i)*2
            })));
          }
          case 4: // 将第一小节的整个动机延展为两小节，包括跨小节的后半段。
            return base[0].map(n=>({...n,tick:2*n.tick-i*width})).filter(n=>n.tick>=0&&n.tick<width);
          default:
            // 后句重复开头，省略倒数第二次起音并收拢尾音，留出终止空间。
            if(i===1&&repeat&&bar.length>=3)
              return bar.filter((n,j)=>j!==bar.length-2).map(n=>n===bar.at(-1)?{...n,offset:0}:n);
            return bar;
        }
      });
      const original=base.flat();
      const centerOffset=original.reduce((sum,n)=>sum+n.offset,0)/original.length;
      return {bars,centerOffset,incipit:base[0].slice(0,3).map(n=>n.offset),name:form.stage.technique};
    };
  }

  // 应答时每两个小节让出句尾。旋律和管乐读取同一段休止区间，弱起也对齐小节线。
  function breaths(form,meter,beatOffset,beats) {
    if(form.section!==2)return [];
    const gaps=[];
    for(let bar=0,start=-beatOffset;start<beats;start+=meter,bar++){
      if(bar%2===0)continue;
      const from=Math.max(0,start+meter-1.5), to=Math.min(beats,start+meter);
      if(to>from)gaps.push({from:Math.round(from*12),to:Math.round(to*12)});
    }
    return gaps;
  }

  function attacks(material,meter,beatOffset,ticks,gaps=[]) {
    const notes=[], width=12*meter;
    for(let bar=0,start=-Math.round(beatOffset*12);start<ticks;start+=width,bar++){
      const shape=material.bars[bar%2];
      for(const [index,note] of shape.entries()){
        const at=note.tick;
        const tick=start+at;
        if(tick>=0&&tick<ticks&&at<width&&!gaps.some(g=>g.from<=tick&&tick<g.to))
          notes.push({tick,bar,at,index,offset:note.offset});
      }
    }
    return notes;
  }
  window.HarmonyTheme={createForm,createBook,breaths,attacks};
})();
