import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from './api.ts'

const api: Api = {
  getLog: () => ipcRenderer.invoke('log:get'),
  saveSetup: (setup) => ipcRenderer.invoke('setup:save', setup),
  add: (text) => ipcRenderer.invoke('log:add', text),
  edit: (id, text) => ipcRenderer.invoke('log:edit', id, text),
  setCategory: (id, category) => ipcRenderer.invoke('log:categorize', id, category),
  remove: (id) => ipcRenderer.invoke('log:remove', id),
  restore: (id) => ipcRenderer.invoke('log:restore', id),
  onSorted: (listener) => {
    const pass = (_: unknown, ids: number[]): void => listener(ids)
    ipcRenderer.on('log:sorted', pass)
    return () => ipcRenderer.off('log:sorted', pass)
  },
  nextToReview: (skipped) => ipcRenderer.invoke('log:next-review', skipped),
  undoSorting: (ids) => ipcRenderer.invoke('log:undo-sorting', ids),
  hideQuick: () => ipcRenderer.invoke('quick:hide')
}

contextBridge.exposeInMainWorld('api', api)
