(() => {
  const label = document.getElementById('offlineStatus');
  function status(message) {
    if (label) label.textContent = message;
  }
  if (location.protocol === 'file:') {
    status('当前使用本地离线版。');
    return;
  }
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    status('下载离线包后，解压并打开 index.html 即可播放。');
    return;
  }
  status('正在保存网页与内置音色…');
  const failed = () => status('浏览器未能保存离线版，可下载离线包。');
  navigator.serviceWorker.register('sw.js').then(registration => {
    const installing = registration.installing;
    if (installing) installing.addEventListener('statechange', () => {
      if (installing.state === 'redundant' && !registration.active) failed();
    });
    return navigator.serviceWorker.ready;
  }).then(() => status('网页和内置音色已保存，可断网重新打开。')).catch(failed);
})();
