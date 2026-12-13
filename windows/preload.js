const { contextBridge, ipcRenderer } = require("electron");

// The launcher page shows its desktop-only settings (start with Windows) only
// when this bridge exists, so the same page still works in a plain browser.
contextBridge.exposeInMainWorld("dexronicLauncher", {
  desktop: true,
  getStartWithWindows: () => ipcRenderer.invoke("dexronic:startup-get"),
  setStartWithWindows: (enabled) => ipcRenderer.invoke("dexronic:startup-set", Boolean(enabled)),
  // The game window's Exit button asks the launcher to close it.
  exitGame: () => ipcRenderer.invoke("dexronic:exit-game"),
});
