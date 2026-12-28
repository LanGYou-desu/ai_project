// 会话服务：窗口布局、主题、壁纸、自动登录等保存在磁盘 /用户/主人/配置/session.json
import { isThemeName, isWallpaperName } from './theme.ts'
import { PATHS } from './installer.ts'

export interface SessionWindow {
  appId: string
  arg?: string
  x: number
  y: number
  w: number
  h: number
  minimized: boolean
  maximized: boolean
}

export interface SessionData {
  theme: 'glass-dark' | 'glass-light'
  wallpaper: string
  autoLogin: boolean
  onboarded: boolean
  windows: SessionWindow[]
  focusApp?: string
}

export const SESSION_PATH = PATHS.session

export const defaultSession: SessionData = {
  theme: 'glass-light',
  wallpaper: 'aurora',
  autoLogin: true,
  onboarded: false,
  windows: [],
}

export interface SessionIo {
  readText(path: string): string
  write(path: string, data: string): void
}

function validWindow(w: SessionWindow): boolean {
  return !!w && typeof w.appId === 'string' && (w.arg === undefined || typeof w.arg === 'string')
    && [w.x, w.y, w.w, w.h].every(Number.isFinite) && w.w > 0 && w.h > 0
    && typeof w.minimized === 'boolean' && typeof w.maximized === 'boolean'
}

function parseSession(text: string): SessionData {
  const raw = JSON.parse(text) as Partial<SessionData>
  const data: SessionData = { ...defaultSession, windows: [] }
  if (raw.theme && isThemeName(raw.theme)) data.theme = raw.theme
  if (raw.wallpaper && isWallpaperName(raw.wallpaper)) data.wallpaper = raw.wallpaper
  if (typeof raw.autoLogin === 'boolean') data.autoLogin = raw.autoLogin
  data.onboarded = raw.onboarded === true
  if (Array.isArray(raw.windows)) data.windows = raw.windows.filter(validWindow)
  if (typeof raw.focusApp === 'string') data.focusApp = raw.focusApp
  return data
}

export function loadSession(io: Pick<SessionIo, 'readText'>): SessionData {
  try {
    return parseSession(io.readText(SESSION_PATH))
  } catch {
    return loadSessionLocal()
  }
}

export function saveSession(io: Pick<SessionIo, 'write'>, data: SessionData): void {
  io.write(SESSION_PATH, JSON.stringify(data, null, 2) + '\n')
}

/** 兜底：没有磁盘可用时把会话存在浏览器里 */
export function loadSessionLocal(): SessionData {
  try {
    const raw = localStorage.getItem('personalos.session')
    if (!raw) return { ...defaultSession }
    return parseSession(raw)
  } catch {
    return { ...defaultSession }
  }
}

export function saveSessionLocal(data: SessionData): void {
  try {
    localStorage.setItem('personalos.session', JSON.stringify(data))
  } catch {
    /* 忽略 */
  }
}
