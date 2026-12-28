(function () {
  var attempted = false;
  function statsReady() {
    var el = document.getElementById('studioStats');
    return !!(el && el.textContent && el.textContent.indexOf('—') === -1);
  }
  function showNote() {
    if (document.getElementById('studioBootNote') || statsReady()) return;
    var el = document.createElement('div');
    el.id = 'studioBootNote';
    el.textContent = '正在重新连接创作中心…如果长时间空白，请刷新页面。';
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;width:max-content;max-width:90vw;background:var(--panel);color:var(--ink);border:var(--frame);box-shadow:var(--lift);padding:10px 16px;font:16px/1.5 var(--pixel);';
    document.body.appendChild(el);
  }
  function retryModule() {
    if (attempted || statsReady()) return;
    attempted = true;
    showNote();
    var s = document.createElement('script');
    s.defer = true;
    s.src = '/js/studio.js?retry=' + Date.now();
    document.body.appendChild(s);
  }
  var clean = setInterval(function () {
    if (!statsReady()) return;
    var note = document.getElementById('studioBootNote');
    if (note) note.remove();
    clearInterval(clean);
  }, 400);
  setTimeout(retryModule, 1400);
  window.addEventListener('load', function () { setTimeout(retryModule, 900); });
  setTimeout(function () {
    if (statsReady()) return;
    if (sessionStorage.getItem('studioBootRetry') === '1') return;
    sessionStorage.setItem('studioBootRetry', '1');
    location.replace('/studio?reload=' + Date.now());
  }, 7500);
})();
