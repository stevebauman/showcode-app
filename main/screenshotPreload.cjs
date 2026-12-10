const {contextBridge, ipcRenderer} = require("electron");

contextBridge.exposeInMainWorld("showcodeScreenshot", {
    input: () => ipcRenderer.invoke("screenshot-input"),
    complete: (result) => ipcRenderer.send("screenshot-result", result),
});
