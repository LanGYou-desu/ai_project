'use strict';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const stage = $('stage');
const preview = $('viewer');
const names = { cat: '橘猫', dog: '小狗', flower: '向日葵', mountain: '雪山' };
const modeNames = {
  whole: '整像素',
  rgb: 'RGB分通道',
  hsv: 'HSV分通道',
  hsl: 'HSL分通道',
};
let source,
  renderer,
  controller,
  seconds = 4,
  position = 0;
let mode = 'whole',
  selected = null,
  selectedFile = null;
let animation = 0,
  loop = false,
  loadId = 0,
  noticeTimer;
// A page may remain alive in the browser's back/forward cache.
const downloads = new Map();
function releaseDownload(url) {
  clearTimeout(downloads.get(url));
  downloads.delete(url);
  URL.revokeObjectURL(url);
}
function temporaryImage(file, signal) {
  const url = URL.createObjectURL(file);
  const release = () => {
    signal.removeEventListener('abort', release);
    URL.revokeObjectURL(url);
  };
  signal.addEventListener('abort', release);
  return load(url, signal).finally(() => {
    if (!signal.aborted) release();
  });
}
const load = async (url, signal) => {
  const image = new Image();
  image.src = url;
  const stop = () => image.removeAttribute('src');
  signal?.addEventListener('abort', stop);
  try {
    await image.decode();
  } finally {
    signal?.removeEventListener('abort', stop);
  }
  return image;
};
function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 3000);
}
const assetsReady = load(targetURL).then((image) => {
  const guide = surface(image.naturalWidth, image.naturalHeight);
  guide.getContext('2d', { willReadFrequently: true }).drawImage(image, 0, 0);
  return guide;
});

for (const [key, label] of Object.entries(names)) {
  const button = document.createElement('button');
  button.title = '使用' + label + '示例';
  button.dataset.key = key;
  const image = new Image();
  image.alt = label;
  image.src = examples[key];
  button.append(image);
  button.onclick = () => selectImage(key);
  $('examples').append(button);
}

function imgInfo({ width, height }) {
  return width + ' × ' + height + ' · ' + (width * height).toLocaleString() + ' 像素';
}

async function selectImage(key, file) {
  if ($('progress').open) return;
  const id = ++loadId;
  controller?.abort();
  controller = new AbortController();
  pause();
  const { signal } = controller;
  for (const url of downloads.keys()) releaseDownload(url);
  clearTimeout(noticeTimer);
  $('notice').hidden = true;
  menu(false);
  $('save').disabled = true;
  $('start').disabled = true;
  stage.classList.toggle('loading', !!key);
  let photo;
  try {
    let result, thumbnail;
    if (key) {
      const [img, guide] = await Promise.all([
        file ? temporaryImage(file, signal) : load(examples[key], signal),
        assetsReady,
      ]);
      if (id !== loadId) return;
      if (img.naturalWidth * img.naturalHeight > 32000000)
        throw new RangeError('图片超过 3200 万像素，请换一张较小的图片');
      photo = surface(img.naturalWidth, img.naturalHeight);
      const ctx = photo.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const small = surface(
        Math.max(1, Math.round((photo.width * 240) / Math.max(photo.width, photo.height))),
        Math.max(1, Math.round((photo.height * 240) / Math.max(photo.width, photo.height))),
      );
      small.getContext('2d').drawImage(photo, 0, 0, small.width, small.height);
      thumbnail = small.toDataURL();
      small.width = small.height = 0;
      img.removeAttribute('src');
      const png = file?.type === 'image/png' ? await file.arrayBuffer() : null;
      if (id !== loadId) return;
      result = await plan(photo, guide, signal, png, mode);
      if (id !== loadId) return;
    }
    renderer?.dispose();
    selected = key;
    selectedFile = file;
    source = result;
    renderer = key ? makeRenderer(canvas, photo, result) : null;
    if (key) {
      $('thumb').src = thumbnail;
      $('thumb').title =
        result.width +
        ' × ' +
        result.height +
        ' · ' +
        (result.width * result.height).toLocaleString() +
        ' 个像素';
      $('info').textContent = imgInfo(result);
      if (result.same) notify('这张图只有一种颜色，重排后外观不会改变');
    } else {
      canvas.width = canvas.height = 0;
      $('thumb').removeAttribute('src');
      $('thumb').removeAttribute('title');
      $('info').textContent = '';
      $('file').value = '';
    }
    $('info').hidden = !key;
    $('prompt').hidden = !!key;
    for (const item of ['thumb', 'clear', 'replace']) $(item).hidden = !key;
    for (const b of $('examples').children) b.setAttribute('aria-pressed', b.dataset.key === key);
    stage.classList.toggle('reference', !key);
    paint(0);
    return true;
  } catch (err) {
    if (id === loadId && err.name !== 'AbortError') {
      console.error(err);
      if (id === loadId)
        notify(err instanceof RangeError ? err.message : '无法读取此图，请试试 JPG、PNG 或 WebP 图片');
    }
  } finally {
    if (photo) photo.width = photo.height = 0;
    if (id === loadId) {
      $('start').disabled = false;
      $('save').disabled = !source;
      stage.classList.remove('loading');
    }
  }
}

function updateModeButtons() {
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === mode);
}
async function switchMode(nextMode) {
  if (mode === nextMode || $('start').disabled) return;
  const previousMode = mode;
  const lastPosition = position;
  const playing = !!animation;
  mode = nextMode;
  updateModeButtons();
  if (selected) {
    const token = loadId + 1,
      sourceFile = selectedFile;
    const ok = await selectImage(selected, selectedFile);
    if (ok) {
      if (playing) play(0);
      else paint(lastPosition);
    } else if (selectedFile === sourceFile && token === loadId) {
      mode = previousMode;
      updateModeButtons();
    }
  }
}
for (const b of $('modes').children) b.onclick = () => switchMode(b.dataset.mode);
$('choose').onclick = () => $('file').click();
$('clear').onclick = () => selectImage(null);
function upload(file) {
  if (!file || (file.type && !file.type.startsWith('image/'))) return notify('请选择图片文件');
  selectImage('local', file);
}
$('file').onchange = (e) => {
  if (e.target.files.length) upload(e.target.files[0]);
  e.target.value = '';
};
document.addEventListener('paste', (e) => {
  if (e.clipboardData.files.length) upload(e.clipboardData.files[0]);
});
let dragDepth = 0;
document.addEventListener('dragenter', (e) => {
  if (e.dataTransfer.types.includes('Files') && ++dragDepth > 0) $('drop').hidden = false;
});
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) $('drop').hidden = true;
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('drop').hidden = true;
  dragDepth = 0;
  upload(e.dataTransfer.files[0]);
});

function timeLabel() {
  const now = Math.floor(seconds * position);
  if ($('time').dataset.clock !== now + '-' + seconds) {
    $('time').dataset.clock = now + '-' + seconds;
    $('time').innerHTML = '00:0' + now + ' <span>/ 00:0' + seconds + '</span>';
  }
  $('seek').setAttribute('aria-valuetext', (position * seconds).toFixed(2) + ' 秒，共 ' + seconds + ' 秒');
}
function paint(fraction) {
  position = Math.max(0, Math.min(1, fraction));
  renderer?.(position);
  $('seek').disabled = !renderer;
  $('seek').value = position * 1000;
  $('seek').style.setProperty('--pct', position * 100 + '%');
  timeLabel();
}
function playbackUI(playing) {
  const button = $('playBtn');
  button.title = playing ? '暂停' : '播放';
  button.setAttribute('aria-label', button.title);
  button.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  $('start').querySelector('span').textContent = playing ? '重新变身' : '开始变身';
}
function pause() {
  if (animation) cancelAnimationFrame(animation);
  animation = 0;
  playbackUI(false);
}
async function play(from = position) {
  if ($('start').disabled) return;
  if (!renderer && !(await selectImage('flower'))) return;
  if (!renderer || $('start').disabled) return;
  pause();
  if (from >= 1) from = 0;
  paint(from);
  playbackUI(true);
  const start = performance.now() - from * seconds * 1000;
  function tick(now) {
    let t = (now - start) / (seconds * 1000);
    if (loop) t %= 1;
    paint(t);
    if (t < 1) animation = requestAnimationFrame(tick);
    else pause();
  }
  animation = requestAnimationFrame(tick);
}
function toggle() {
  animation ? pause() : play();
}
$('playBtn').onclick = toggle;
$('start').onclick = () => {
  if (matchMedia('(max-width:820px)').matches)
    preview.scrollIntoView({ block: 'center', behavior: 'smooth' });
  play(0);
};
stage.onclick = toggle;
$('seek').oninput = (e) => {
  pause();
  paint(e.target.valueAsNumber / 1000);
};
$('repeat').onclick = () => {
  loop = !loop;
  $('repeat').setAttribute('aria-pressed', loop);
  $('repeat').title = loop ? '关闭循环播放' : '循环播放';
};
for (const b of $('times').children)
  b.onclick = () => {
    seconds = Number(b.dataset.sec);
    for (const other of $('times').children) other.setAttribute('aria-pressed', other === b);
    timeLabel();
    if (animation) play();
  };
$('zoom').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (preview.classList.contains('expanded')) return preview.classList.remove('expanded');
  try {
    await preview.requestFullscreen();
  } catch {
    preview.classList.add('expanded');
  }
};
function updateZoom() {
  const expanded = document.fullscreenElement || preview.classList.contains('expanded');
  $('zoom').title = expanded ? '退出全屏' : '全屏预览';
  $('zoom').setAttribute('aria-label', $('zoom').title);
}
document.addEventListener('fullscreenchange', updateZoom);
new MutationObserver(updateZoom).observe(preview, { attributes: true, attributeFilter: ['class'] });
$('helpBtn').onclick = () => {
  pause();
  $('instructions').showModal();
};
$('instructions').querySelector('button').onclick = () => $('instructions').close();
$('instructions').onclick = (e) => {
  if (e.target === $('instructions')) $('instructions').close();
};
function menu(open) {
  $('options').hidden = !open;
  $('save').setAttribute('aria-expanded', open);
}
$('save').onclick = () => {
  pause();
  menu($('options').hidden);
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('.export')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') {
    menu(false);
    preview.classList.remove('expanded');
  }
  if (e.code === 'Space' && !e.repeat && !e.target.closest('button:focus-visible:not(#start,#playBtn)')) {
    e.preventDefault();
    toggle();
  }
});

function download(data, name) {
  const a = document.createElement('a');
  const isBlob = data instanceof Blob;
  a.href = isBlob ? URL.createObjectURL(data) : data;
  a.download = '奶蛙-' + name;
  document.body.append(a);
  a.click();
  a.remove();
  if (isBlob) {
    const url = a.href;
    downloads.set(url, setTimeout(releaseDownload, 30000, url));
  }
}
$('result').onclick = async () => {
  menu(false);
  pause();
  const picture = source;
  const { signal } = controller;
  if (!picture) return;
  $('save').disabled = true;
  try {
    const bytes = await encodeResult(picture, signal);
    if (signal.aborted) return;
    const resultMode = picture.mode || (picture.map.length > picture.width * picture.height ? 'rgb' : 'whole');
    download(new Blob([bytes], { type: 'image/png' }), (modeNames[resultMode] || '整像素') + '重排.png');
  } catch (err) {
    if (signal.aborted) return;
    console.error(err);
    notify('生成 PNG 失败，请重试');
  } finally {
    if (!signal.aborted && source === picture) $('save').disabled = !source;
  }
};
function whiteFrame(ctx, input) {
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(input, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
// GIF encoding stays off the UI thread. One frame at a time is transferred
// to bound memory use and make cancellation immediate, including on file://.
function encodeWorker() {
  const { GIFEncoder, quantize, applyPalette } = createGifEncoderLib();
  const gif = GIFEncoder();
  self.onmessage = ({ data: { pixels, width, height, last } }) => {
    const rgba = new Uint8Array(pixels);
    const sample = new Uint32Array(Math.ceil(rgba.length / 32));
    const full = new Uint32Array(pixels);
    for (let i = 0; i < sample.length; i++) sample[i] = full[i * 8];
    const palette = quantize(new Uint8Array(sample.buffer), 256);
    const index = applyPalette(rgba, palette);
    gif.writeFrame(index, width, height, { palette, delay: 40 });
    if (!last) return self.postMessage(null);
    gif.finish();
    const bytes = gif.bytes();
    self.postMessage(bytes, [bytes.buffer]);
  };
}
$('gif').onclick = () => exportAnimation(600);
$('compact').onclick = () => exportAnimation(320);
function exportAnimation(maxEdge) {
  menu(false);
  if (!source || $('progress').open) return;
  pause();
  const modal = $('progress');
  const count = seconds * 25;
  const scale = Math.min(1, maxEdge / Math.max(canvas.width, canvas.height));
  const width = Math.max(1, Math.round(canvas.width * scale));
  const height = Math.max(1, Math.round(canvas.height * scale));
  const output = surface(width, height);
  const ctx = output.getContext('2d', { willReadFrequently: true });
  const script = createGifEncoderLib.toString() + '\n(' + encodeWorker.toString() + ')();';
  const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
  let worker,
    index = 0;
  const originalPosition = position;
  function finish() {
    if (modal.oncancel !== finish) return;
    modal.oncancel = $('cancel').onclick = null;
    if (worker) {
      worker.onmessage = worker.onerror = null;
      worker.terminate();
    }
    output.width = output.height = 0;
    URL.revokeObjectURL(url);
    modal.close();
    paint(originalPosition);
  }
  function fail(err) {
    console.error(err);
    finish();
    notify('动图生成失败，请使用新版浏览器重试');
  }
  function next() {
    try {
      const percent = Math.round((index / count) * 100);
      modal.querySelector('output').textContent = percent + '%';
      modal.querySelector('progress').value = percent;
      renderer(index / (count - 1));
      whiteFrame(ctx, canvas);
      const pixels = ctx.getImageData(0, 0, width, height).data.buffer;
      worker.postMessage({ pixels, width, height, last: ++index === count }, [pixels]);
    } catch (err) {
      fail(err);
    }
  }
  modal.oncancel = finish;
  $('cancel').onclick = finish;
  try {
    modal.showModal();
    worker = new Worker(url);
    worker.onerror = fail;
    worker.onmessage = (e) => {
      if (!e.data) return next();
      finish();
      download(
        new Blob([e.data], { type: 'image/gif' }),
        (modeNames[mode] || '整像素') + '变身-' + seconds + '秒-' + maxEdge + '.gif',
      );
    };
    next();
  } catch (err) {
    fail(err);
  }
}
window.addEventListener('pagehide', () => {
  $('cancel').onclick?.();
  dragDepth = 0;
  $('drop').hidden = true;
  selectImage(null);
});
selectImage(null);
