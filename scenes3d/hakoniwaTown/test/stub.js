'use strict';
// Browser boundary only. Real Three.js objects and instancing run inside the VM.
const path = require('node:path'),
  fs = require('node:fs'),
  vm = require('node:vm');
const root = path.join(__dirname, '..');
const library = require('../vendor/three.min.js');
function createWorld(fail = false) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const events = {},
    frames = new Map(),
    elements = new Map();
  let seq = 0,
    renders = 0,
    now = 0;
  const register = (name, fn) => (events[name] ??= []).push(fn);
  function element() {
    const attrs = {},
      names = new Set();
    return {
      value: '1',
      style: {},
      getAttribute: (key) => attrs[key],
      classList: {
        toggle(k, on) {
          if (on) names.add(k);
          else names.delete(k);
        },
      },
      setAttribute(k, v) {
        attrs[k] = v;
      },
      contains() {
        return false;
      },
      click() {
        this.onclick?.();
      },
      setPointerCapture() {},
      toDataURL() {
        return 'data:image/png';
      },
    };
  }
  for (const match of html.matchAll(/id="([^"]+)"/g)) elements.set(match[1], element());
  const places = Array.from(html.matchAll(/data-v="(\d+)"/g), element);
  const details = element();
  const document = {
    body: element(),
    documentElement: element(),
    createElement: element,
    getElementById: (id) => elements.get(id),
    querySelectorAll: () => places,
    querySelector: () => details,
    addEventListener: register,
  };
  const sandbox = {
    document,
    console: {
      error(e) {
        if (!fail) throw e;
      },
    },
    performance: { now: () => now },
    innerWidth: 1366,
    innerHeight: 820,
    devicePixelRatio: 2,
    requestAnimationFrame(fn) {
      frames.set(++seq, fn);
      return seq;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
    addEventListener: register,
    THREE: {
      ...library,
      WebGLRenderer: class {
        constructor() {
          if (fail) throw Error('WebGL disabled');
          this.shadowMap = {};
        }
        setSize(w, h) {
          this.size = [w, h];
        }
        setPixelRatio(dpr) {
          this.dpr = dpr;
        }
        render(scene, camera) {
          scene.updateMatrixWorld();
          camera.updateMatrixWorld();
          renders++;
        }
      },
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  for (const f of scripts) {
    const file = path.join(root, f);
    if (!fs.existsSync(file)) throw Error('Missing ' + f);
    if (f.startsWith('js/')) vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: f });
  }
  return {
    sandbox,
    places,
    details,
    frames,
    el: document.getElementById,
    scripts,
    get renders() {
      return renders;
    },
    emit(name, e = {}) {
      for (const fn of events[name] || []) fn(e);
    },
    run(n = 1) {
      for (let i = 0; i < n; i++) {
        now += 1000 / 60;
        const q = Array.from(frames.values());
        frames.clear();
        q.forEach((fn) => fn(now));
      }
    },
  };
}
module.exports = { createWorld };
