'use strict';

// Each animation point carries an actual source colour and the corresponding
// pair of pixel centres. Only the live preview is sampled on very large images.
function particles(result, limit) {
  const { width: w, height: h, map, rgba } = result;
  const count = Math.min(map.length, limit);
  const stride = map.length / count;
  const data = new Float32Array(count * 8);
  const words = new Uint32Array(data.buffer);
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
    words[k + 7] = pixels[a] & (result.mask ?? 0xffffffff);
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
  const factor = Math.min(1, 1100 / Math.max(width, height));
  const w = (canvas.width = Math.max(1, Math.round(width * factor)));
  const h = (canvas.height = Math.max(1, Math.round(height * factor)));
  function snapshot() {
    const scaled = surface(w, h);
    scaled.getContext('2d').drawImage(photo, 0, 0, w, h);
    return scaled;
  }
  const initial = snapshot();
  photo.getContext('2d').putImageData(new ImageData(remap(rgba, map), width, height), 0, 0);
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

// Isolate RGB layers while their sample positions change independently.
// Additive composition restores the full colour image as the planes meet.
function splitRenderer(canvas, initial, final, result) {
  const { rgba, width, height, map } = result;
  const n = width * height,
    w = canvas.width,
    h = canvas.height;
  const ctx = canvas.getContext('2d');
  function channel(image, c) {
    const plane = surface(w, h);
    const paint = plane.getContext('2d');
    paint.drawImage(image, 0, 0);
    const pixels = paint.getImageData(0, 0, w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i + ((c + 1) % 3)] = 0;
      pixels.data[i + ((c + 2) % 3)] = 0;
    }
    paint.putImageData(pixels, 0, 0);
    return plane;
  }
  const layers = [0, 1, 2].map((c) => {
    const plane = surface(w, h);
    const single = {
      width,
      height,
      rgba,
      mask: 0xff000000 | (255 << (8 * c)),
      map: map.subarray(n * c, n * (c + 1)),
    };
    const draw = pointRenderer(plane, channel(initial, c), channel(final, c), single, 410000);
    return { plane, draw };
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
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let c = 0; c < 3; c++) {
      const { plane, draw } = layers[c];
      const p = (t - 0.21 - c * 0.026) / 0.43;
      draw(p);
      ctx.drawImage(
        plane,
        w * ((1 - s) / 2 + split * centers[c][0]),
        h * ((1 - s) / 2 + split * centers[c][1]),
        w * s,
        h * s,
      );
    }
    ctx.restore();
  }
  render.dispose = () => layers.forEach((layer) => layer.draw.dispose());
  return render;
}
