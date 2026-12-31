// The desktop app: starts our own server on this computer and shows it in a window.
import { app, BrowserWindow, dialog, session, shell } from 'electron'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { createApp } from '../server/index.ts'

/** Always the same, because settings and saved workflows belong to this address. */
const PORT = 47_831
const ALLOWED = new Set(['media', 'clipboard-read', 'clipboard-sanitized-write', 'persistent-storage'])

async function start() {
  const server = createApp({ root: join(app.getAppPath(), 'dist'), converter: process.env.CONVERTER_URL, localOnly: true })
  const listen = (port: number) => new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve) })
  await listen(PORT).catch(() => listen(0)) // another program has it: works, but without the saved settings
  const home = `http://localhost:${(server.address() as AddressInfo).port}`
  const ours = (url: string) => URL.canParse(url) && new URL(url).origin === home

  session.defaultSession.setPermissionRequestHandler((contents, permission, done) => done(ours(contents.getURL()) && ALLOWED.has(permission)))
  const window = new BrowserWindow({ width: 1280, height: 860, minWidth: 360, minHeight: 480, autoHideMenuBar: true, backgroundColor: '#1d1a16', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (ours(url)) return { action: 'allow' }
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (e) => { if (!ours(e.url)) e.preventDefault() })
  // The page asks this while it is working. Without an answer, the window could not be closed.
  window.webContents.on('will-prevent-unload', (e) => {
    if (dialog.showMessageBoxSync(window, { message: 'Files are still being worked on.', buttons: ['Keep working', 'Close anyway'], defaultId: 0, cancelId: 0 }) === 1) e.preventDefault()
  })
  await window.loadURL(home)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { const [window] = BrowserWindow.getAllWindows(); if (window?.isMinimized()) window.restore(); window?.focus() })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(start).catch((e) => { dialog.showErrorBox('Damn Good Toolkit could not start', String(e)); app.quit() })
}
