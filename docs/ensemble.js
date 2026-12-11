// 总谱调度：保留一句前瞻，让旋律与贝司知道下一和弦，然后统一移至演奏主音。
// 编曲内部用四分音符计拍；compile 后的音符、和弦边界和音频排程都用秒。
(() => {
  'use strict';
  // Apply the concert key after arranging. Lookahead, motifs and the position
  // in a complete chorale can continue across a live change of tonic.
  function inTonic(phrase,tonic){
    if(!tonic||tonic===phrase.key)return phrase;
    const shift=ChordCatalog.transposition(phrase.key,tonic);
    const midi=pitch=>pitch+shift.semitones;
    const events=notes=>notes.map(n=>({...n,midi:midi(n.midi)}));
    const steps=phrase.steps.map(step=>{
      const moved={...step,root:shift.name(step.root)};
      if(step.pitches){
        moved.pitches=step.pitches.map(midi);
        moved.names=step.names.map(shift.name);
        moved.roman=step.roman.replace(/^[A-G][♯♭]*(?= (大调|小调) )/,shift.name);
        if(step.sourceSymbol)moved.sourceSymbol=step.sourceSymbol.replace(/([A-G][♯♭]*)$/,shift.name);
      }
      return moved;
    });
    const voices=phrase.voices.map(chord=>chord.map(n=>({...n,midi:midi(n.midi),name:shift.name(n.name)})));
    const tracks=phrase.tracks.map(t=>t.role==='drums'?t:{...t,events:events(t.events)});
    return {...phrase,originalKey:phrase.key,key:tonic,steps,voices,tracks,events:events(phrase.events)};
  }

  function create({style,bpm,seed,work,loopWork=false},getConfig,checkpoint){
    const saved=checkpoint&&structuredClone(checkpoint);
    const home=StudioStyles.byId.get(style);
    const form=HarmonyTheme.createForm(MusicRandom.create(saved?.form.random??(seed^0x173a21)),saved?.form);
    const progress=HarmonyLab.createProgressions(home,seed,work,loopWork,saved?.harmony);
    const patternFor=HarmonyRhythm.patternPicker(MusicRandom.create(saved?.rhythm.random??(seed^0x5bb077)),saved?.rhythm);
    const arrange=EnsembleOrchestration.create(home,bpm,seed,saved?.arrangement);
    const perform=EnsemblePerformance.create(seed,home,saved?.performance);
    let {previous,upcoming,number=0}=saved??{};
    function plan(risk){
      const shape=form(risk), phrase=progress(shape,previous);
      const {steps,meter,beatOffset}=phrase;
      const pattern=patternFor(home,'global',shape.stage,meter,risk);
      const context={previous,meter,beatOffset};
      const score=HarmonyRhythm.compile(steps,pattern,bpm,context);
      previous=score.voices.at(-1).map(n=>n.midi);
      return {...phrase,...shape,context,pattern,score,number:number++};
    }
    const advance=()=>{
      const config=getConfig(), risk=config.risk??.35, frame=upcoming??plan(risk);
      upcoming=plan(risk);
      const band=arrange(frame,upcoming,config);
      const {steps,key,mode,meter,beatOffset,progression,number}=frame;
      const phrase=inTonic({...frame.score,...band,steps,key,mode,meter,beatOffset,progression,number,bpm,
        stage:frame.stage.name},config.tonic);
      return perform(phrase,frame,upcoming,config);
    };
    // Capture the one-phrase lookahead as well as the players' memories. No audio buffers
    // or mixer nodes belong here. Clone once so later playback cannot mutate a bookmark.
    advance.snapshot=()=>structuredClone({number,upcoming,previous,form:form.snapshot(),harmony:progress.snapshot(),
      rhythm:patternFor.snapshot(),arrangement:arrange.snapshot(),performance:perform.snapshot()});
    return advance;
  }
  const {defaults,roles,instruments,kits}=EnsembleOrchestration;
  window.Ensemble={defaults,roles,instruments,kits,create};
})();
