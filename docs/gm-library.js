(() => {
  'use strict';
  const base=new URL('assets/FluidR3Mono/',document.currentScript.src);
  const hash='cfcd66d89e8386823400eca64934b14fbea7bf48ba1f00d21189af1262794ec2';
  const urls=['https://cdn.jsdelivr.net/gh/musescore/MuseScore@v2.3.2/share/sound/FluidR3Mono_GM.sf3','https://raw.githubusercontent.com/musescore/MuseScore/v2.3.2/share/sound/FluidR3Mono_GM.sf3'];
  const families=['钢琴','半音打击乐','风琴','吉他','贝司','弓弦与竖琴','合奏与人声','铜管','簧管','长笛与吹管','合成主奏','合成铺底','合成音效','民族乐器','打击乐','音效'];
  const entries=new Map(GMPresets.map(([bank,program,name])=>['sf-'+bank+'-'+program,{
    name,bank,program,group:bank===128?'鼓组与打击乐':bank?'扩展音色':families[Math.floor(program/8)]
  }]));
  let file,db,boot,worker,scriptReady,seq=0,cached=false;
  const requests=new Map(),buffers=new Map();let used=0;
  function transaction(mode,action){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('banks',mode),request=action(tx.objectStore('banks'));
      tx.oncomplete=()=>resolve(request.result);tx.onerror=tx.onabort=()=>reject(tx.error);
    });
  }
  const restored=(async()=>{
    try{
      db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('chord-atlas-soundbanks',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('banks');
        req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
      });
      const data=await transaction('readonly',s=>s.get(hash));
      if(data?.byteLength===14563174){file=data;cached=true}
    }catch{/* Local file origins may have session-only storage. */}
  })();
  async function install(data){
    await restored;
    if(data.byteLength!==14563174)throw Error('请选择 FluidR3Mono_GM.sf3 2.312 原文件');
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!==hash)throw Error('校验未通过，请重新下载原文件');
    if(db)try{await transaction('readwrite',s=>s.put(data,hash));cached=true}catch{cached=false}
    file=data;
  }
  async function download(){
    for(const url of urls){
      const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
      try{const r=await fetch(url,{signal:ctrl.signal,credentials:'omit'});if(r.ok){await install(await r.arrayBuffer());return}}
      catch{}finally{clearTimeout(timer)}
    }
    throw Error('下载未完成。可重试，或选择已下载的 SF3 文件导入。');
  }
  function request(message,transfer=[]){
    const id=++seq;
    return new Promise((resolve,reject)=>{
      requests.set(id,{resolve,reject});
      try{worker.postMessage({id,...message},transfer)}catch(e){requests.delete(id);reject(e)}
    });
  }
  function resetWorker(reason){
    for(const job of requests.values())job.reject(reason);requests.clear();
    worker?.terminate();worker=null;boot=null;
  }
  async function ready(){
    await restored;
    if(!file)throw Error('请先下载或导入完整音色库');
    if(!boot)boot=(async()=>{
      if(!window.atlasSynthWorker){
        scriptReady??=new Promise((resolve,reject)=>{
          const el=document.createElement('script');el.src=new URL('synth.js',base);el.onload=resolve;
          el.onerror=()=>{scriptReady=null;reject(Error('离线合成器文件缺失'))};document.head.append(el);
        });await scriptReady;
      }
      const url=URL.createObjectURL(new Blob([window.atlasSynthWorker],{type:'text/javascript'}));
      try{
        worker=new Worker(url);
        worker.onmessage=({data})=>{const job=requests.get(data.id);if(!job)return;requests.delete(data.id);data.error?job.reject(Error(data.error)):job.resolve(data)};
        worker.onerror=()=>resetWorker(Error('音色合成线程未能运行'));
        const copy=file.slice(0);await request({file:copy},[copy]);
      }finally{URL.revokeObjectURL(url)}
    })().catch(e=>{resetWorker(e);throw e});
    return boot;
  }
  async function render(ctx,patch,event){
    await ready();
    const velocity=Math.max(1,Math.min(127,Math.round((event.velocity??.8)*127)));
    const gate=Math.max(.01,Math.round(event.duration*100)/100);
    const key=[patch,event.midi,velocity,gate].join('/');
    let item=buffers.get(key);
    if(!item){
      item=request({patch,midi:event.midi,velocity,gate}).then(data=>{
        const buffer=ctx.createBuffer(2,data.frames,data.rate);
        buffer.copyToChannel(data.left.subarray(0,data.frames),0);buffer.copyToChannel(data.r.subarray(0,data.frames),1);
        item.bytes=data.frames*8;used+=item.bytes;
        for(const [k,p] of buffers){
          if(used<=32*1024*1024)break;
          if(p.bytes){used-=p.bytes;buffers.delete(k)}
        }
        return buffer;
      }).catch(e=>{buffers.delete(key);throw e});
    }else buffers.delete(key);
    buffers.set(key,item);
    return {...event,buffer:await item,sample:{midi:event.midi},native:true};
  }
  window.AtlasGM={entries,restored,install,download,render,get installed(){return !!file},get cached(){return cached}};
})();
