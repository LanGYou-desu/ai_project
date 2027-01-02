(() => {
  const L = window.Lumen,
    audio = new L.HarborAudio(),
    bay = L.harbor(document.querySelector('canvas'), () => audio.playGreeting());
  const buttons = [...document.querySelectorAll('[data-mode]')],
    get = (id) => document.getElementById(id);
  let mode = 'dusk',
    paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function change(button) {
    mode = button.dataset.mode;
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn === button)));
    get('time').textContent = { dusk: '18:26', morning: '06:17', night: '22:04' }[mode];
    bay.set(mode, paused);
    audio.setMode(mode);
  }
  buttons.forEach((btn) => (btn.onclick = () => change(btn)));
  change(buttons[1]);
  function pause() {
    bay.pause(paused);
    get('pause').textContent = paused ? '播放' : '暂停';
    get('pause').setAttribute('aria-pressed', String(paused));
  }
  get('pause').onclick = () => {
    paused = !paused;
    pause();
  };
  pause();
  get('talk').onclick = bay.greet;
  get('sound').onclick = async () => {
    const button = get('sound');
    button.disabled = true;
    try {
      await audio.toggle(mode);
      button.textContent = audio.enabled ? '静音' : '开启声音';
      button.setAttribute('aria-pressed', String(audio.enabled));
    } finally {
      button.disabled = false;
    }
  };
  document.querySelector('input').oninput = (e) => audio.setVolume(e.target.value);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (/^[123]$/.test(e.key)) change(buttons[Number(e.key) - 1]);
    if (e.code === 'KeyM') get('sound').click();
    if (e.code === 'KeyH') document.body.classList.toggle('hide');
    if (e.key === 'Escape') bay.dismiss();
  });
})();
