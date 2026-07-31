// 时针日程 - 主进程
const { app, BrowserWindow, ipcMain, shell, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

// ---------- 数据存储（用户数据目录，与程序本体分离） ----------
// 自测模式使用独立的临时数据目录，不污染真实数据
if (process.env.HW_SELFTEST === '1') {
  const tmp = path.join(require('os').tmpdir(), 'hourwheel-selftest-' + Date.now());
  app.setPath('userData', tmp);
}
const DATA_DIR = app.getPath('userData');
const DATA_FILE = path.join(DATA_DIR, 'hourwheel-data.json');

function readData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    }
  } catch (e) {
    // 数据文件损坏时备份后重建，避免用户数据被覆盖丢失
    try {
      fs.copyFileSync(DATA_FILE, DATA_FILE + '.bak-' + Date.now());
    } catch (_) {}
  }
  return null;
}

function writeData(data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, DATA_FILE);
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- 窗口 ----------
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 860,
    minHeight: 620,
    show: false,
    backgroundColor: '#f4f1ea',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  // 黑匣子：把界面里的报错记录到日志文件，方便排查问题
  const logFile = path.join(DATA_DIR, 'renderer.log');
  const logLine = (msg) => {
    try { fs.appendFileSync(logFile, new Date().toISOString() + ' ' + msg + '\n'); } catch (_) {}
  };
  mainWindow.webContents.on('preload-error', (_e, p, err) => logLine('PRELOAD-ERROR ' + p + ' :: ' + err));
  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => logLine('FAIL-LOAD ' + code + ' ' + desc));
  mainWindow.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    if (level >= 2) logLine('CONSOLE[' + level + '] ' + message + ' (' + sourceId + ':' + line + ')');
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => (mainWindow = null));
}

// ---------- IPC 通信 ----------
ipcMain.handle('data:load', () => readData());
ipcMain.handle('data:save', (_e, data) => writeData(data));

// 系统提示音
ipcMain.handle('sound:system', () => {
  shell.beep();
  return true;
});

// 系统通知（任务提醒弹窗）
ipcMain.handle('notify', (_e, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body, icon: path.join(__dirname, 'assets', 'icon.ico') }).show();
  }
  return true;
});

app.whenReady().then(() => {
  createWindow();
  if (process.env.HW_SELFTEST === '1') {
    mainWindow.once('ready-to-show', () => setTimeout(() => runSelfTest().catch(err => {
      console.error('SELFTEST ERROR:', err);
      app.quit();
    }), 800));
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// ---------- 自动演示自测（仅 HW_SELFTEST=1 时运行） ----------
async function runSelfTest() {
  const shotDir = path.join(DATA_DIR, 'selftest-shots');
  if (!fs.existsSync(shotDir)) fs.mkdirSync(shotDir);
  const wc = mainWindow.webContents;
  const js = (code) => wc.executeJavaScript(code, true);
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const stLog = (msg) => {
    console.log(msg);
    try { fs.appendFileSync(path.join(DATA_DIR, 'selftest.log'), msg + '\n'); } catch (_) {}
  };
  async function shot(name) {
    const img = await wc.capturePage();
    fs.writeFileSync(path.join(shotDir, name + '.png'), img.toPNG());
    console.log('SHOT:', name);
  }

  await wait(500);
  await shot('01-初始界面');

  // ★ 真实鼠标点击测试：模拟用户真正点击"设置"按钮，验证没有透明层拦截
  const btnPos = await js(`(() => { const r = document.getElementById('btnSettings').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
  const topEl = await js(`document.elementFromPoint(${btnPos.x}, ${btnPos.y}) ? document.elementFromPoint(${btnPos.x}, ${btnPos.y}).id || document.elementFromPoint(${btnPos.x}, ${btnPos.y}).className : 'null'`);
  stLog('CLICK-TARGET-AT-BUTTON: ' + JSON.stringify(topEl));
  wc.sendInputEvent({ type: 'mouseDown', x: btnPos.x, y: btnPos.y, button: 'left', clickCount: 1 });
  wc.sendInputEvent({ type: 'mouseUp', x: btnPos.x, y: btnPos.y, button: 'left', clickCount: 1 });
  await wait(600);
  const settingsOpened = await js(`!document.getElementById('settingsModal').hidden`);
  stLog('REAL-MOUSE-CLICK-SETTINGS-OPENED: ' + settingsOpened);
  await shot('00-真实鼠标点设置');
  await js('UI.closeModal(); 0;');
  await wait(400);

  // 造几个演示任务
  await js(`
    Store.addTask({name:'晨跑', categoryId:'c-sport', date:Store.todayStr(), startMin:420, endMin:480, repeat:'daily', remind:true});
    Store.addTask({name:'工作会议', categoryId:'c-work', date:Store.todayStr(), startMin:600, endMin:720, repeat:'none', remind:true});
    Store.addTask({name:'午休', categoryId:'c-rest', date:Store.todayStr(), startMin:750, endMin:810, repeat:'daily', remind:false});
    Store.addTask({name:'学习英语', categoryId:'c-study', date:Store.todayStr(), startMin:840, endMin:990, repeat:'weekly', remind:true});
    App.refresh(); 0;
  `);
  await wait(600);
  await js("App.switchPeriod('AM'); 0;");
  await wait(600);
  await shot('02-上午盘-带任务');

  await js("App.switchPeriod('PM'); 0;");
  await wait(900);
  await shot('03-下午盘-带任务');

  // 新建任务弹窗（首次会先询问默认提醒）
  await js('UI.openTaskCreate(630); 0;');
  await wait(600);
  await shot('04-首次询问默认提醒');
  await js("document.getElementById('btnFirstYes').click(); 0;");
  await wait(800);
  await shot('05-新建任务弹窗');
  await js('UI.closeModal(); 0;');
  await wait(500);

  // 木质款
  await js("Store.setSetting('theme','wood'); App.refresh(); 0;");
  await wait(500);
  await shot('06-木质表盘');

  // 时尚款
  await js("Store.setSetting('theme','fancy'); App.refresh(); 0;");
  await wait(500);
  await shot('07-时尚表盘');

  // 真实时钟模式
  await js("Store.setSetting('handMode','real'); Store.setSetting('theme','minimal'); App.refresh(); App.switchPeriod(new Date().getHours()<12?'AM':'PM'); 0;");
  await wait(900);
  await shot('08-真实时钟模式');

  // 设置页
  await js("document.getElementById('btnSettings').click(); 0;");
  await wait(600);
  await shot('09-设置页');
  await js('UI.closeModal(); 0;');
  await wait(400);

  // 类别管理
  await js("document.getElementById('btnCategories').click(); 0;");
  await wait(600);
  await shot('10-类别管理');
  await js('UI.closeModal(); 0;');
  await wait(400);

  // 提示音（听不到，但验证不报错）
  await js("Sounds.play('beep'); Sounds.play('ding'); Sounds.play('cuckoo'); 0;");
  await wait(300);

  stLog('SELFTEST DONE');
  app.quit();
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
