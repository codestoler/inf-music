(() => {
  'use strict';
  // Attack positions in quarter-note beats. The cymbal hand, bass drum and
  // snare each have a part, with a shared swing subdivision and bar accent.
  const styles={
    rock:{name:'摇滚',swing:.50,kicks:[[0,2,2.5],[0,1.5,2.75],[0,.75,2,3.5]],snare:[1,3],hand:[0,.5,1,1.5,2,2.5,3,3.5],ghost:[1.75,2.75]},
    jazz:{name:'爵士',swing:.64,kicks:[[0],[0,2.5],[1.5,3]],snare:[],hand:[0,1,1.5,2,3,3.5],ghost:[.5,1.5,2.5,3],ride:true},
    swing:{name:'摇摆',swing:2/3,kicks:[[0,2],[0,2,3.5],[0,1.5,2]],snare:[],hand:[0,1,1.5,2,3,3.5],ghost:[.5,2.5,3],ride:true},
    blues:{name:'蓝调 Shuffle',swing:2/3,kicks:[[0,2],[0,1.5,2],[0,2,2.5]],snare:[1,3],hand:[0,.5,1,1.5,2,2.5,3,3.5],ghost:[.5,2.5]},
    dream:{name:'三拍疏奏',swing:.50,kicks:[[0],[0,2.5]],snare:[2],hand:[0,1.5,2.5],ghost:[2.75],rim:true},
    hiphop:{name:'Hip-hop',swing:.57,kicks:[[0,.75,2.5],[0,1.75,2.75],[0,.5,2.25,3.75]],snare:[1,3],hand:[0,.5,1,1.5,2,2.5,3,3.5],ghost:[.75,2.75],late:.022},
    // 90 年代孟菲斯说唱的背景：https://doi.org/10.1080/03007766.2023.2282883
    // 原创双速网格：军鼓落在第三拍，句尾踩镲可在同一拍内改成三分或四分。
    memphis:{name:'孟菲斯半拍',swing:.50,kicks:[[0,1.75,3.25],[0,.75,3.5],[0,1.5,2.75]],snare:[2],hand:[0,.5,1,1.5,2,2.5,3,3.5],ghost:[1.75,3.75],late:.009},
    soul:{name:'Soul',swing:.54,kicks:[[0,1.5,2.75],[0,.75,2.5],[0,1.75,2,3.5]],snare:[1,3],hand:[0,.5,1.5,2,2.5,3,3.5],ghost:[.75,1.75,2.25,3.75],late:.013},
    funk:{name:'放克',swing:.51,kicks:[[0,.75,2.5],[0,1.75,2.25],[0,1.5,2.75,3.25]],snare:[1,3],hand:[0,.5,.75,1,1.5,2,2.5,2.75,3,3.5],ghost:[.25,1.75,2.25,3.75]},
    bossa:{name:'波萨诺瓦',swing:.50,kicks:[[0,1.5,2,3.5],[0,2,3.5]],snare:[0,1.5,3],hand:[0,.5,1,1.5,2,2.5,3,3.5],ghost:[2.5],rim:true},
    reggae:{name:'雷鬼单落',swing:.50,kicks:[[2],[2,3.5],[2,2.75]],snare:[2],hand:[0,.5,1.5,2,2.5,3.5],ghost:[1.75,3.25],rim:true},
    country:{name:'乡村双拍',swing:.51,kicks:[[0,2],[0,2,2.5],[0,1.5,2]],snare:[1,3],hand:[0,1,1.5,2,3,3.5],ghost:[1.75,3.75]},
    chamber:{name:'疏奏',swing:.50,kicks:[[0],[2],[0,2]],snare:[],hand:[0,2,3.5],ghost:[1.5,3],rim:true}
  };
  function follow(harmony,lead,pattern){
    const idiom={bebop:'jazz',swing:'swing',blues:'blues',bossa:'bossa',funk:'funk',soul:'soul',reggae:'hiphop',memphisBell:'memphis'};
    if(idiom[lead])return idiom[lead];
    if(pattern==='swing')return 'swing';
    if(pattern==='funk')return 'funk';
    return {mixolydian:'rock',blues:'blues',jazz:'jazz',dorian:'hiphop',axis:'rock',doowop:'soul'}[harmony]||'chamber';
  }
  function generate({id,length,bpm,meter,energy,ending,phase,risk=.35,beatOffset=0,changes=[],accents=[]},rng){
    const style=styles[id],sec=60/bpm,beats=length/sec,events=[];
    const motif=Math.floor(rng()*style.kicks.length);
    const swing=style.ride?HarmonyRhythm.swingFraction(bpm):style.swing;
    for(let base=-beatOffset,bar=0;base<beats-1e-6;base+=meter,bar++){
      const final=base+meter>=beats-.001;
      const pickup=phase==='entry'&&bar===0,leave=phase==='exit'&&final;
      const sparse=energy<.4||pickup||leave;
      const fill=ending&&final&&!leave&&energy>.52&&rng()<.27+.68*risk;
      const memphis=id==='memphis';
      const hatRoll=memphis&&!sparse&&(fill||(bar%2===1&&rng()<.28+.44*risk));
      const phraseGain=pickup?.72:leave?.64:1;
      function hit(note,beat,velocity,tail,delay=0){
        if(beat<0||beat>=meter||base+beat<0||base+beat>=beats-.0001)return;
        const swung=beat%1===.5?beat+swing-.5:beat;
        const t=Math.max(0,(base+swung)*sec+delay+(rng()-.5)*Math.min(.012,sec*.024));
        if(t>=length-.001)return;
        events.push({midi:note,start:t,duration:tail,velocity:Math.min(.99,velocity*phraseGain*(.93+.12*rng()))});
      }
      const kicks=style.kicks[(motif+(bar%4===3?1:0))%style.kicks.length];
      for(const t of kicks)if(!sparse||t===kicks[0])hit(36,t,(style.ride?.48:.83)*(t%1?.79:1),.42);
      // Let an occasional kick anticipate a harmonic/bass entrance on a busy bar.
      if(!style.ride&&!sparse&&bar%2===1&&rng()<.55){
        const change=changes.find(b=>b-base>=1&&b-base<meter);
        if(change!==undefined){
          const at=change-base-.25;
          if(kicks.every(k=>Math.abs(k-at)>=.49))hit(36,at,.56,.26);
        }
      }
      const back=meter===3&&id!=='dream'&&style.snare.length?[1]:style.snare;
      for(const t of back)if(!pickup&&(!leave||t<meter-1))hit(style.rim||(sparse&&!memphis)?37:38,t,.79,.38,style.late||.006);
      for(const t of style.hand){
        if((sparse&&t%1!==0)||((fill||hatRoll||leave)&&t>=meter-1))continue;
        const open=!style.ride&&!sparse&&t===meter-.5&&bar%2===1&&rng()<.42;
        const note=style.ride?51:open?46:42;
        const accent=accents.includes(t)&&!sparse?.09:0;
        hit(note,t,(t%1===0?.60:.40)+accent,style.ride?.94:open?.27:.13);
      }
      // 只补已有律动空出的切分弱位。共享重音层来自 rhythms.js 的欧几里得算法。
      if(!sparse&&!fill&&bar%2===1){
        const sync=accents.find(t=>t%1!==0&&!style.hand.includes(t)&&!back.includes(t)&&!(hatRoll&&t>=meter-1));
        if(sync!==undefined)hit(42,sync,.39,.10);
      }
      if(style.ride)for(const t of [1,3])hit(44,t,.60,.15);
      if(!sparse)for(const t of style.ghost)if(rng()<.08+.32*energy+.38*risk&&!(fill&&t>=meter-1))
        hit(style.rim?37:38,t,style.ride?.46:.31,.22,.008);
      if(!sparse&&id==='hiphop'&&bar%2===1&&rng()<.55)
        for(const t of [meter-.5+1/6,meter-.5+2/6])hit(42,t,.31,.09);
      if(hatRoll){
        const divisions=rng()<.45?3:4;
        for(let i=0;i<divisions;i++)
          hit(42,meter-1+i/divisions,.35+.23*i/(divisions-1),.09);
      }else if(fill&&!memphis){
        const last=meter-1;
        const shuffle=style.swing>.60;
        const offsets=shuffle?[0,1/3,2/3]:rng()<.5?[0,.5,.75]:[0,.25,.5];
        for(const [i,t] of offsets.entries())hit(style.ride?38:[38,48,45][i],last+t,.49+i*.10,.34);
      }
      if(!memphis&&phase==='entry'&&bar===1&&energy>.7)hit(49,0,.52,1.5);
    }
    return events.sort((a,b)=>a.start-b.start);
  }
  window.EnsembleDrums={styles,follow,generate};
})();
