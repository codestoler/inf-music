const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window=globalThis;
require('../docs/monitors.js');
const {windowStart,noteEdges,bandDb}=StudioMonitors;

test('整句每一个和弦都能进入十二格显示窗口',()=>{
  for(const count of [1,6,12,13,23,46]){
    for(let i=0;i<count;i++){
      const start=windowStart(i,count);
      assert(start>=0&&start<=i&&i<start+12);
      assert.equal(Math.min(count,start+12)-start,Math.min(count,12));
    }
  }
});

test('音符向右运动，起音和松键两端分别准时抵达扫描线',()=>{
  const start=25.73,duration=.625,w=400,seconds=2,scan=w*.69;
  const before=noteEdges(start-.25,start,duration,w,seconds);
  const on=noteEdges(start,start,duration,w,seconds);
  const held=noteEdges(start+.25,start,duration,w,seconds);
  const off=noteEdges(start+duration,start,duration,w,seconds);
  assert(before.right<scan);assert.equal(on.right,scan);
  assert(held.left<scan&&held.right>scan);assert.equal(off.left,scan);
  assert.equal(on.right-on.left,w*duration/seconds);
});

test('频谱按实际采样率定位频带，低频插值并屏蔽奈奎斯特频率以外的数据',()=>{
  for(const rate of [32000,44100,48000,96000]){
    const data={bins:new Float32Array(4096).fill(-Infinity),binHz:rate/8192};
    for(const freq of [50,1000,10000]){
      data.bins[Math.round(freq/data.binHz)]=-25;
      assert(bandDb(data,freq*.9,freq*1.1)>-80);
      assert.equal(bandDb(data,freq*1.3,freq*1.4),-84);
    }
    assert.equal(bandDb(data,rate/2,rate/2+100),-84);
    const idx=Math.floor(22/data.binHz);
    data.bins[idx]=-21;data.bins[idx+1]=-34;
    const center=(idx+.5)*data.binHz;
    assert(Math.abs(bandDb(data,center-.01,center+.01)+27.5)<.001);
  }
});
