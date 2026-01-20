import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  getAppVersion: () => Promise<string>
}

const electronAPI: ElectronAPI = {
  getAppVersion: () => ipcRenderer.invoke('app:getVersion')
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
