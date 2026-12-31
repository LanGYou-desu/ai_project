'use strict';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// This worker receives a picture and an independent reference. It returns
// only the original pixels and an array of destination indices.
function arrangePixels({ rgba, width, height, guide, gw, gh, channels }) {
  const n = width * height;
  const src = new Uint32Array(n),
    dest = new Uint32Array(n),
    temp = new Uint32Array(n);
  const histogram = new Uint32Array(65536);
  const keys = new Uint16Array(n);

  // Stable counting sort: indices, including ties, are each visited once.
  function order(arr, begin, end, bins, identity = false) {
    histogram.fill(0, 0, bins);
    for (let i = begin; i < end; i++) histogram[keys[identity ? i : arr[i]]]++;
    let next = begin;
    for (let j = 0; j < bins; j++) {
      const count = histogram[j];
      histogram[j] = next;
      next += count;
    }
    for (let i = begin; i < end; i++) {
      const k = identity ? i : arr[i];
      temp[histogram[keys[k]]++] = k;
    }
    arr.set(temp.subarray(begin, end), begin);
  }

  // Prefer darker and warmer pixels for the body. Evaluate transparency
  // against white only to rank pixels; their stored RGBA values never change.
  let same = true,
    available = 0;
  const packed = new Uint32Array(rgba.buffer);
  for (let i = 0; i < n; i++) {
    const j = i * 4;
    const level = rgba[j] * -0.76 + rgba[j + 1] * 0.23 + rgba[j + 2] * 1.53;
    if (rgba[j + 3] > 30 && level < 124) available++;
    keys[i] = rgba[j + 3] === 0 ? 65535 : Math.round(32768 + (level - 127.5) * rgba[j + 3] * 0.39);
    if (packed[i] !== packed[0]) same = false;
  }
  const scale = Math.min(width / gw, height / gh);
  const top = (height - gh * scale) / 2,
    left = (width - gw * scale) / 2;
  if (channels) {
    const map = new Uint32Array(3 * n);
    // Three independent permutations. Transparent samples go to the pale
    // margins, and alpha moves with green to keep its histogram intact.
    for (let c = 0; c < 3; c++) {
      for (let i = 0; i < n; i++) {
        const j = i * 4;
        keys[i] = rgba[j + c] + (rgba[j + 3] === 0 ? 256 : 0);
      }
      order(src, 0, n, 512, true);
      for (let y = 0, i = 0; y < height; y++) {
        const row = Math.floor((y + 0.5 - top) / scale);
        const dy = (y + 0.5) / height - 0.36;
        for (let x = 0; x < width; x++, i++) {
          const col = Math.floor((x + 0.5 - left) / scale);
          const j = (row * gw + col) * 4;
          let tone;
          if (row >= 0 && col >= 0 && row < gh && col < gw && (guide[j + 2] < 176 || guide[j] < 145)) {
            const luma = guide[j] * 0.27 + guide[j + 1] * 0.6 + guide[j + 2] * 0.13;
            tone = (guide[j + c] * 0.58 + luma * 0.42) * 1.035;
          } else {
            const dx = (x + 0.5) / width - 0.5;
            tone = 288 - 340 * dx * dx - 285 * dy * dy;
          }
          keys[i] = Math.round(tone * 220);
        }
      }
      order(dest, 0, n, 65536, true);
      for (let i = 0; i < n; i++) map[c * n + src[i]] = dest[i];
    }
    return { rgba, width, height, map, same };
  }
  order(src, 0, n, 65536, true);

  // Sample the whole reference in contain mode. A smooth gradient in the
  // white margins gives the remaining pixels a spatial order as well.
  let body = 0;
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor((y + 0.5 - top) / scale);
    for (let x = 0; x < width; x++, i++) {
      const col = Math.floor((x + 0.5 - left) / scale);
      const j = (row * gw + col) * 4;
      if (row >= 0 && col >= 0 && row < gh && col < gw && (guide[j + 2] < 176 || guide[j] < 145)) {
        keys[i] = guide[j] * 32 + guide[j + 1] * 78 + guide[j + 2] * 16;
        body++;
      } else {
        const dx = (x + 0.5) / width - 0.5;
        keys[i] = 32768 + Math.floor((1 - (y + 0.5) / height) * 22500 + (1 - 4 * dx * dx) * 10200);
      }
    }
  }
  order(dest, 0, n, 65536, true);

  // Keep some darker colours in the surrounding vignette.
  const limit = Math.min(n, Math.max(body, Math.min(available, body * 1.85)));
  let a = 0,
    b = body;
  for (let i = 0; i < n; i++) {
    const f = limit ? i / limit : 1;
    if (a < body && (f < 0.06 || (f < 1 && a <= body * (0.11 + f * 0.89)))) temp[a++] = src[i];
    else if (b < n) temp[b++] = src[i];
    else temp[a++] = src[i];
  }
  src.set(temp);

  // Match tone inside each region, then sort close tones by warmth and
  // horizontal location. This avoids scattering unrelated colours as noise.
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const luma = rgba[j] * 0.26 + rgba[j + 1] * 0.62 + rgba[j + 2] * 0.12;
    keys[i] = 65535 - Math.round((255 - luma) * rgba[j + 3]);
  }
  order(src, 0, body, 65536);
  order(src, body, n, 65536);

  function bands(arr, bins) {
    for (const [start, end, steps] of [
      [0, body, 360],
      [body, n, 180],
    ]) {
      const step = Math.max(1, Math.ceil((end - start) / steps));
      for (let i = start; i < end; i += step) order(arr, i, Math.min(end, i + step), bins);
    }
  }
  for (let i = 0, j = 0; i < n; i++, j += 4) keys[i] = 255 + rgba[j] - rgba[j + 2];
  bands(src, 512);
  for (let i = 0; i < n; i++) keys[i] = Math.floor(((i % width) * 2048) / width);
  bands(dest, 2048);

  // Both lists are permutations of 0..n-1. No reference colour is copied.
  for (let i = 0; i < n; i++) temp[src[i]] = dest[i];
  return { rgba, width, height, map: temp, same };
}

function remap(rgba, map) {
  const input = new Uint32Array(rgba.buffer);
  const n = input.length;
  if (map.length === 3 * n) {
    const output = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
      output[4 * map[i]] = rgba[i * 4];
      output[4 * map[i + n] + 1] = rgba[i * 4 + 1];
      output[4 * map[i + n * 2] + 2] = rgba[i * 4 + 2];
      output[4 * map[i + n] + 3] = rgba[i * 4 + 3];
    }
    return output;
  }
  const result = new Uint32Array(map.length);
  for (let i = 0; i < map.length; i++) result[map[i]] = input[i];
  return new Uint8ClampedArray(result.buffer);
}

function runJob(code, input, transfer = [], signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('已取消', 'AbortError'));
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    let worker;
    function dispose() {
      if (worker) {
        worker.onmessage = worker.onerror = null;
        worker.terminate();
      }
      URL.revokeObjectURL(url);
      signal?.removeEventListener('abort', abort);
    }
    function abort() {
      dispose();
      reject(new DOMException('已取消', 'AbortError'));
    }
    try {
      worker = new Worker(url);
      signal?.addEventListener('abort', abort);
      worker.onmessage = (event) => {
        dispose();
        resolve(event.data);
      };
      worker.onerror = (event) => {
        dispose();
        reject(Error(event.message));
      };
      worker.postMessage(input, transfer);
    } catch (error) {
      dispose();
      reject(error);
    }
  });
}

function plan(photo, guide, signal, png, channels = false) {
  const { width, height } = photo;
  const rgba = photo.getContext('2d').getImageData(0, 0, width, height).data;
  const { data } = guide.getContext('2d').getImageData(0, 0, guide.width, guide.height);
  const job =
    pngLib.toString() +
    arrangePixels.toString() +
    `
    self.onmessage=({data})=>{
      // Canvas premultiplies alpha. Decode PNG directly to retain even the
      // hidden RGB channels of fully transparent pixels where possible.
      if(data.png){
        try{
          const codec=pngLib();
          const img=codec.decode(data.png);
          if(img.width===data.width&&img.height===data.height){
            if(img.palette?.[0].length===4)data.rgba.set(codec.convertIndexedToRgb(img));
            else if(img.depth===8&&img.channels===4)data.rgba.set(img.data);
            else if(img.depth===8&&img.channels===2){
              for(let j=0,k=0;j<img.data.length;j+=2,k+=4){
                data.rgba[k]=data.rgba[k+1]=data.rgba[k+2]=img.data[j];
                data.rgba[k+3]=img.data[j+1];
              }
            }
          }
        }catch{} // Other formats use the browser's decoded 8-bit RGBA data.
      }
      const answer=arrangePixels(data);
      self.postMessage(answer,[answer.map.buffer,answer.rgba.buffer]);
    };`;
  const buffers = [rgba.buffer, data.buffer];
  if (png) buffers.push(png);
  return runJob(
    job,
    { width, height, rgba, guide: data, gw: guide.width, gh: guide.height, png, channels },
    buffers,
    signal,
  );
}

function encodeResult({ rgba, map, width, height }, signal) {
  const job =
    pngLib.toString() +
    remap.toString() +
    `
    self.onmessage=({data:{rgba,map,width,height}})=>{
      const bytes=pngLib().encode({data:remap(rgba,map),width,height,channels:4,depth:8},{zlib:{level:3}});
      self.postMessage(bytes,[bytes.buffer]);
    };`;
  return runJob(job, { rgba, map, width, height }, [], signal);
}
