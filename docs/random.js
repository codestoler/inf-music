// 可重放的 32 位随机序列（Mulberry32）。各作曲模块和音轨持有各自的实例，
// 编辑单轨不会消耗其他声部的随机数。纯函数，无音频、DOM 或其他模块依赖。
// 原算法作者 Tommy Ettinger，https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
(() => {
  'use strict';
  function random(seed) {
    let state = Number(seed) >>> 0;
    const next=() => {
      state = (state+0x6D2B79F5)>>>0;
      let x = Math.imul(state^(state>>>15),1|state);
      x ^= x+Math.imul(x^(x>>>7),61|x);
      return ((x^(x>>>14))>>>0)/4294967296;
    };
    next.snapshot=()=>state;
    return next;
  }

  window.MusicRandom={create:random};
})();
