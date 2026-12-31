import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app, BrowserWindow, globalShortcut, ipcMain, Menu, screen, Tray } from 'electron'
import { backUpDaily } from '../core/backup.ts'
import type { Category } from '../core/categories.ts'
import type { Setup } from '../core/dailies.ts'
import {
  editActivity,
  getSetup,
  listDays,
  logActivity,
  openDb,
  removeActivity,
  restoreActivity,
  saveSetup,
  setCategory,
  sortFamiliar,
  undoSorting
} from '../core/db.ts'
import { readDay } from '../core/past-day.ts'
import { nextToReview, ollamaEmbedder, sortNew } from '../core/sorter.ts'
import { fitWindow, placeUnder, type Place } from '../core/window-place.ts'
import { localDay } from '../core/dates.ts'
import type { Log } from '../preload/api.ts'
import { trayIcon, trayMenu } from './tray-menu.ts'

// From source the log sits in the project's git-ignored data folder. The
// installed app keeps its own copy in Application Support.
const dbPath =
  process.env['DIDWELL_DB'] ??
  join(app.isPackaged ? app.getPath('userData') : app.getAppPath(), 'data/didwell.db')

const today = (): string => localDay(Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone)

const QUICK_SIZE = { width: 400, height: 152 }

// L for log.
const SHORTCUT = 'CommandOrControl+Alt+L'

const placePath = join(dirname(dbPath), 'window.json')

let tray: Tray | null = null
let window: BrowserWindow | null = null
let quick: BrowserWindow | null = null
let quickHidden = 0

function savedPlace(): Place | null {
  try {
    return JSON.parse(readFileSync(placePath, 'utf8')) as Place
  } catch {
    return null
  }
}

const webPreferences = { preload: join(import.meta.dirname, '../preload/index.cjs') }

function loadPage(created: BrowserWindow, hash = ''): void {
  created.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  created.webContents.on('will-navigate', (event) => event.preventDefault())
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) created.loadURL(`${devUrl}#${hash}`)
  else created.loadFile(join(import.meta.dirname, '../renderer/index.html'), { hash })
}

function createWindow(): BrowserWindow {
  const saved = savedPlace()
  const created = new BrowserWindow({
    ...fitWindow(
      saved,
      screen.getDisplayMatching(saved ?? screen.getPrimaryDisplay().bounds).workArea
    ),
    minWidth: 390,
    minHeight: 600,
    show: false,
    title: 'Didwell',
    backgroundColor: '#FAF7F2',
    webPreferences
  })
  created.once('ready-to-show', () => created.show())
  let timer: NodeJS.Timeout
  const savePlace = (): void => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!created.isDestroyed())
        writeFileSync(placePath, JSON.stringify(created.getNormalBounds()))
    }, 300)
  }
  created.on('resize', savePlace)
  created.on('move', savePlace)
  created.on('closed', () => (window = null))

  loadPage(created)
  return created
}

/** The small field under the menu bar icon. */
function createQuick(): BrowserWindow {
  const created = new BrowserWindow({
    ...QUICK_SIZE,
    show: false,
    frame: false,
    resizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    title: 'Log to Didwell',
    backgroundColor: '#FAF7F2',
    // A panel takes the keyboard without bringing the big window forward.
    ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
    webPreferences
  })
  created.setAlwaysOnTop(true, 'pop-up-menu')
  created.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
    skipTransformProcessType: true
  })
  created.on('blur', () => created.hide())
  created.on('hide', () => (quickHidden = Date.now()))
  created.on('closed', () => (quick = null))
  loadPage(created, 'quick')
  return created
}

const iconPath = (name: string): string => join(import.meta.dirname, '../../resources', name)

function toggleQuick(icon: Place): void {
  // Clicking the icon to close the field hides it first, as a click elsewhere does.
  if (quick?.isVisible()) return quick.hide()
  if (Date.now() - quickHidden < 300) return
  const show = (): void => {
    quick?.setBounds(placeUnder(icon, QUICK_SIZE, screen.getDisplayMatching(icon).workArea))
    quick?.show()
  }
  if (quick) return show()
  quick = createQuick()
  quick.once('ready-to-show', show)
}

function openWindow(): void {
  if (window) window.show()
  else window = createWindow()
}

app.whenReady().then(() => {
  // The installed app gets its icon when it is built. From source it needs setting.
  if (!app.isPackaged) app.dock?.setIcon(join(app.getAppPath(), 'build/icon.png'))

  mkdirSync(dirname(dbPath), { recursive: true })
  const db = openDb(dbPath)
  // Nothing is sorted before the categories are picked.
  if (getSetup(db)) sortFamiliar(db)
  // The renderer asks for the log after every change, so this follows each one.
  const embed = ollamaEmbedder(process.env['DIDWELL_OLLAMA'] ?? 'http://127.0.0.1:11434')
  let sorting = false
  let askedAgain = false
  async function sort(): Promise<void> {
    if (!getSetup(db)) return
    if (sorting) {
      askedAgain = true
      return
    }
    sorting = true
    try {
      const { changed, sorted } = await sortNew(db, embed)
      if (changed) window?.webContents.send('log:sorted', sorted)
    } catch {
      // Ollama is off or has no model. Entries stay unsorted until the next look.
    }
    sorting = false
    if (askedAgain) {
      askedAgain = false
      void sort()
    }
  }

  let lit = ''
  /** Shows today's count in the menu bar. */
  function lightTray(): void {
    const date = today()
    const icon = trayIcon(listDays(db).find((day) => day.date === date)?.activities.length ?? 0)
    if (icon !== lit) tray?.setImage(iconPath(icon))
    lit = icon
  }

  ipcMain.handle('log:get', (): Log => {
    const date = today()
    try {
      backUpDaily(db, join(dirname(dbPath), 'backups'), date)
    } catch {
      // Never the error itself: it could name what is in the log.
      console.error('Today has no backup yet. The next look at the log tries again.')
    }
    void sort()
    const days = listDays(db)
    return {
      today: days.find((day) => day.date === date) ?? { date, activities: [] },
      earlier: days.filter((day) => day.date < date),
      setup: getSetup(db)
    }
  })
  ipcMain.handle('setup:save', (_, setup: Setup) => {
    saveSetup(db, setup)
    sortFamiliar(db)
  })
  ipcMain.handle('log:add', (event, typed: string) => {
    const { text, date } = readDay(typed, today())
    const added = logActivity(db, date, text)
    lightTray()
    if (event.sender === quick?.webContents) window?.webContents.send('log:sorted', [])
    return added
  })
  ipcMain.handle('quick:hide', () => quick?.hide())
  ipcMain.handle('log:edit', (_, id: number, text: string) => editActivity(db, id, text))
  ipcMain.handle('log:categorize', (_, id: number, category: Category) => {
    setCategory(db, id, category)
    sortFamiliar(db)
  })
  ipcMain.handle('log:remove', (_, id: number) => {
    removeActivity(db, id)
    lightTray()
  })
  ipcMain.handle('log:next-review', async (_, skipped: number[]) => {
    // Lets the last pick settle what it can before choosing the next entry.
    await sortNew(db, embed).catch(() => {})
    return nextToReview(db, embed, skipped)
  })
  ipcMain.handle('log:undo-sorting', (_, ids: number[]) => undoSorting(db, ids))
  ipcMain.handle('log:restore', (_, id: number) => {
    restoreActivity(db, id)
    lightTray()
  })

  tray = new Tray(iconPath(trayIcon(0)))
  lightTray()
  // A new day starts with an unlit window.
  setInterval(lightTray, 60_000)
  tray.setToolTip('Didwell')
  // Setup comes before the first thing logged.
  const openField = (icon: Place): void => (getSetup(db) ? toggleQuick(icon) : openWindow())
  tray.on('click', (_, icon) => openField(icon))
  // So the smoke test can click it.
  Object.assign(globalThis, { tray })
  const log = (): void => openField(tray!.getBounds())
  const shortcut = globalShortcut.register(SHORTCUT, log) ? SHORTCUT : null
  tray.on('right-click', () =>
    tray?.popUpContextMenu(
      Menu.buildFromTemplate(
        trayMenu({
          installed: app.isPackaged,
          opensAtLogin: app.getLoginItemSettings().openAtLogin,
          shortcut,
          log,
          open: openWindow,
          setOpensAtLogin: (openAtLogin) => app.setLoginItemSettings({ openAtLogin })
        })
      )
    )
  )

  openWindow()
  app.on('activate', openWindow)
})

// Closing the window leaves the app in the menu bar.
app.on('window-all-closed', () => {})
