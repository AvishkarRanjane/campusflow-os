const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("campusflowDesktop", {
  getConfig: () => ipcRenderer.invoke("campusflow:get-config"),
  connect: (payload) => ipcRenderer.invoke("campusflow:connect", payload),
});
