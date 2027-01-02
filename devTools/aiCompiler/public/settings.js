let loadedPort = 3000; // 上次读取到的端口，输入留空时沿用
let hasApiKey = false; // 是否已配置密钥（输入框不回显，留空表示不修改）

function openSettings() {
  fetch('/api/config')
    .then((r) => r.json())
    .then((cfg) => {
      $('set-baseurl').value = cfg.baseUrl || '';
      $('set-model').value = cfg.model || '';
      $('set-port').value = cfg.port || '';
      loadedPort = cfg.port || 3000;
      $('set-temperature').value = cfg.temperature ?? '';
      $('set-maxtokens').value = cfg.maxTokens ?? '';
      $('set-fontsize').value = cfg.fontSize ?? '';
      $('set-apikey').value = '';
      $('set-apikey').type = 'password';
      const eye = $('btn-toggle-apikey')?.querySelector('.codicon');
      if (eye) eye.className = 'codicon codicon-eye';
      hasApiKey = Boolean(cfg.hasApiKey);
      $('set-apikey-hint').textContent = hasApiKey ? '已配置密钥（留空表示保持不变）' : '尚未配置，请填写 API 密钥';
      $('settings-msg').textContent = '';
      $('settings-msg').className = 'settings-msg';
      $('settings-panel').classList.add('open');
      $('set-baseurl').focus();
    })
    .catch(() => {
      $('settings-msg').textContent = '读取配置失败，请确认后端已启动';
      $('settings-msg').className = 'settings-msg err';
      $('settings-panel').classList.add('open');
    });
}

function closeSettings() { $('settings-panel').classList.remove('open'); }

function settingsMsg(text, ok) {
  const el = $('settings-msg');
  el.textContent = text;
  el.className = 'settings-msg ' + (ok ? 'ok' : 'err');
}

function currentSettingsBody() {
  const portInput = Number($('set-port').value);
  const tempInput = $('set-temperature').value.trim();
  const tokensInput = $('set-maxtokens').value.trim();
  const fontInput = $('set-fontsize').value.trim();
  return {
    baseUrl: $('set-baseurl').value.trim(),
    apiKey: $('set-apikey').value.trim(),
    model: $('set-model').value.trim(),
    port: Number.isInteger(portInput) && portInput > 0 ? portInput : loadedPort,
    temperature: tempInput === '' ? '' : Number(tempInput),
    maxTokens: tokensInput === '' ? '' : Number(tokensInput),
    fontSize: fontInput === '' ? '' : Number(fontInput),
  };
}

async function saveSettings() {
  const body = currentSettingsBody();
  const saveBtn = $('btn-settings-save');
  saveBtn.disabled = true;
  try {
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) { settingsMsg(`保存失败：${data.error}`, false); return; }
    hasApiKey = hasApiKey || Boolean(body.apiKey);
    $('set-apikey').value = '';
    $('set-apikey-hint').textContent = '已配置密钥（留空表示保持不变）';
    settingsMsg('已保存：接口地址、密钥、模型、温度、长度与字号立即生效（端口下次启动生效）', true);
    const configured = Boolean(hasApiKey && body.model && body.baseUrl);
    setStatusModel(body.model ? `模型：${body.model}` : '模型：未配置', configured);
    if ($('btn-setup-pill')) $('btn-setup-pill').hidden = configured;
    if (typeof applyFontSize === 'function') applyFontSize(body.fontSize === '' ? 14 : body.fontSize);
    if (typeof showToast === 'function') showToast('配置已保存', 'ok');
  } catch (err) {
    settingsMsg(`保存失败：${err.message}`, false);
  } finally {
    saveBtn.disabled = false;
  }
}

async function testSettings() {
  const body = currentSettingsBody();
  if (!body.apiKey && !hasApiKey) { settingsMsg('测试连接需要填写 API 密钥', false); return; }
  const testBtn = $('btn-settings-test');
  testBtn.disabled = true;
  settingsMsg('正在测试连接…', true);
  try {
    const res = await fetch('/api/test-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    const latency = typeof data.latencyMs === 'number' ? `（${data.latencyMs}ms）` : '';
    settingsMsg(data.ok ? `成功：${data.message}${latency}` : `失败：${data.error}`, data.ok);
  } catch (err) {
    settingsMsg(`测试失败：${err.message}`, false);
  } finally {
    testBtn.disabled = false;
  }
}

// 快捷填充服务商预设
document.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    $('set-baseurl').value = chip.dataset.url || '';
    $('set-model').value = chip.dataset.model || '';
    settingsMsg(`已填充 ${chip.textContent} 预设地址与示例模型，请确认密钥后测试或保存`, true);
    $('set-apikey').focus();
  });
});

// 显示 / 隐藏密钥
if ($('btn-toggle-apikey')) {
  $('btn-toggle-apikey').addEventListener('click', () => {
    const input = $('set-apikey');
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    const icon = $('btn-toggle-apikey').querySelector('.codicon');
    if (icon) icon.className = 'codicon ' + (visible ? 'codicon-eye' : 'codicon-eye-closed');
  });
}

$('act-settings').addEventListener('click', openSettings);
$('btn-settings-save').addEventListener('click', saveSettings);
$('btn-settings-test').addEventListener('click', testSettings);
$('btn-settings-close').addEventListener('click', closeSettings);
if ($('btn-settings-x')) $('btn-settings-x').addEventListener('click', closeSettings);
if ($('btn-setup-pill')) $('btn-setup-pill').addEventListener('click', openSettings);
$('settings-panel').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeSettings(); });
$('status-model').addEventListener('click', openSettings);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('settings-panel').classList.contains('open')) closeSettings();
});
