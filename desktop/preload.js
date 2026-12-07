const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("campusflowDesktop", {
  getConfig: () => ipcRenderer.invoke("campusflow:get-config"),
  connect: (payload) => ipcRenderer.invoke("campusflow:connect", payload),
  bindInstitution: (payload) => ipcRenderer.invoke("campusflow:bind-institution", payload),
  resetBinding: () => ipcRenderer.invoke("campusflow:reset-binding"),
});
