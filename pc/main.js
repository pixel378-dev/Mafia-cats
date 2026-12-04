const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');

/* the game recognises this word and hides its "install" buttons */
app.userAgentFallback = app.userAgentFallback + ' MafiaCatsApp';

app.whenReady().then(() => {
  /* the microphone is the only thing the game asks for */
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(permission === 'media' || permission === 'fullscreen'));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === 'media' || permission === 'fullscreen');
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 480, height: 900, minWidth: 340, minHeight: 540,
    backgroundColor: '#14233a', autoHideMenuBar: true, title: 'Mafia Cats',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
});
app.on('window-all-closed', () => app.quit());
