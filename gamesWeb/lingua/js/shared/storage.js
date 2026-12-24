/* LINGUA · 安全 localStorage 封装（E4）：隐私模式/配额满时静默降级为内存 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.LINGUA = root.LINGUA || {}; root.LINGUA.storage = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var mem = {};
  var available = true;
  try {
    var k = '__lingua_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
  } catch (e) { available = false; }

  function get(key) {
    if(Object.prototype.hasOwnProperty.call(mem,key))return mem[key];
    try { if (available) { var v = window.localStorage.getItem(key); return v === null ? null : v; } } catch (e) {}
    return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
  }
  function set(key, val) {
    try { if (available) { window.localStorage.setItem(key, String(val)); delete mem[key]; return true; } } catch (e) {}
    mem[key] = String(val);
    return false;
  }
  function remove(key) {
    try { if (available) { window.localStorage.removeItem(key); delete mem[key]; return true; } } catch (e) {}
    mem[key]=null;
    return false;
  }
  return { get: get, set: set, remove: remove, available: available };
});
