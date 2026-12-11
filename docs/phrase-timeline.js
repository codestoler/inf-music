// 句号从 0 开始。检查点位于两句之间，包含下一句前瞻和全部声部的生成状态。
// 这里只推演总谱，跳过的音符不会进入 Web Audio 的解码或播放队列。
(() => {
  'use strict';
  function create(options,initialConfig){
    let cursor=0, interval=16;
    const checkpoints=new Map();
    const changes=[{at:0,config:structuredClone(initialConfig)}];
    const readConfig=()=>changes.findLast(change=>change.at<=cursor).config;
    let compose=Ensemble.create(options,readConfig);

    function next(){
      const phrase=compose();
      cursor++;
      if(cursor%interval===0&&!checkpoints.has(cursor)){
        checkpoints.set(cursor,compose.snapshot());
        if(checkpoints.size>=96){
          interval*=2;
          for(const at of checkpoints.keys())if(at%interval!==0)checkpoints.delete(at);
        }
      }
      return phrase;
    }
    function approach(target){
      let nearest=0;
      for(const at of checkpoints.keys())if(at<=target&&at>nearest)nearest=at;
      if(cursor>target||cursor<nearest){
        cursor=nearest;
        compose=Ensemble.create(options,readConfig,checkpoints.get(nearest));
      }
    }
    function configure(at,config){
      // Live changes take effect at the first unscheduled phrase. Earlier bookmarks
      // keep the settings that were actually used, including mid-performance edits.
      const future=changes.findIndex(change=>change.at>=at);
      if(future>=0)changes.length=future;
      changes.push({at,config:structuredClone(config)});
      for(const key of checkpoints.keys())if(key>at)checkpoints.delete(key);
      if(cursor>at)approach(at);
    }
    async function seek(target,signal,onProgress){
      if(!Number.isSafeInteger(target)||target<0)throw new RangeError('乐句编号须为从 1 开始的正整数。');
      if(signal.aborted)return;
      approach(target);
      let slice=performance.now();
      while(cursor<target){
        next();
        if(performance.now()-slice>=12){
          onProgress?.(cursor);
          await new Promise(resolve=>setTimeout(resolve,0));
          if(signal.aborted)return;
          slice=performance.now();
        }
      }
      return next();
    }
    return {next,seek,configure,get cursor(){return cursor}};
  }
  window.PhraseTimeline={create};
})();
