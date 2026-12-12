const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const path = require("node:path");

const APP_NAME = "DexronicGames Launcher";
const LAUNCHER_URL = "https://dexronicgames.com/launcher";
const LAUNCHER_ORIGINS = [
  "https://dexronicgames.com",
  "https://www.dexronicgames.com",
  "https://dexronicgames.base44.app",
];
const isLauncherUrl = (url) => LAUNCHER_ORIGINS.some((origin) => url.startsWith(origin));

const OFFLINE_HTML =
  "<!doctype html><html><head><meta charset='utf-8'><title>DexronicGames Launcher</title>" +
  "<style>html,body{height:100%;margin:0;background:#0E0F14;color:#EDEBF7;font-family:system-ui,sans-serif;display:grid;place-items:center}" +
  "main{text-align:center;padding:32px}h1{font-size:20px;margin:0}a{display:inline-block;margin-top:16px;padding:12px 24px;border-radius:999px;background:#7C5CFF;color:#fff;text-decoration:none;font-weight:600}</style></head>" +
  "<body><main><h1>Cannot reach DexronicGames</h1>" +
  "<p style='color:#9B9DB0'>Check your internet connection, then try again.</p>" +
  "<a href='" + LAUNCHER_URL + "'>Retry</a></main></body></html>";

let mainWindow = null;
let splashWindow = null;
let splashTimer = null;

app.setName(APP_NAME);

function closeSplash() {
  if (splashTimer) {
    clearTimeout(splashTimer);
    splashTimer = null;
  }
  if (splashWindow && !splashWindow.isDestroyed()) splashWindow.destroy();
  splashWindow = null;
}

// The same launch splash the phone app shows, sized for a desktop screen.
function openSplash() {
  splashWindow = new BrowserWindow({
    width: 640,
    height: 380,
    frame: false,
    resizable: false,
    movable: false,
    center: true,
    show: true,
    backgroundColor: "#0E0F14",
    title: APP_NAME,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  // A slow page must never leave the splash up forever.
  splashTimer = setTimeout(closeSplash, 30000);
}

function showLauncher() {
  closeSplash();
  if (!mainWindow) return;
  mainWindow.show();
  mainWindow.focus();
  mainWindow.setFullScreen(true);
}

function openLauncher() {
  mainWindow = new BrowserWindow({
    show: false,
    fullscreen: true,
    backgroundColor: "#0E0F14",
    autoHideMenuBar: true,
    title: APP_NAME,
    icon: path.join(__dirname, "build", "splash-logo.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  // The splash stays up until the launcher has painted its first page.
  mainWindow.webContents.on("did-finish-load", showLauncher);
  mainWindow.webContents.on("did-fail-load", () => {
    closeSplash();
    if (mainWindow) mainWindow.show();
  });

  // Anything outside the store (builds, studio sites) opens in the browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isLauncherUrl(url)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  // F11 toggles fullscreen; the launcher keeps every other key.
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    }
  });

  mainWindow.loadURL(LAUNCHER_URL).catch(() => {
    closeSplash();
    if (!mainWindow) return;
    mainWindow.show();
    mainWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(OFFLINE_HTML));
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// "Start with Windows" is a switch inside the launcher itself; this registers
// (or removes) the installed app in the system's startup list.
const loginItem = { path: process.execPath, args: [] };

ipcMain.handle("dexronic:startup-get", () =>
  Boolean(app.getLoginItemSettings(loginItem).openAtLogin),
);

ipcMain.handle("dexronic:startup-set", (event, enabled) => {
  app.setLoginItemSettings({ openAtLogin: Boolean(enabled), ...loginItem });
  return Boolean(app.getLoginItemSettings(loginItem).openAtLogin);
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    app.setAppUserModelId("app.dexronic.launcher");
    openSplash();
    openLauncher();
    app.on("activate", () => {
      if (!mainWindow) openLauncher();
    });
  });

  app.on("window-all-closed", () => app.quit());
}
