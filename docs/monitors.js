// 画面只读取音频排程。音符右端是起音、左端是松键，时间增加时向右移动。
(() => {
  'use strict';
  const black='#000', gray='#616161', light='#dedede', white='#fff';
  const limit=(x,low,high)=>Math.max(low,Math.min(high,x));
  const windowStart=(index,length)=>limit(index-2,0,Math.max(0,length-12));
  function noteEdges(now,start,duration,width,seconds){
    const right=width*(.69+(now-start)/seconds);
    return {right,left:right-width*duration/seconds};
  }
  function canvasSurface(canvas,onResize){
    const ctx=canvas.getContext('2d'),surface={ctx,w:0,h:0};
    const resize=()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
      if(!w||!h)return;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      surface.w=w;surface.h=h;onResize();
    };
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    surface.disconnect=()=>observer.disconnect();
    return surface;
  }

  const roots=['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'];
  const slot=name=>(HarmonyLab.pitchClass(name)*7)%12;
  function fifths(svg,caption){
    const ns='http://www.w3.org/2000/svg';
    function el(name,attributes,parent=svg){
      const shape=document.createElementNS(ns,name);
      for(const [key,val] of Object.entries(attributes))shape.setAttribute(key,val);
      parent.append(shape);return shape;
    }
    const defs=el('defs',{});
    for(const [id,color] of [['arrived',black],['upcoming',gray]]){
      const marker=el('marker',{id,viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:5,markerHeight:5,orient:'auto'},defs);
      el('path',{d:'M0 0 L8 4 L0 8 Z',fill:color},marker);
    }
    const cx=79,cy=74,r=59,positions=roots.map((_,i)=>{
      const angle=i*Math.PI/6-Math.PI/2;
      return {x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle)};
    });
    el('circle',{cx,cy,r,fill:'none',stroke:gray,'stroke-width':1});
    const lines=['arrived','upcoming'].map((id,i)=>el('path',{fill:'none',stroke:i?gray:black,
      'stroke-width':i?1.5:2.1,'stroke-dasharray':i?'3 3':'none','marker-end':'url(#'+id+')'}));
    const nodes=positions.map(({x,y},i)=>{
      const g=el('g',{}),box=el('rect',{x:x-11,y:y-8,width:22,height:16,fill:white},g);
      const label=el('text',{x,y:y+4,'text-anchor':'middle','font-size':12},g);
      label.textContent=roots[i];return {label,box};
    });
    function path(a,b,bend){
      if(a==null||b==null)return '';
      const p=positions[a],q=positions[b];
      if(a===b){
        const dx=(cx-p.x)/r,dy=(cy-p.y)/r;
        const sign=Math.sign(bend);
        const point=(along,side)=>(p.x+along*dx-sign*side*dy)+' '+(p.y+along*dy+sign*side*dx);
        return 'M'+point(12,1)+' C'+point(30,25)+' '+point(39,5)+' '+point(13,-4);
      }
      const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
      const x=(p.x+q.x)/2-bend*dy/len,y=(p.y+q.y)/2+bend*dx/len;
      const trim=(n,inset)=>{
        const distance=Math.hypot(x-n.x,y-n.y);
        return (n.x+(x-n.x)*inset/distance)+' '+(n.y+(y-n.y)*inset/distance);
      };
      return 'M'+trim(p,12)+' Q'+x+' '+y+' '+trim(q,13);
    }
    let last=[];
    return (before,current,after)=>{
      const steps=[before,current,after];
      if(steps.every((s,i)=>s===last[i]))return;
      last=steps;
      const ids=steps.map(s=>s?slot(s.root):null);
      lines[0].setAttribute('d',path(ids[0],ids[1],5));
      lines[1].setAttribute('d',path(ids[1],ids[2],ids[1]===ids[2]?-5:5));
      nodes.forEach(({label,box},i)=>{
        const stage=ids[1]===i?1:ids[2]===i?2:ids[0]===i?0:-1;
        label.textContent=stage<0?roots[i]:steps[stage].root;
        box.setAttribute('fill',stage===1?black:white);
        box.setAttribute('stroke',stage===0?gray:stage===2?light:'none');
        label.setAttribute('fill',stage===1?white:black);
      });
      const text=steps.map(s=>s&&HarmonyLab.resolve(s).symbol);
      caption.replaceChildren();
      for(let i=0;i<3;i++)if(text[i]){
        if(caption.childNodes.length)caption.append(' → ');
        const n=document.createElement(i===1?'b':'span');n.textContent=text[i];caption.append(n);
      }
      const desc=['前一和弦','当前和弦','下一和弦'].flatMap((v,i)=>text[i]?[v+' '+text[i]]:[]).join('，');
      svg.setAttribute('aria-label','五度圈，'+desc);caption.title=desc;
    };
  }

  // 频带边界以 Hz 对数等距。窄于一个 FFT bin 的低频带插值，宽带取带内峰值。
  const floor=-84,count=48,edges=Array.from({length:count+1},(_,i)=>20*1000**(i/count));
  function bandDb(data,lo,hi){
    if(!data||lo>=data.binHz*data.bins.length)return floor;
    const {bins,binHz}=data,first=Math.ceil(lo/binHz),last=Math.min(bins.length-1,Math.floor(hi/binHz));
    let db=floor;
    if(first<=last){
      for(let i=first;i<=last;i++)db=Math.max(db,bins[i]);
    }else{
      const at=limit(Math.sqrt(lo*hi)/binHz,0,bins.length-1),i=Math.floor(at),v=at-i;
      db=Math.max(floor,bins[i])*(1-v)+Math.max(floor,bins[Math.min(i+1,bins.length-1)])*v;
    }
    return limit(db,floor,0);
  }
  function spectrum(canvas,hold,output){
    let timer=0,lastTime=0,previousPaint=-Infinity;
    const peaks=new Float32Array(count).fill(floor),raised=new Float64Array(count);
    const surface=canvasSurface(canvas,()=>paint(performance.now(),true));
    function paint(now,force=false){
      if(!force&&now-previousPaint<30)return true;
      previousPaint=now;
      const {ctx,w,h}=surface;if(!w||!h)return false;
      const data=ChordAudio.readSpectrum(), height=h-15, left=22, right=w-5,step=(right-left)/count;
      const x=hz=>left+(right-left)*Math.log(hz/20)/Math.log(1000);
      const y=db=>1+(height-2)*(db/floor);
      ctx.fillStyle=black;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=gray;
      ctx.font='9px monospace';ctx.textAlign='right';ctx.textBaseline='middle';
      for(const db of [-60,-36,-12]){
        ctx.fillStyle=gray;ctx.fillRect(left,Math.round(y(db)),right-left,1);
        ctx.fillStyle=light;ctx.fillText(String(db),left-4,y(db));
      }
      ctx.fillStyle=gray;
      for(const hz of [100,1000,10000])ctx.fillRect(Math.round(x(hz)),1,1,height-1);
      let decay=false;
      for(let i=0;i<count;i++){
        const db=bandDb(data,edges[i],edges[i+1]);
        if(db>=peaks[i]){peaks[i]=db;raised[i]=now}
        else{
          const seconds=Math.max(0,now-Math.max(lastTime,raised[i]+hold.valueAsNumber*1000))/1000;
          peaks[i]=Math.max(db,peaks[i]-seconds*32);
        }
        const barX=Math.round(left+i*step),width=Math.max(1,Math.floor(step)-1),top=y(db);
        if(db>floor+.05){ctx.fillStyle=light;ctx.fillRect(barX,top,width,height-top)}
        if(peaks[i]>floor+.1){
          ctx.fillStyle=white;ctx.fillRect(barX,Math.max(0,y(peaks[i])-2),width,2);decay=true;
        }
      }
      ctx.fillStyle=light;ctx.font='10px monospace';ctx.textBaseline='bottom';
      for(const [hz,label] of [[20,'20 Hz'],[100,'100'],[1000,'1k'],[10000,'10k'],[20000,'20 kHz']]){
        if(hz===10000&&w<410)continue;
        ctx.textAlign=hz===20?'left':hz===20000?'right':'center';ctx.fillText(label,x(hz),h);
      }
      lastTime=now;return data!==null||decay;
    }
    function tick(now){timer=0;if(paint(now))timer=requestAnimationFrame(tick)}
    function wake(){if(!timer)timer=requestAnimationFrame(tick)}
    hold.oninput=()=>{output.textContent=hold.valueAsNumber.toFixed(1)+' s';wake()};
    window.addEventListener('atlas-audio-start',wake);
    return wake;
  }

  function rolls(){
    let surfaces=[],scales=[],snapshot,tracks=[],playing=false,volume=100;
    function draw(){
      if(!snapshot)return;
      const {now,frames,phrase}=snapshot,sec=60/phrase.bpm,seconds=limit(4*sec,1.2,4.8);
      const solo=tracks.some(t=>t.enabled&&t.solo);
      surfaces.forEach(({ctx,w,h},index)=>{
        if(!w||!h||!tracks[index])return;
        const t=tracks[index],part=phrase.tracks.find(v=>v.index===index);
        const sound=part?.sound??t.sound,role=part?.role??t.role;
        const audible=t.enabled&&(!solo||t.solo)&&t.volume>0&&volume>0;
        const scan=w*.69,pixels=w/seconds;
        const first=tracks.findIndex(t=>t.role==='melody');
        const lane=EnsembleRegisters.lane({...t,role},index===first);
        const id=[sound,lane,role,t.octaves].join('/');
        if(scales[index]?.id!==id){
          const p=EnsembleRegisters.instrument(sound);
          const center=limit(({low:40,middle:54,high:66,lead:78})[lane],p.low,p.high);
          scales[index]=role==='drums'?{id,lo:34,hi:54}:{id,lo:center-15,hi:center+15};
        }
        const range=scales[index],visible=[];
        ctx.fillStyle=white;ctx.fillRect(0,0,w,h);
        for(const frame of frames){
          if(frame.start>now+seconds||frame.start+frame.length+2<now-seconds)continue;
          for(const n of frame.parts.get(index)??[]){
            if(n.skipped)continue;
            const at=frame.start+n.start,{left,right}=noteEdges(now,at,n.duration,w,seconds);
            if(right<0||left>w)continue;
            visible.push({n,left,right,on:playing&&at<=now&&now<at+n.duration});
            range.lo=Math.min(range.lo,n.midi-1);range.hi=Math.max(range.hi,n.midi+1);
          }
        }
        const thick=limit(h*.075,3,6),band=thick+3;
        const y=pitch=>3+(range.hi-pitch)*(h-6-thick)/(range.hi-range.lo);
        ctx.fillStyle=light;
        for(let key=Math.ceil(range.lo/12)*12;key<=range.hi;key+=12)ctx.fillRect(0,Math.round(y(key)+thick/2),w,1);
        // 同一条时基用于左右相邻乐句；弱起保留谱面小节相位。
        for(const f of frames){
          const beat=60/f.phrase.bpm;
          const rel=(now-f.start)/beat,firstBeat=Math.max(0,Math.floor(rel-seconds/beat));
          for(let b=firstBeat;b*beat<f.length&&b<rel+seconds/beat+1;b++){
            const x=scan+(now-f.start-b*beat)*pixels;
            if(x>=0&&x<w)ctx.fillRect(Math.round(x),0,1,(b+f.phrase.beatOffset)%f.phrase.meter===0?h:5);
          }
        }
        ctx.fillStyle=light;ctx.fillRect(scan-band/2,0,band,h);
        for(const {n,left,right,on} of visible){
          ctx.fillStyle=!audible?light:on?black:gray;
          ctx.fillRect(left,Math.round(y(n.midi)),Math.max(2,right-left),thick);
        }
        ctx.fillStyle=black;ctx.fillRect(Math.round(scan),0,1,h);
      });
    }
    return {
      bind(nodes){
        for(const s of surfaces)s.disconnect();
        surfaces=Array.from(nodes,c=>canvasSurface(c,draw));scales=[];draw();
      },
      render(view,desks,active,master){
        snapshot=view;tracks=desks;playing=active;volume=master;draw();
      }
    };
  }
  window.StudioMonitors={windowStart,noteEdges,bandDb,fifths,spectrum,rolls};
})();
