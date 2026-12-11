const { app, BrowserWindow, shell } = require("electron");

const LAUNCHER_URL = "https://dexronicgames.com/launcher";
const LAUNCHER_ORIGINS = [
  "https://dexronicgames.com",
  "https://www.dexronicgames.com",
  "https://dexronicgames.base44.app",
];
const isLauncherUrl = (url) => LAUNCHER_ORIGINS.some((origin) => url.startsWith(origin));

const OFFLINE_HTML =
  "<!doctype html><html><head><meta charset='utf-8'><title>Dexronic Launcher</title>" +
  "<style>html,body{height:100%;margin:0;background:#0E0F14;color:#EDEBF7;font-family:system-ui,sans-serif;display:grid;place-items:center}" +
  "main{text-align:center;padding:32px}h1{font-size:20px;margin:0}a{display:inline-block;margin-top:16px;padding:12px 24px;border-radius:999px;background:#7C5CFF;color:#fff;text-decoration:none;font-weight:600}</style></head>" +
  "<body><main><h1>Cannot reach DexronicGames</h1>" +
  "<p style='color:#9B9DB0'>Check your internet connection, then try again.</p>" +
  "<a href='" + LAUNCHER_URL + "'>Retry</a></main></body></html>";

let mainWindow = null;

function openLauncher() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    backgroundColor: "#0E0F14",
    autoHideMenuBar: true,
    show: false,
    title: "Dexronic Launcher",
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  // Anything outside the store (GitHub builds, studio sites) opens in the browser.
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

  mainWindow.loadURL(LAUNCHER_URL).catch(() => {
    mainWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(OFFLINE_HTML));
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    app.setAppUserModelId("app.dexronic.launcher");
    openLauncher();
  });
  app.on("window-all-closed", () => app.quit());
}
