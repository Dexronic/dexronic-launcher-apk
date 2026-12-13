const { contextBridge, ipcRenderer } = require("electron");

// The launcher page shows its desktop-only settings (start with Windows) only
// when this bridge exists, so the same page still works in a plain browser.
contextBridge.exposeInMainWorld("dexronicLauncher", {
  desktop: true,
  getStartWithWindows: () => ipcRenderer.invoke("dexronic:startup-get"),
  setStartWithWindows: (enabled) => ipcRenderer.invoke("dexronic:startup-set", Boolean(enabled)),
  // The game window's Exit button asks the launcher to close it.
  exitGame: () => ipcRenderer.invoke("dexronic:exit-game"),
  // Window controls drawn by the launcher page itself.
  getWindowState: () => ipcRenderer.invoke("dexronic:window-state"),
  setFullscreen: (enabled) => ipcRenderer.invoke("dexronic:window-fullscreen", Boolean(enabled)),
  compactWindow: () => ipcRenderer.invoke("dexronic:window-compact"),
  quit: () => ipcRenderer.invoke("dexronic:quit"),
  onWindowState: (handler) => {
    const listener = (_event, state) => handler(state);
    ipcRenderer.on("dexronic:window-state", listener);
    return () => ipcRenderer.removeListener("dexronic:window-state", listener);
  },
});
