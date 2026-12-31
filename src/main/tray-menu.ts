import type { MenuItemConstructorOptions } from 'electron'
import { GOOD_DAY } from '../core/dailies.ts'

interface TrayMenu {
  /** From source, opening at login would register Electron itself, so it is left out. */
  installed: boolean
  opensAtLogin: boolean
  /** Opens the field from any app. Null when another app already has it. */
  shortcut: string | null
  log: () => void
  open: () => void
  setOpensAtLogin: (on: boolean) => void
}

/** The window with a pane lit for each thing done today. */
export const trayIcon = (done: number): string => `tray${Math.min(done, GOOD_DAY)}Template.png`

export function trayMenu(menu: TrayMenu): MenuItemConstructorOptions[] {
  const atLogin: MenuItemConstructorOptions = {
    label: 'Open at login',
    type: 'checkbox',
    checked: menu.opensAtLogin,
    click: (item) => menu.setOpensAtLogin(item.checked)
  }
  return [
    { label: 'Log something', click: menu.log, accelerator: menu.shortcut ?? undefined },
    { label: 'Open Didwell', click: menu.open },
    ...(menu.installed ? [atLogin] : []),
    { label: 'Quit', role: 'quit' }
  ]
}
