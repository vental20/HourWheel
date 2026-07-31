// 预加载脚本：给界面提供安全的数据读写通道
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hw', {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  playSystemSound: () => ipcRenderer.invoke('sound:system'),
  notify: (title, body) => ipcRenderer.invoke('notify', { title, body })
});
