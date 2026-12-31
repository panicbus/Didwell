/// <reference types="vite/client" />
import type { Api } from '../../preload/api.ts'

declare global {
  interface Window {
    api: Api
  }
}
