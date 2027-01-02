'use strict';

// Each animation point carries an actual source colour and the corresponding
// pair of pixel centres. Only the live preview is sampled on very large images.
function particles(result, limit) {
  const { width: w, height: h, map, rgba, tint } = result;
  const count = Math.min(map.length, limit);
  const stride = map.length / count;
  const data = new Float32Array(count * 8);
  const words = new Uint32Array(data.buffer);
  const bytes = tint ? new Uint8Array(data.buffer) : null;
  const pixels = new Uint32Array(rgba.buffer);
  let seed = 1859;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0, k = 0; i < count; i++, k += 8) {
    const a = Math.min(map.length - 1, Math.floor((i + random()) * stride));
    const b = map[a];
    const x = ((a % w) + 0.5) / w,
      y = (Math.floor(a / w) + 0.5) / h;
    const dx = ((b % w) + 0.5) / w,
      dy = (Math.floor(b / w) + 0.5) / h;
    data[k] = x;
    data[k + 1] = y;
    data[k + 2] = dx;
    data[k + 3] = dy;
    // A diagonal wave of particles leaves the source; a second wave settles.
    const delay = 0.055 + 0.21 * (0.35 * x + 0.65 * y) + 0.07 * random();
    const end = 0.59 + 0.24 * (0.35 * dx + 0.65 * dy) + 0.07 * random();
    data[k + 4] = delay;
    data[k + 5] = 1 / (end - delay);
    data[k + 6] = random() - 0.5;
    if (tint) {
      const j = a * 4;
      const o = (k + 7) * 4;
      tint(rgba[j], rgba[j + 1], rgba[j + 2], rgba[j + 3], bytes, o);
    } else {
      words[k + 7] = pixels[a] & (result.mask ?? 0xffffffff);
    }
  }
  return data;
}

function hardwareMotion(gl, data, size) {
  const program = gl.createProgram();
  function attach(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(
    gl.VERTEX_SHADER,
    `
    attribute vec4 path;
    attribute vec3 timing;
    attribute vec4 tint;
    uniform float t, size;
    varying vec4 color;
    void main(){
      float u=clamp((t-timing.x)*timing.y,0.,1.);
      float q=u*u*(3.-2.*u);
      float spread=4.*q*(1.-q);
      vec2 delta=path.zw-path.xy;
      vec2 arc=vec2(-delta.y,delta.x)*.37;
      arc+=vec2(timing.z*.27,(fract(timing.z*15.)-.5)*.35);
      vec2 p=mix(path.xy,path.zw,q)+arc*spread;
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
      gl_PointSize=size*(1.+1.35*smoothstep(.0,.38,spread));
      color=vec4(tint.rgb*tint.a,tint.a);
    }`,
  );
  attach(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    varying vec4 color;
    void main(){ if(color.a==0.)discard; gl_FragColor=color; }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [name, length, offset] of [
    ['path', 4, 0],
    ['timing', 3, 16],
    ['tint', 4, 28],
  ]) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    const packed = name === 'tint';
    gl.vertexAttribPointer(index, length, packed ? gl.UNSIGNED_BYTE : gl.FLOAT, packed, 32, offset);
  }
  gl.uniform1f(gl.getUniformLocation(program, 'size'), size);
  const time = gl.getUniformLocation(program, 't');
  const n = data.length / 8;
  return (t) => {
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(time, t);
    gl.drawArrays(gl.POINTS, 0, n);
  };
}

function softwareMotion(layer, result) {
  const { width: w, height: h } = layer;
  const ctx = layer.getContext('2d');
  const image = ctx.createImageData(w, h);
  const output = new Uint32Array(image.data.buffer);
  const data = particles(result, 180000),
    colors = new Uint32Array(data.buffer);
  const size = Math.max(2, Math.ceil(Math.sqrt((8 * w * h) / data.length)));
  return (t) => {
    output.fill(0);
    for (let k = 0; k < data.length; k += 8) {
      const u = Math.max(0, Math.min(1, (t - data[k + 4]) * data[k + 5]));
      const q = u * u * (3 - 2 * u);
      const spread = 4 * q * (1 - q);
      const dx = data[k + 2] - data[k],
        dy = data[k + 3] - data[k + 1],
        r = data[k + 6];
      const x = Math.floor((data[k] + q * dx + spread * (-0.37 * dy + 0.27 * r)) * w);
      const y = Math.floor(
        (data[k + 1] + q * dy + spread * (0.37 * dx + 0.35 * (15 * r - Math.floor(15 * r) - 0.5))) * h,
      );
      if (x < 0 || y < 0 || x >= w || y >= h || !(colors[k + 7] >>> 24)) continue;
      for (let j = y; j < Math.min(y + size, h); j++)
        for (let i = x; i < Math.min(x + size, w); i++) output[j * w + i] = colors[k + 7];
    }
    ctx.putImageData(image, 0, 0);
  };
}

function makeRenderer(canvas, photo, result) {
  const { rgba, width, height, map } = result;
  const mode = result.mode || (map.length > width * height ? 'rgb' : 'whole');
  const factor = Math.min(1, 1100 / Math.max(width, height));
  const w = (canvas.width = Math.max(1, Math.round(width * factor)));
  const h = (canvas.height = Math.max(1, Math.round(height * factor)));
  function snapshot() {
    const scaled = surface(w, h);
    scaled.getContext('2d').drawImage(photo, 0, 0, w, h);
    return scaled;
  }
  const initial = snapshot();
  photo.getContext('2d').putImageData(new ImageData(remap(rgba, map, mode), width, height), 0, 0);
  const final = snapshot();
  photo.width = 1;
  if (map.length > width * height) return splitRenderer(canvas, initial, final, result);
  return pointRenderer(canvas, initial, final, result);
}

function pointRenderer(canvas, initial, final, result, limit = 1200000) {
  const w = canvas.width,
    h = canvas.height;
  const ctx = canvas.getContext('2d');
  let layer = surface(w, h);
  const gl = layer.getContext('webgl', { alpha: true, antialias: false });
  let draw;
  if (gl) {
    const points = particles(result, limit);
    const size = Math.max(1, Math.ceil(Math.sqrt((w * h * 8) / points.length)));
    try {
      draw = hardwareMotion(gl, points, size);
    } catch (e) {
      console.warn('使用 CPU 绘制像素', e);
    }
  }
  let cpu = false;
  function render(t) {
    ctx.clearRect(0, 0, w, h);
    if (t <= 0.055 || t >= 0.9) {
      ctx.drawImage(t < 0.5 ? initial : final, 0, 0);
      return;
    }
    if (!draw || (!cpu && gl?.isContextLost())) {
      layer = surface(w, h);
      draw = softwareMotion(layer, result);
      cpu = true;
    }
    draw(t);
    ctx.drawImage(layer, 0, 0);
    // For sampled previews keep stationary areas at full display resolution.
    // Only the moving region is made of particles.
    function stationary(image, edge, side) {
      const a = ((edge - 0.35) / 0.65) * h,
        b = (edge / 0.65) * h;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, side);
      ctx.lineTo(w, side);
      ctx.lineTo(w, a);
      ctx.lineTo(0, b);
      ctx.clip();
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    }
    if (t < 0.265) stationary(initial, (t - 0.055) / 0.21, h);
    if (t > 0.66) stationary(final, (t - 0.66) / 0.24, 0);
  }
  render.dispose = () => gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return render;
}

// All three paths use the same layout. HSV/HSL samples keep their channel
// value while moving; H uses the colour wheel and the scalar planes use gray.
function hsxTint(mode, channel) {
  const convert = mode === 'hsv' ? rgbToHsv : rgbToHsl;
  return (r, g, b, a, out, offset) => {
    const values = convert(r, g, b);
    if (channel === 0 && values[3] !== 0) {
      const hue = hsvToRgb(values[0], 1, 1);
      out[offset] = hue[0];
      out[offset + 1] = hue[1];
      out[offset + 2] = hue[2];
    } else {
      const gray = channel === 0 ? 128 : Math.round(values[channel] * 255);
      out[offset] = out[offset + 1] = out[offset + 2] = gray;
    }
    out[offset + 3] = a;
  };
}

// Read the original component at each landing position. Converting the
// finished RGB image back to HSV/HSL loses hue at zero saturation or value.
function hsxFrame(result, inverse, tint, w, h, channel) {
  const { width, height, rgba, mode } = result;
  const plane = surface(w, h);
  const ctx = plane.getContext('2d');
  const image = ctx.createImageData(w, h);
  const pixels = image.data;
  for (let y = 0, o = 0; y < h; y++) {
    const row = Math.floor(((y + 0.5) * height) / h) * width;
    for (let x = 0; x < w; x++, o += 4) {
      const index = row + Math.floor(((x + 0.5) * width) / w);
      const j = (inverse ? inverse[index] : index) * 4;
      tint(rgba[j], rgba[j + 1], rgba[j + 2], rgba[j + 3], pixels, o);
    }
  }
  ctx.putImageData(image, 0, 0);
  if (channel !== 1) {
    // The hue display marks undefined hue in gray. Once combined with S,
    // use the same H=0 convention as remap(). Only V/L supplies output alpha.
    let changed = false;
    for (let i = 0; i < pixels.length; i += 4) {
      if (channel === 0 && pixels[i] === 128 && pixels[i + 1] === 128 && pixels[i + 2] === 128) {
        pixels[i] = 255;
        pixels[i + 1] = pixels[i + 2] = 0;
        changed = true;
      }
      if (pixels[i + 3] !== 255) {
        pixels[i + 3] = 255;
        changed = true;
      }
    }
    if (!changed) return { plane };
    const blend = surface(w, h);
    blend.getContext('2d').putImageData(image, 0, 0);
    return { plane, blend };
  }

  // Mixing the pure hue with white (HSV) or mid-gray (HSL) at opacity
  // 1-S reconstructs the saturated colour before applying V or L.
  const mask = surface(w, h);
  const neutral = mode === 'hsv' ? 255 : 128;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i + 3] = 255 - pixels[i];
    pixels[i] = pixels[i + 1] = pixels[i + 2] = neutral;
  }
  mask.getContext('2d').putImageData(image, 0, 0);
  return { plane, blend: mask };
}

// While the planes overlap, reconstruct the colour from the components at
// their current positions. Multiply applies V. Hard-light with L as source
// applies 2*L*C below 0.5 and 1-2*(1-L)*(1-C) above it.
function compositeHsx(ctx, layers, rects, mode, t) {
  const [hue, saturation, level] = rects;
  ctx.drawImage(layers[1].plane, ...saturation);
  ctx.drawImage(layers[0].plane, ...hue);
  ctx.save();
  ctx.beginPath();
  ctx.rect(...hue);
  ctx.clip();
  const blend = t < 0.5 ? 'startBlend' : 'endBlend';
  if (layers[0][blend]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(...saturation);
    ctx.clip();
    ctx.drawImage(layers[0][blend], ...hue);
    ctx.restore();
  }
  ctx.drawImage(layers[1][blend], ...saturation);
  ctx.globalCompositeOperation = mode === 'hsv' ? 'multiply' : 'hard-light';
  ctx.drawImage(layers[2][blend] || layers[2].plane, ...level);
  if (layers[2][blend]) {
    ctx.beginPath();
    ctx.rect(...level);
    ctx.clip();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(layers[2].plane, ...level);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.rect(...hue);
  ctx.clip('evenodd');
  ctx.drawImage(layers[2].plane, ...level);
  ctx.restore();
}

function splitRenderer(canvas, initial, final, result) {
  const { rgba, width, height, map, mode } = result;
  const n = width * height,
    w = canvas.width,
    h = canvas.height;
  const ctx = canvas.getContext('2d');
  const isHsx = mode === 'hsv' || mode === 'hsl';
  const inverse = isHsx ? new Uint32Array(n) : null;

  function rgbFrame(image, mask) {
    const plane = surface(w, h);
    const paint = plane.getContext('2d');
    paint.drawImage(image, 0, 0);
    const data = paint.getImageData(0, 0, w, h);
    const pixels = new Uint32Array(data.data.buffer);
    for (let i = 0; i < pixels.length; i++) pixels[i] &= mask;
    paint.putImageData(data, 0, 0);
    return { plane };
  }

  const layers = [0, 1, 2].map((c) => {
    const plane = surface(w, h);
    const single = { width, height, rgba, map: map.subarray(n * c, n * (c + 1)) };
    let start, end;
    if (isHsx) {
      single.tint = hsxTint(mode, c);
      for (let i = 0; i < n; i++) inverse[single.map[i]] = i;
      start = hsxFrame(result, null, single.tint, w, h, c);
      end = hsxFrame(result, inverse, single.tint, w, h, c);
    } else {
      single.mask = 0xff000000 | (255 << (8 * c));
      start = rgbFrame(initial, single.mask);
      end = rgbFrame(final, single.mask);
    }
    const draw = pointRenderer(plane, start.plane, end.plane, single, 410000);
    return { plane, draw, startBlend: start.blend, endBlend: end.blend };
  });
  const centers = [
    [0, -0.244],
    [-0.245, 0.244],
    [0.245, 0.244],
  ];
  function ease(x) {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  }
  function render(t) {
    ctx.clearRect(0, 0, w, h);
    const split = ease((t - 0.04) / 0.17) * (1 - ease((t - 0.715) / 0.19));
    if (!split) {
      ctx.drawImage(t < 0.5 ? initial : final, 0, 0);
      return;
    }
    const s = 1 - 0.545 * split;
    const rects = centers.map(([x, y]) => [
      w * ((1 - s) / 2 + split * x),
      h * ((1 - s) / 2 + split * y),
      w * s,
      h * s,
    ]);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    for (let c = 0; c < 3; c++) layers[c].draw((t - 0.21 - c * 0.026) / 0.43);
    // The planes are disjoint for the entire particle phase. The masks
    // belong only to the stationary opening and closing frames.
    if (isHsx && split < 1) {
      compositeHsx(ctx, layers, rects, mode, t);
    } else {
      if (!isHsx) ctx.globalCompositeOperation = 'lighter';
      for (let c = 0; c < 3; c++) ctx.drawImage(layers[c].plane, ...rects[c]);
    }
    ctx.restore();
  }
  render.dispose = () => layers.forEach((layer) => layer.draw.dispose());
  return render;
}
