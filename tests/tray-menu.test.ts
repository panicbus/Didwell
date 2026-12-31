import { expect, test, vi } from 'vitest'
import { trayIcon, trayMenu } from '../src/main/tray-menu.ts'

const actions = { open: vi.fn(), log: vi.fn(), shortcut: null, setOpensAtLogin: vi.fn() }

test('the installed app can be told to open at login', () => {
  const item = trayMenu({ ...actions, installed: true, opensAtLogin: false })[2]!
  expect(item).toMatchObject({ label: 'Open at login', type: 'checkbox', checked: false })
  item.click!({ checked: true } as never, undefined, {} as never)
  expect(actions.setOpensAtLogin).toHaveBeenCalledWith(true)
})

test('run from source, the menu leaves it out', () => {
  const labels = trayMenu({ ...actions, installed: false, opensAtLogin: false }).map((i) => i.label)
  expect(labels).toEqual(['Log something', 'Open Didwell', 'Quit'])
})

test('the menu shows the shortcut, unless another app has it', () => {
  const item = (shortcut: string | null): unknown =>
    trayMenu({ ...actions, shortcut, installed: true, opensAtLogin: false })[0]!.accelerator
  expect(item('CommandOrControl+Alt+L')).toBe('CommandOrControl+Alt+L')
  expect(item(null)).toBeUndefined()
})

test('the icon lights a pane for each thing done, up to five', () => {
  expect([0, 3, 5, 9].map(trayIcon)).toEqual([
    'tray0Template.png',
    'tray3Template.png',
    'tray5Template.png',
    'tray5Template.png'
  ])
})
