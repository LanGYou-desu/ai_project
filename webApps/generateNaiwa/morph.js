'use strict';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function rgbToHsv(r, g, b) {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const d = max - min;
  const v = max / 255;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, v, d];
}

function rgbToHsl(r, g, b) {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const d = max - min;
  const l = (max + min) / 510;
  const denom = 255 - Math.abs(max + min - 255);
  const s = d === 0 || denom === 0 ? 0 : d / denom;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, l, d];
}

function hsvToRgb(h, s, v) {
  const h6 = (h - Math.floor(h)) * 6;
  const sector = Math.floor(h6);
  const f = h6 - sector;
  const p = v * (1 - s),
    q = v * (1 - f * s),
    t = v * (1 - (1 - f) * s);
  let r, g, b;
  if (sector === 0) {
    r = v;
    g = t;
    b = p;
  } else if (sector === 1) {
    r = q;
    g = v;
    b = p;
  } else if (sector === 2) {
    r = p;
    g = v;
    b = t;
  } else if (sector === 3) {
    r = p;
    g = q;
    b = v;
  } else if (sector === 4) {
    r = t;
    g = p;
    b = v;
  } else {
    r = v;
    g = p;
    b = q;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const h6 = (h - Math.floor(h)) * 6;
  const sector = Math.floor(h6);
  const x = c * (1 - Math.abs((h6 % 2) - 1));
  const m = l - c * 0.5;
  let r, g, b;
  if (sector === 0) {
    r = c;
    g = x;
    b = 0;
  } else if (sector === 1) {
    r = x;
    g = c;
    b = 0;
  } else if (sector === 2) {
    r = 0;
    g = c;
    b = x;
  } else if (sector === 3) {
    r = 0;
    g = x;
    b = c;
  } else if (sector === 4) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// This worker receives a picture and an independent reference. It returns
// only the original pixels and an array of destination indices.
function arrangePixels({ rgba, width, height, guide, gw, gh, channels }) {
  const mode = channels === true ? 'rgb' : channels || 'whole';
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
  if (mode === 'rgb') {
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
    return { rgba, width, height, map, mode, same };
  }
  if (mode === 'hsv' || mode === 'hsl') {
    const map = new Uint32Array(3 * n);
    const toHSX = mode === 'hsv' ? rgbToHsv : rgbToHsl;
    // Three independent permutations for H, S, and V/L. Transparent samples
    // move to the pale halo around the body, with alpha following V/L.
    for (let c = 0; c < 3; c++) {
      for (let i = 0; i < n; i++) {
        const j = i * 4;
        const a = rgba[j + 3];
        const [h, s, vl, d] = toHSX(rgba[j], rgba[j + 1], rgba[j + 2]);
        if (c === 0) {
          if (a === 0) keys[i] = 65535;
          else if (d === 0) keys[i] = 56000;
          else {
            let dh = Math.abs(h - 0.1);
            if (dh > 0.5) dh = 1 - dh;
            keys[i] = Math.round(dh * 100000);
          }
        } else if (c === 1) {
          keys[i] = a === 0 ? 0 : 1 + Math.round(s * 65534);
        } else {
          keys[i] = a === 0 ? 65535 : Math.round(vl * 65534);
        }
      }
      order(src, 0, n, 65536, true);
      let body = 0;
      for (let y = 0, i = 0; y < height; y++) {
        const row = Math.floor((y + 0.5 - top) / scale);
        const dy = (y + 0.5) / height - 0.36;
        for (let x = 0; x < width; x++, i++) {
          const col = Math.floor((x + 0.5 - left) / scale);
          const j = (row * gw + col) * 4;
          const dx = (x + 0.5) / width - 0.5;
          const inBody = row >= 0 && col >= 0 && row < gh && col < gw && (guide[j + 2] < 176 || guide[j] < 145);
          if (c === 0) {
            if (inBody) {
              body++;
              const [ghue, gsat, , gd] = toHSX(guide[j], guide[j + 1], guide[j + 2]);
              if (gd === 0) keys[i] = 26000;
              else {
                let dh = Math.abs(ghue - 0.1);
                if (dh > 0.5) dh = 1 - dh;
                keys[i] = Math.round(dh * 50000 + (1 - gsat) * 4000);
              }
            } else {
              const tone = Math.max(0, 288 - 340 * dx * dx - 285 * dy * dy);
              keys[i] = Math.min(65535, Math.round(30000 + tone * 120));
            }
          } else if (c === 1) {
            let tone;
            if (inBody) {
              const [, gsat] = toHSX(guide[j], guide[j + 1], guide[j + 2]);
              const luma = (guide[j] * 0.27 + guide[j + 1] * 0.6 + guide[j + 2] * 0.13) / 255;
              const mix = mode === 'hsv' ? gsat * 0.85 + (1 - luma) * 0.15 : gsat * 0.72 + (1 - luma) * 0.28;
              tone = 32 + mix * 240;
            } else {
              tone = 340 * dx * dx + 285 * dy * dy;
            }
            keys[i] = Math.max(0, Math.min(65535, Math.round(tone * 220)));
          } else {
            let tone;
            if (inBody) {
              const [, , gvl] = toHSX(guide[j], guide[j + 1], guide[j + 2]);
              const luma = (guide[j] * 0.27 + guide[j + 1] * 0.6 + guide[j + 2] * 0.13) / 255;
              const mix = mode === 'hsv' ? gvl * 0.55 + luma * 0.45 : gvl * 0.72 + luma * 0.28;
              tone = mix * 255 * 1.035;
            } else {
              tone = 288 - 340 * dx * dx - 285 * dy * dy;
            }
            keys[i] = Math.max(0, Math.min(65535, Math.round(tone * 220)));
          }
        }
      }
      order(dest, 0, n, 65536, true);
      if (c === 0) {
        // Order close hue-distance bands by oriented hue vs spatial location so
        // hues on opposite sides of golden yellow stay smooth rather than speckled.
        function bandHue(arr, bins) {
          for (const [start, end, steps] of [
            [0, body, 140],
            [body, n, 80],
          ]) {
            const step = Math.max(1, Math.ceil((end - start) / steps));
            for (let i = start; i < end; i += step) order(arr, i, Math.min(end, i + step), bins);
          }
        }
        for (let i = 0; i < n; i++) {
          const j = i * 4;
          const [h, , , d] = toHSX(rgba[j], rgba[j + 1], rgba[j + 2]);
          const u = d === 0 ? 0.5 : (h + 0.4) % 1;
          keys[i] = Math.round(u * 2047);
        }
        bandHue(src, 2048);
        for (let i = 0; i < n; i++) {
          const x = i % width;
          const y = Math.floor(i / width);
          keys[i] = Math.floor(((x / width) * 0.8 + (y / height) * 0.2) * 2047);
        }
        bandHue(dest, 2048);
      }
      for (let i = 0; i < n; i++) map[c * n + src[i]] = dest[i];
    }
    return { rgba, width, height, map, mode, same };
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
  return { rgba, width, height, map: temp, mode: 'whole', same };
}

function remap(rgba, map, mode) {
  const input = new Uint32Array(rgba.buffer);
  const n = input.length;
  const resolved = mode || (map.length === 3 * n ? 'rgb' : 'whole');
  if (resolved === 'hsv' || resolved === 'hsl') {
    const toHSX = resolved === 'hsv' ? rgbToHsv : rgbToHsl;
    const fromHSX = resolved === 'hsv' ? hsvToRgb : hslToRgb;
    const H = new Float32Array(n),
      S = new Float32Array(n),
      VL = new Float32Array(n);
    const output = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const [h, s, vl] = toHSX(rgba[j], rgba[j + 1], rgba[j + 2]);
      H[map[i]] = h;
      S[map[i + n]] = s;
      VL[map[i + n * 2]] = vl;
      output[4 * map[i + n * 2] + 3] = rgba[j + 3];
    }
    for (let i = 0; i < n; i++) {
      const [r, g, b] = fromHSX(H[i], S[i], VL[i]);
      const j = i * 4;
      output[j] = r;
      output[j + 1] = g;
      output[j + 2] = b;
    }
    return output;
  }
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

function colorHelpersSource() {
  return rgbToHsv.toString() + rgbToHsl.toString() + hsvToRgb.toString() + hslToRgb.toString();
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

function plan(photo, guide, signal, png, channels = 'whole') {
  const { width, height } = photo;
  const rgba = photo.getContext('2d').getImageData(0, 0, width, height).data;
  const { data } = guide.getContext('2d').getImageData(0, 0, guide.width, guide.height);
  const job =
    pngLib.toString() +
    colorHelpersSource() +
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

function encodeResult({ rgba, map, width, height, mode }, signal) {
  const job =
    pngLib.toString() +
    colorHelpersSource() +
    remap.toString() +
    `
    self.onmessage=({data:{rgba,map,width,height,mode}})=>{
      const bytes=pngLib().encode({data:remap(rgba,map,mode),width,height,channels:4,depth:8},{zlib:{level:3}});
      self.postMessage(bytes,[bytes.buffer]);
    };`;
  return runJob(job, { rgba, map, width, height, mode }, [], signal);
}
