const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { createApp, loadConfig } = require('./server');
const { resolveInWorkspaceReal } = require('./workspace-security');
// 明确指定 .env 路径：从任意工作目录启动都能读到项目内的 .env
require('dotenv').config({ path: path.join(__dirname, '.env') });

// 单个文件读取/写入上限：避免超大文件拖垮主进程与渲染进程
const MAX_FILE_BYTES = 5 * 1024 * 1024;

let server = null;
let win = null;
let workspaceRoot = null;
let windowBounds = null;
const stateFile = () => path.join(app.getPath('userData'), 'workspace.json');
function loadWorkspaceState() {
  try {
    const d = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    if (d.root && fs.existsSync(d.root) && fs.statSync(d.root).isDirectory()) workspaceRoot = d.root;
    if (d.bounds && typeof d.bounds === 'object') {
      const { width, height, maximized } = d.bounds;
      if (Number.isFinite(width) && width >= 780 && Number.isFinite(height) && height >= 500) {
        windowBounds = { width: Math.round(width), height: Math.round(height), maximized: Boolean(maximized) };
      }
    }
  } catch { /* 无状态，忽略 */ }
}
function saveWorkspaceState() {
  try {
    fs.writeFileSync(stateFile(), JSON.stringify({ root: workspaceRoot, bounds: windowBounds }, null, 2));
  } catch { /* 忽略 */ }
}
function isTrustedSender(event) {
  if (!win || event.sender !== win.webContents || !event.senderFrame) return false;
  try {
    const url = new URL(event.senderFrame.url);
    return url.hostname === '127.0.0.1' || url.hostname === 'localhost';
  } catch { return false; }
}
function registerFsHandlers() {
  ipcMain.handle('fs:open-folder', async (event) => {
    if (!isTrustedSender(event)) return { ok: false, error: '非法调用' };
    const r = await dialog.showOpenDialog({ properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    workspaceRoot = r.filePaths[0];
    saveWorkspaceState();
    return { ok: true, root: workspaceRoot };
  });
  ipcMain.handle('fs:get-workspace', (event) => {
    if (!isTrustedSender(event)) return { ok: false, error: '非法调用' };
    return { ok: true, root: workspaceRoot };
  });
  ipcMain.handle('fs:list-dir', async (e, rel) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径' };
    try {
      const entries = await fsp.readdir(p, { withFileTypes: true });
      return { ok: true, entries: entries.map((d) => ({ name: d.name, isDir: d.isDirectory() })) };
    } catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:read-file', async (e, rel) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径（可能通过符号链接指向工作区外）' };
    try {
      const stat = await fsp.stat(p);
      if (stat.size > MAX_FILE_BYTES) {
        return { ok: false, error: `文件过大（${(stat.size / 1048576).toFixed(1)} MB，上限 5 MB）` };
      }
      return { ok: true, content: await fsp.readFile(p, 'utf8') };
    } catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:write-file', async (e, rel, content) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    if (typeof content !== 'string') return { ok: false, error: '请提供文本内容' };
    if (Buffer.byteLength(content, 'utf8') > MAX_FILE_BYTES) return { ok: false, error: '文件超过 5 MB' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径' };
    try {
      await fsp.mkdir(path.dirname(p), { recursive: true });
      await fsp.writeFile(p, content, 'utf8');
      return { ok: true };
    } catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:create-file', async (e, rel, content = '') => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径' };
    try {
      await fsp.mkdir(path.dirname(p), { recursive: true });
      if (typeof content !== 'string') return { ok: false, error: '请提供文本内容' };
      if (Buffer.byteLength(content, 'utf8') > MAX_FILE_BYTES) return { ok: false, error: '文件超过 5 MB' };
      await fsp.writeFile(p, content, { encoding: 'utf8', flag: 'wx' });
      return { ok: true };
    } catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:delete-file', async (e, rel) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径' };
    try { await fsp.unlink(p); return { ok: true }; }
    catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:rename', async (e, rel, newName) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    if (typeof newName !== 'string' || !newName.trim() || newName.includes('/') || newName.includes('\\') || newName === '.' || newName === '..') {
      return { ok: false, error: '非法名称' };
    }
    const from = resolveInWorkspaceReal(workspaceRoot, rel || '');
    const to = resolveInWorkspaceReal(workspaceRoot, path.join(path.dirname(rel || ''), newName.trim()));
    if (!from || !to) return { ok: false, error: '非法路径' };
    try {
      const sameCaseInsensitive = process.platform === 'win32' && from.toLowerCase() === to.toLowerCase();
      if (!sameCaseInsensitive && fs.existsSync(to)) {
        return { ok: false, error: '目标名称已存在' };
      }
      await fsp.rename(from, to);
      return { ok: true };
    } catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:create-dir', async (e, rel) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p) return { ok: false, error: '非法路径' };
    try { await fsp.mkdir(p, { recursive: true }); return { ok: true }; }
    catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('fs:delete-dir', async (e, rel) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    if (!workspaceRoot) return { ok: false, error: '尚未打开工作区' };
    const p = resolveInWorkspaceReal(workspaceRoot, rel || '');
    if (!p || p === workspaceRoot) return { ok: false, error: '非法路径' };
    try { await fsp.rm(p, { recursive: true, force: true }); return { ok: true }; }
    catch (err) { return { ok: false, error: err.message }; }
  });
  ipcMain.handle('shell:open-external', (e, url) => {
    if (!isTrustedSender(e)) return { ok: false, error: '非法调用' };
    try {
      const u = new URL(url);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, error: '仅支持 http/https 链接' };
      shell.openExternal(u.toString());
      return { ok: true };
    } catch { return { ok: false, error: '非法链接' }; }
  });
}

function startServer() {
  const configPath = app.isPackaged
    ? path.join(app.getPath('userData'), 'config.json')
    : path.join(__dirname, 'config.json');
  const config = loadConfig(configPath);
  const appInstance = createApp(config, { configPath });
  return new Promise((resolve, reject) => {
    const tryListen = (port, attempts) => {
      const srv = appInstance.listen(port, '127.0.0.1', () => {
        console.log(`AI 编译器后端已启动：http://127.0.0.1:${port}`);
        resolve({ srv, port });
      });
      srv.on('error', (err) => {
        if (err.code === 'EADDRINUSE' && attempts > 0) {
          // 未成功监听的 server 不占用端口，只需丢弃并换端口重试
          srv.removeAllListeners('error');
          tryListen(port + 1, attempts - 1);
        } else {
          reject(err);
        }
      });
    };
    tryListen(config.port || 3000, 5);
  });
}

app.whenReady().then(async () => {
  try {
    loadWorkspaceState();
    registerFsHandlers();
    const { srv, port } = await startServer();
    server = srv;
    win = new BrowserWindow({
      width: windowBounds ? windowBounds.width : 1280,
      height: windowBounds ? windowBounds.height : 820,
      minWidth: 780,
      minHeight: 500,
      title: 'AI 编译器',
      backgroundColor: '#0f1117',
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        preload: path.join(__dirname, 'preload.js'),
      },
    });
    if (windowBounds && windowBounds.maximized) win.maximize();
    win.on('close', () => {
      if (!win) return;
      const b = win.getNormalBounds();
      windowBounds = { width: b.width, height: b.height, maximized: win.isMaximized() };
      saveWorkspaceState();
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, url) => {
      try {
        const host = new URL(url).hostname;
        if (host !== '127.0.0.1' && host !== 'localhost') e.preventDefault();
      } catch { e.preventDefault(); }
    });
    // Ctrl+W：阻止默认菜单的「关闭窗口」，交给渲染层（有打开的 tab 时关闭 tab，无 tab 时再关窗）
    win.webContents.on('before-input-event', (event, input) => {
      if (
        input.type === 'keyDown' &&
        (input.control || input.meta) && !input.alt && !input.shift &&
        (input.key === 'w' || input.key === 'W')
      ) {
        event.preventDefault();
        win.webContents.send('app:ctrl-w');
      }
    });
    win.loadURL(`http://127.0.0.1:${port}`);
    win.on('closed', () => { win = null; });
  } catch (err) {
    console.error('AI 编译器启动失败：', err.message);
    app.quit();
  }
});

// 统一关闭后端：正常关窗、异常退出都要释放监听端口（否则残留进程占用端口）
function closeServer() {
  if (!server) return;
  const srv = server;
  server = null;
  try { srv.close(); } catch { /* 已关闭忽略 */ }
}

app.on('before-quit', closeServer);

app.on('window-all-closed', () => {
  closeServer();
  app.quit();
});
