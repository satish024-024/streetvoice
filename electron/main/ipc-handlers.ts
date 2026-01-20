import { ipcMain, app } from 'electron'

export function registerIpcHandlers(): void {
  // Placeholder handler for app version
  ipcMain.handle('app:getVersion', async () => {
    return app.getVersion()
  })
}
