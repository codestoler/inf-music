(() => {
  'use strict';
  const programs = {
    nylon: 'acoustic_guitar_nylon',
    piano: 'acoustic_grand_piano',
    cello: 'cello',
    steel: 'acoustic_guitar_steel',harp:'orchestral_harp',
    horn: 'french_horn', violin:'violin', clarinet:'clarinet', bass:'acoustic_bass',
    synthbass:'synth_bass_1', musicbox:'music_box', jazzkit:'jazzkit', rockkit:'rockkit', tr808:'tr808'
  };
  // Envelope times are seconds. Sample attacks are retained; the additional
  // ramp removes clicks. Softer playing also rounds off the upper harmonics.
  const expression = {
    nylon: {attack:.004, release:.16, curve:1.20, softHz:2600, loudHz:13500},
    steel: {attack:.003, release:.21, curve:1.27, softHz:3300, loudHz:17600},
    piano: {attack:.002, release:.19, curve:1.48, softHz:2300, loudHz:16800},
    cello: {attack:.016, release:.23, curve:1.12, softHz:2400, loudHz:11700},
    horn:  {attack:.022, release:.26, curve:1.32, softHz:1800, loudHz:11200}
  };
  expression.violin={...expression.cello,attack:.023};
  expression.clarinet={...expression.horn,release:.15};
  expression.bass={...expression.nylon,release:.12};
  expression.harp={attack:.003,release:.38,curve:1.25,softHz:3000,loudHz:15500};
  expression.musicbox={attack:.003,release:.32,curve:1.20,softHz:2700,loudHz:12000};
  expression.synthbass={attack:.006,release:.14,curve:1.12,softHz:560,loudHz:4400};
  expression.tr808=expression.jazzkit=expression.rockkit={attack:.001,release:.12,curve:1.05,softHz:7300,loudHz:19000};
  for(const patch of window.AtlasGM?.entries.keys()||[]){
    programs[patch]=patch;
    expression[patch]={attack:.002,release:.025,curve:1,softHz:18000,loudHz:20000};
  }
  const nativePatch=id=>window.AtlasGM?.entries.has(id);
  const isDrum=program=>['jazzkit','rockkit','tr808'].includes(program);
  const assets = new URL('assets/', document.currentScript.src);
  const banks = new Map();
  const decoded = new Map();
  const voices = new Set();
  const cacheLimit = 56;
  let masterFader,volume=100;
  try{const saved=localStorage.getItem('chord-atlas-volume');if(saved!==null)setVolume(Number(saved))}catch{}
  let context, master, currentTransport, generation = 0;

  function releaseVoice(voice, natural = false) {
    if (!voices.has(voice) || voice.stopped) return;
    if (!natural) voice.stopped = true;
    const {source, gain, start} = voice;
    const now = context.currentTime;
    if (now <= start) {
      source.stop(now);
      return;
    }
    if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
    else {
      const level = gain.gain.value;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(level, now);
    }
    const tail = natural ? Math.min(voice.tail, .06 + (now-start)*.75) : Math.min(.16,voice.tail);
    gain.gain.setTargetAtTime(0, now, tail/5);
    source.stop(now + tail + .002);
  }

  function stop() {
    generation++;
    currentTransport?.stop();
    for (const voice of voices) releaseVoice(voice);
  }

  function loadBank(program) {
    if(nativePatch(program))return Promise.resolve(null);
    if (!banks.has(program)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL(program + '.js', assets);
        script.onload = () => {
          if(isDrum(program)&&window.DrumSamples?.[program]){resolve(window.DrumSamples[program]);return}
          const bank = window.MIDI?.Soundfont?.[program];
          if (!bank) { reject(new Error('音色文件内容不完整')); return; }
          const notes = Object.entries(bank).map(([name, url]) => {
            const [, letter, accidental, octave] = name.match(/^([A-G])([b#]?)(-?\d+)$/);
            const natural = {C:0, D:2, E:4, F:5, G:7, A:9, B:11}[letter];
            const correction = accidental === 'b' ? -1 : accidental === '#' ? 1 : 0;
            return {midi:(Number(octave) + 1) * 12 + natural + correction, url};
          });
          // The upstream horn bank has silent samples above C7.
          resolve(program === 'french_horn' ? notes.filter(note => note.midi <= 96) : notes);
        };
        script.onerror = () => reject(new Error('找不到本地音色文件，请完整解压网页文件夹'));
        document.head.appendChild(script);
      }).catch(error => { banks.delete(program); throw error; });
      banks.set(program, promise);
    }
    return banks.get(program);
  }

  // Match waveform phase in the steady part of the sustained sample, then
  // crossfade into the material immediately preceding the repeat point.
  function prepareLoop(buffer) {
    const signal = buffer.getChannelData(0);
    const sr = buffer.sampleRate;
    const left = Math.round(sr * 1.1);
    const middle = Math.round(sr * 2.25);
    const blend = Math.round(sr * 0.075);
    let best = -Infinity, right = middle;
    for (let pos = middle; pos < middle + Math.round(sr * 0.05); pos++) {
      let xy = 0, yy = 0;
      for (let i = 1; i <= blend; i += 47) {
        const y = signal[pos-i];
        xy += signal[left-i] * y;
        yy += y * y;
      }
      const score = xy / Math.sqrt(yy + 1e-15);
      if (score > best) { best = score; right = pos; }
    }
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < blend; i++) {
        const mix = (1 - Math.cos(Math.PI*i/(blend-1))) / 2;
        samples[right-blend+i] = samples[right-blend+i] * (1-mix) + samples[left-blend+i] * mix;
      }
    }
    return {start:left/sr, end:right/sr};
  }

  function decode(program, sample) {
    const key = program + ':' + sample.midi;
    if (decoded.has(key)) {
      const result = decoded.get(key);
      decoded.delete(key);
      decoded.set(key, result);
      return result;
    }
    const binary = atob(sample.url.slice(sample.url.indexOf(',') + 1));
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    const result = context.decodeAudioData(bytes.buffer).then(buffer => {
      if(isDrum(program)){
        let peak=.001;
        for(let c=0;c<buffer.numberOfChannels;c++){
          const wave=buffer.getChannelData(c);
          for(let i=0;i<wave.length;i++)peak=Math.max(peak,Math.abs(wave[i]));
        }
        for(let c=0;c<buffer.numberOfChannels;c++){
          const wave=buffer.getChannelData(c),scale=.82/peak;
          for(let i=0;i<wave.length;i++)wave[i]*=scale;
        }
      }
      return {
      buffer,
      loop: ['cello','french_horn','violin','clarinet','synth_bass_1'].includes(program)&&buffer.duration>2.4 ? prepareLoop(buffer) : null
      };
    }).catch(error => {
      decoded.delete(key);
      throw error;
    });
    decoded.set(key, result);
    if (decoded.size > cacheLimit) decoded.delete(decoded.keys().next().value);
    return result;
  }

  function activate() {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      master = context.createDynamicsCompressor();
      master.threshold.value = -10;
      master.knee.value = 9;
      master.ratio.value = 5;
      masterFader=context.createGain();masterFader.gain.value=volume/100;
      master.connect(masterFader);masterFader.connect(context.destination);
    }
    return context.resume();
  }

  async function prepare(program, notes, event) {
    if(nativePatch(program))return AtlasGM.render(context,program,event);
    const sample = notes.reduce((best, n) =>
      Math.abs(n.midi-event.midi) < Math.abs(best.midi-event.midi) ? n : best);
    return {...event, sample, ...await decode(program, sample)};
  }

  // 从总推子之后分接频谱。分析支路不参与主输出增益，也不创建第二条可听信号。
  let analyser,spectrum,lastOutputEnd=-Infinity;
  function readSpectrum(){
    if(!context||context.state!=='running'||(!voices.size&&context.currentTime>lastOutputEnd+.3))return null;
    if(!analyser){
      analyser=context.createAnalyser();analyser.fftSize=8192;analyser.smoothingTimeConstant=.48;
      masterFader.connect(analyser);
      spectrum={bins:new Float32Array(analyser.frequencyBinCount),binHz:context.sampleRate/analyser.fftSize};
    }
    analyser.getFloatFrequencyData(spectrum.bins);return spectrum;
  }
  function outputTime(){
    const stamp=context.getOutputTimestamp?.();
    if(context.state==='running'&&stamp?.performanceTime>0)
      return Math.min(context.currentTime,stamp.contextTime+Math.max(0,performance.now()-stamp.performanceTime)/1000);
    return Math.max(0,context.currentTime-(context.outputLatency||context.baseLatency||0));
  }
  function setVolume(percent){
    if(!Number.isFinite(percent))return;
    volume=Math.max(0,Math.min(100,percent));
    if(masterFader)masterFader.gain.setTargetAtTime(volume/100,context.currentTime,.016);
  }
  // 两个短反射共用同一轨道的声像、静音和推子，也用于独立试听。
  const rooms=new WeakMap();
  function reflections(output){
    if(rooms.has(output))return rooms.get(output).input;
    const input=context.createBiquadFilter(),nodes=[input];
    input.type='lowpass';input.frequency.value=3300;input.Q.value=.5;
    for(const [seconds,level] of [[.022,.68],[.047,.36]]){
      const delay=context.createDelay(.06),gain=context.createGain();
      delay.delayTime.value=seconds;gain.gain.value=level;
      input.connect(delay);delay.connect(gain);gain.connect(output);nodes.push(delay,gain);
    }
    rooms.set(output,{input,nodes});return input;
  }
  function releaseRoom(output){
    for(const node of rooms.get(output)?.nodes??[])node.disconnect();
    rooms.delete(output);
  }
  function startVoice(event, start, level, group, output=master) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    const profile = event.profile;
    const velocity = event.velocity;
    const tail = profile.release * (.76 + .24*velocity)*(event.gesture?.releaseScale??1);
    const voice = {source, gain, start, tail};
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = .55;
    const g=event.gesture;
    const cutoff=Math.min(context.sampleRate*.475,(profile.softHz+(profile.loudHz-profile.softHz)*velocity**1.35)*
      (g?.color==null?1:.26+.85*g.color));
    tone.frequency.setValueAtTime(cutoff,start);
    level *= event.native?2.4:velocity**profile.curve;
    source.buffer = event.buffer;
    source.playbackRate.value = 2 ** ((event.midi - event.sample.midi) / 12);
    const end = start + (event.native?event.buffer.duration:event.duration);
    if (event.loop && (event.duration + tail) * source.playbackRate.value >= event.loop.end) {
      source.loop = true;
      source.loopStart = event.loop.start;
      source.loopEnd = event.loop.end;
    }
    gain.gain.setValueAtTime(0, start);
    const attackEnd = start + Math.min(profile.attack*(g?.attackScale??1), event.duration/2);
    gain.gain.linearRampToValueAtTime(level, attackEnd);
    const sampleEnd = start + event.buffer.duration / source.playbackRate.value;
    const release = source.loop ? end : Math.min(end, sampleEnd - Math.min(tail, .12));
    if (Number.isFinite(release)) {
      const final=Math.max(attackEnd,release);
      if(g?.end!=null&&final-attackEnd>.075){
        // 运弓与呼气时，长音的中段继续发展。SF3 的采样尾音在松键后自然衰减。
        const sustainEnd=Math.min(final,start+event.duration);
        const swell=attackEnd+(sustainEnd-attackEnd)*.43;
        gain.gain.linearRampToValueAtTime(level*g.body,swell);
        gain.gain.linearRampToValueAtTime(level*g.end,sustainEnd);
        tone.frequency.linearRampToValueAtTime(Math.min(context.sampleRate*.475,cutoff*g.body),swell);
        tone.frequency.linearRampToValueAtTime(cutoff*Math.min(1,g.end),sustainEnd);
      }else gain.gain.setValueAtTime(level,final);
      gain.gain.setTargetAtTime(0, Math.max(attackEnd, release), tail/5);
    }
    source.connect(tone);
    tone.connect(gain);
    gain.connect(output);
    let send;
    if(g?.space>0){
      send=context.createGain();send.gain.value=g.space;
      gain.connect(send);send.connect(reflections(output));
    }
    source.onended = () => {
      voices.delete(voice);lastOutputEnd=context.currentTime;
      group?.delete(voice);
      source.disconnect();
      send?.disconnect();tone.disconnect();
      gain.disconnect();
    };
    const first=voices.size===0;
    voices.add(voice);
    if(first)window.dispatchEvent(new Event('atlas-audio-start'));
    group?.add(voice);
    source.start(start);
    if (Number.isFinite(end)) source.stop(end + tail);
  }

  function hold(instrument, midiArray, velocity = 0.8) {
    const program = programs[instrument];
    const keys = [...new Set(midiArray)].filter(midi => Number.isInteger(midi) && midi >= 0 && midi <= 127);
    if (!program || !keys.length || !Number.isFinite(velocity) || velocity <= 0) return () => {};
    const token = generation;
    const group = new Set();
    let released = false;
    const active = () => !released && token === generation;
    async function startGroup() {
      await activate();
      if (!active()) return;
      const notes = await loadBank(program);
      if (!active()) return;
      const prepared = await Promise.all(keys.map(midi => prepare(program, notes, {
        midi, duration:Infinity, velocity:Math.min(1, velocity), profile:expression[instrument]
      })));
      if (!active()) return;
      const start = context.currentTime + 0.004;
      const level = 1.8 / Math.sqrt(keys.length);
      for (const event of prepared) startVoice(event, start, level, group);
    }
    startGroup().catch(error => {
      if (active()) window.dispatchEvent(new CustomEvent('chordaudioerror', {detail:error}));
    });
    return () => {
      if (released) return;
      released = true;
      for (const voice of group) releaseVoice(voice, true);
    };
  }

  async function play(instrument, events) {
    const program = programs[instrument];
    if (!program || !events.length) throw new Error('请选择音色与和弦');
    stop();
    const token = generation;
    await activate();
    const notes = await loadBank(program);
    if (token !== generation) return;
    const prepared = await Promise.all(events.map(event => prepare(program, notes, {
      ...event, velocity:Math.min(1, Math.max(0,event.velocity ?? 1)), profile:expression[instrument]
    })));
    if (token !== generation) return;
    const origin = context.currentTime + 0.035;
    for (const event of prepared) {
      const simultaneous = prepared.filter(other =>
        other.start <= event.start && event.start < other.start + other.duration).length;
      const level = 1.8 / Math.sqrt(Math.max(1, simultaneous));
      startVoice(event, origin + event.start, level);
    }
  }
  let previewToken=0;
  const previewGroup=new Set();
  async function preview(instrument,options={}){
    const id=++previewToken, transportVersion=generation;
    for(const voice of previewGroup)releaseVoice(voice);
    if(instrument==='auto')instrument='jazzkit';
    const program=programs[instrument],drums=isDrum(program)||window.AtlasGM?.entries.get(program)?.bank===128;
    await activate();
    const bank=await loadBank(program);
    const p=window.EnsembleRegisters?.instrument(instrument);
    const guitar=!drums&&p?.family==='guitar';
    const root=p?Math.round((Math.max(p.lo,Math.min(p.hi-7,(p.low+p.high)/2-4)))/12)*12:60;
    const keys=drums?[36,42,38]:guitar?[root,root+4,root+7,root+7,root+4,root]:[root,root+4,root+7];
    const notes=await Promise.all(keys.map(async (midi,i)=>{
      const event={midi,start:guitar?Math.floor(i/3)*.55+i%3*.014:i*.22,duration:.44,
        velocity:Math.min(1,(guitar?.82-.06*(i%3):.78)*2**(((options.touch??50)/100-.5)*1.2)),profile:expression[instrument]};
      if(guitar)event.gesture=EnsemblePerformance.pluck(options.guitarColor,.88,0);
      if(!isDrum(program))return prepare(program,bank,event);
      return {...event,sample:{midi},...await decode(program,{midi:'preview'+midi,url:bank[midi][1][0]})};
    }));
    if(id!==previewToken||transportVersion!==generation)return;
    const start=context.currentTime+.015;
    for(const event of notes)startVoice(event,start+event.start,.85,previewGroup);
  }

  async function preload(instrument, midiArray) {
    const program = programs[instrument];
    await activate();
    const notes = await loadBank(program);
    await Promise.all([...new Set(midiArray)].map(midi => prepare(program, notes, {midi})));
  }

  function orderedEvents(instrument, events, length) {
    if (!programs[instrument] || !Array.isArray(events) || !Number.isFinite(length) || length < .02)
      throw new Error('请选择音色并提供有效的播放时长');
    return events.map(event => {
      const {midi, start, duration, velocity = .8} = event;
      if (!Number.isInteger(midi) || midi < 0 || midi > 127 || !Number.isFinite(start) ||
          start < 0 || start >= length || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(velocity))
        throw new Error('音符音高、起点、时值或力度超出范围');
      return {...event,midi,start,duration,velocity:Math.max(0,Math.min(1,velocity)),profile:expression[instrument]};
    }).sort((a,b) => a.start-b.start);

  }

  function attackGains(ordered) {
    // Count the notes sounding at each attack, including simultaneous entries.
    const endings = ordered.map(e=>e.start+e.duration).sort((a,b)=>a-b);
    const gains = [];
    let finished = 0;
    for (let i=0; i<ordered.length;) {
      const time=ordered[i].attack??ordered[i].start;
      let next=i+1;
      while (next<ordered.length && (ordered[next].attack??ordered[next].start)===time) next++;
      while (finished<endings.length && endings[finished]<=time) finished++;
      const gain=1.8/Math.sqrt(next-finished);
      while (i<next) gains[i++]=gain;
    }
    return gains;
  }

  async function sequence(instrument, events, options = {}) {
    const {length, loop = false, onStep, onEnd, startAt = 0} = options;
    if (!Number.isFinite(startAt) || startAt < 0 || startAt >= length) throw new Error('起播位置超出曲目范围');
    const program = programs[instrument];
    const ordered = orderedEvents(instrument, events, length);
    if (!ordered.length) throw new Error('请提供至少一个音符');
    stop();
    const token = generation;
    await activate();
    if (generation !== token) return null;
    const bank = await loadBank(program);
    if (generation !== token) return null;
    const prepared = await Promise.all(ordered.map(event=>prepare(program, bank, event)));
    if (generation !== token) return null;
    const steps = [...new Set(ordered.map(event=>event.start))];
    const gains = attackGains(ordered);
    const firstAttack = context.currentTime + .035;
    const origin = firstAttack - startAt;
    const group = new Set();
    let index = 0, cycle = 0, lastStep = -1, lastCycle = -1, timer, frozenTime;
    while (index < prepared.length && prepared[index].start < startAt) {
      const event = prepared[index];
      const remaining = event.start + event.duration - startAt;
      if (remaining > .015 && event.velocity > 0) startVoice({...event,duration:remaining},firstAttack,gains[index],group);
      index++;
    }
    if (index === prepared.length) { index = 0; cycle = 1; }
    function elapsed() { return frozenTime ?? Math.max(startAt,context.currentTime-origin); }
    function position() { return loop ? elapsed() % length : Math.min(length,elapsed()); }
    function finish(natural) {
      if (frozenTime !== undefined) return;
      frozenTime = natural ? length : elapsed();
      clearInterval(timer);
      if (currentTransport === transport) currentTransport = null;
      if (!natural) for (const voice of group) releaseVoice(voice);
      if (natural) onEnd?.();
    }
    const transport = {elapsed, position, stop:()=>finish(false)};
    currentTransport = transport;
    function tick() {
      const now = context.currentTime;
      const age = now - origin;
      if (!loop && age >= length) { finish(true); return; }
      // Absolute cycle offsets retain the original grid after a throttled
      // browser timer. Drop missed attacks rather than bunching them together.
      if (loop && cycle < Math.floor(age / length)) {
        cycle = Math.floor(age / length);
        index = 0;
      }
      while (loop || cycle === 0) {
        const event = prepared[index];
        const start = origin + cycle * length + event.start;
        if (start > now + 1.25) break;
        if (start >= now - .015 && event.velocity > 0) startVoice(event, Math.max(now,start), gains[index], group);
        if (++index === prepared.length) { index = 0; cycle++; }
      }
      if (!onStep || age < 0) return;
      const currentCycle = loop ? Math.floor(age / length) : 0;
      const offset = loop ? age % length : age;
      let step = steps.length - 1;
      while (step >= 0 && steps[step] > offset) step--;
      if (step >= 0 && (step !== lastStep || currentCycle !== lastCycle)) {
        lastCycle = currentCycle;
        lastStep = step;
        onStep(step,currentCycle);
      }
    }
    timer = setInterval(tick,20);
    tick();
    return transport;
  }
  // Prepare the next phrase close to its boundary so mixer edits reach it.
  // Leave a larger lead time for instruments that take longer to render.
  async function stream(instrument, nextPhrase, {onError,trackMix=[]} = {}) {
    const program = programs[instrument];
    if (!program || typeof nextPhrase !== 'function') throw new Error('请选择音色并提供乐句生成器');
    stop();
    const token = generation;
    const queue = [], recentViews=[];
    let displayTime=0;
    const group = new Set();
    const horizon = 1.25;
    let timer, stopped = false, building = false, finalSnapshot;
    let prepareAhead=4;
    const buses=new Map();
    function bus(index){
      if(!buses.has(index)){
        const initial=trackMix[index];
        const state={node:context.createGain(),pan:context.createStereoPanner(),
          enabled:initial?.enabled!==false&&(!trackMix.some(t=>t.solo&&t.enabled)||initial?.solo),volume:initial?.volume??100};
        state.pan.pan.value=(initial?.pan??0)/100;
        state.node.gain.value=state.enabled?state.volume/100:0;
        state.node.connect(state.pan);state.pan.connect(master);
        buses.set(index,state);
      }
      return buses.get(index);
    }
    function updateGain(state){
      const gain=state.node.gain, now=context.currentTime;
      const target=state.enabled?state.volume/100:0;
      if(gain.cancelAndHoldAtTime){
        gain.cancelAndHoldAtTime(now);
        gain.linearRampToValueAtTime(target,now+.025);
      }else gain.setTargetAtTime(target,now,.008);
    }
    function setTrackEnabled(index,enabled){
      if(stopped)return;
      const state=bus(index);state.enabled=enabled;updateGain(state);
    }
    function setTrackPan(index,percent){
      if(!stopped&&Number.isFinite(percent))bus(index).pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,percent/100)),context.currentTime,.012);
    }
    function setTrackVolume(index,percent){
      if(stopped||!Number.isFinite(percent))return;
      const state=bus(index);state.volume=Math.max(0,Math.min(150,percent));updateGain(state);
    }
    const active = () => !stopped && token === generation;
    async function build(index) {
      const requested=performance.now();
      const phrase=nextPhrase(),{length}=phrase;
      const tracks=phrase.tracks||[{sound:instrument,events:phrase.events},phrase.melody].filter(Boolean);
      const prepared=await Promise.all(tracks.map(async track=>{
        const program=programs[track.sound], ordered=orderedEvents(track.sound,track.events,length);
        if(!ordered.length)return [];
        const bank=await loadBank(program);
        // Normalize each desk's polyphony independently. A muted drum fill
        // must never turn down the sustained notes on another desk.
        const levels=attackGains(ordered), headroom=trackMix.length>1 ? .62 : 1;
        // Anchor drum round robins to the score so entering mid-piece uses the same takes.
        const rotations=new Map(), firstTake=(phrase.number??index)+(track.index??0);
        return Promise.all(ordered.map(async (event,n)=>{
          let note;
          if(isDrum(program)){
            const layer=event.velocity<.56?0:1, samples=bank[event.midi][layer];
            const group=program+':'+event.midi+':'+layer, take=rotations.get(group)??firstTake%samples.length;
            rotations.set(group,(take+1)%samples.length);
            const data=await decode(program,{midi:group+':'+take,url:samples[take]});
            note={...event,...data,sample:{midi:event.midi}};
          }else note=await prepare(program,bank,event);
          note.trackIndex=track.index;note.mixGain=levels[n]*headroom;
          return note;
        }));
      }));
      const notes=prepared.flat().sort((a,b)=>a.start-b.start);
      prepareAhead=Math.max(4,Math.min(14,(performance.now()-requested)/1000*2.5+horizon));
      // 只把音高和排程时间交给画布，历史视图不保留采样缓冲区。
      const parts=new Map();
      for(const note of notes){
        const cue={midi:note.midi,start:note.start,duration:note.duration,velocity:note.velocity};
        note.cue=cue;
        if(!parts.has(note.trackIndex))parts.set(note.trackIndex,[]);
        parts.get(note.trackIndex).push(cue);
      }
      return {phrase,index,length,notes,cursor:0,start:0,view:{phrase,parts,index,length,start:0}};
    }
    function current() {
      if (finalSnapshot) return finalSnapshot;
      const now=Math.max(displayTime,outputTime()),frames=recentViews.concat(queue.map(f=>f.view));
      displayTime=now;
      let playing=frames[0];
      for(const frame of frames){
        if(frame.start>now)break;
        playing=frame;
      }
      return {phrase:playing.phrase,index:playing.index,now,frames,
        position:Math.max(0,Math.min(playing.length,now-playing.start))};
    }
    function finish() {
      if (stopped) return;
      finalSnapshot = current();
      stopped = true;
      clearInterval(timer);
      if (currentTransport === transport) currentTransport = null;
      for (const voice of group) releaseVoice(voice);
      queue.length = 0;
      setTimeout(()=>{for(const state of buses.values()){releaseRoom(state.node);state.node.disconnect();state.pan.disconnect()}buses.clear()},350);
    }
    const transport = {current,stop:finish,setTrackEnabled,setTrackVolume,setTrackPan};
    function schedule(now) {
      for (const frame of queue) {
        while (frame.cursor < frame.notes.length) {
          const i = frame.cursor;
          const event = frame.notes[i];
          const at = frame.start + event.start;
          if (at > now + horizon) return;
          frame.cursor++;
          if (at >= now-.015 && event.velocity > 0){
            const actual=Math.max(at,now);
            event.cue.start=actual-frame.start;
            startVoice(event,actual,event.mixGain,group,event.trackIndex===undefined?master:bus(event.trackIndex).node);
          }else event.cue.skipped=true;
        }
      }
    }
    async function prefetch() {
      if (building) return;
      building = true;
      try {
        while (active()) {
          const previous = queue[queue.length-1];
          const boundary = previous.start + previous.length;
          if (boundary > context.currentTime + prepareAhead) break;
          const next = await build(previous.index+1);
          if (!active()) return;
          // A suspended browser tab can miss the whole prefetched window.
          // Resume from this phrase rather than firing a backlog of attacks.
          next.start = boundary < context.currentTime-.015 ? context.currentTime+.035 : boundary;
          next.view.start=next.start;queue.push(next);
          schedule(context.currentTime);
        }
      } catch (error) {
        if (active()) {
          finish();
          if (onError) onError(error);
          else window.dispatchEvent(new CustomEvent('chordaudioerror',{detail:error}));
        }
      } finally { building = false; }
    }
    function tick() {
      if (!active()) return;
      const now = context.currentTime;
      while(queue.length>1&&queue[1].start<=now)recentViews.push(queue.shift().view);
      while(recentViews.length&&recentViews[0].start+recentViews[0].length<now-5)recentViews.shift();
      schedule(now);
      void prefetch();
    }
    try {
      await activate();
      if (!active()) return null;
      const first = await build(0);
      if (!active()) return null;
      first.start = context.currentTime+.035;
      first.view.start=first.start;queue.push(first);
    } catch (error) {
      if (!active()) return null;
      throw error;
    }
    currentTransport = transport;
    timer = setInterval(tick,20);
    tick();
    return transport;
  }
  window.ChordAudio = Object.freeze({readSpectrum,setVolume,play, hold, stop, preload, sequence, stream, preview});
})();
