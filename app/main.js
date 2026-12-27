const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path'), fs = require('fs');
// VSync is on unless it was switched off in the game. Chromium only reads this while starting, so a change needs a restart
const cfg = path.join(app.getPath('userData'), 'vsync.json');
let vsync = true; try { vsync = JSON.parse(fs.readFileSync(cfg, 'utf8')).vsync !== false; } catch { }
if (!vsync) { app.commandLine.appendSwitch('disable-gpu-vsync'); app.commandLine.appendSwitch('disable-frame-rate-limit'); }
ipcMain.on('vsync', (e, on) => { try { fs.mkdirSync(path.dirname(cfg), { recursive: true }); fs.writeFileSync(cfg, JSON.stringify({ vsync: !!on })); } catch { } });
// Use the real graphics card, and let the game restart itself after a graphics reset instead of being blocked
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.disableDomainBlockingFor3DAPIs();
// friends on the same network find each other by their real address, not a stand-in name
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');
let win;
const lan = require('./net')(ipcMain, (...a) => { if (win && !win.isDestroyed()) win.webContents.send(...a); });
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1280, height: 720, fullscreen: !process.argv.includes('--window'), backgroundColor: '#121f29', title: 'Stormline', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js'), additionalArguments: vsync ? [] : ['--sl-novsync'], backgroundThrottling: false } });
  win.once('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  // the game never needs to leave its own page
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:') || !url.includes('Stormline.html')) e.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((w, p, cb) => cb(['pointerLock', 'fullscreen', 'clipboard-sanitized-write'].includes(p)));
  win.loadFile(path.join(__dirname, 'Stormline.html'));
});
app.on('window-all-closed', () => { lan.stop(); app.quit(); });
