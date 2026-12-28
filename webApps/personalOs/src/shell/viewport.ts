import type { Viewport } from '../kernel/wm.ts'

export const MENUBAR_H = 42

export function viewport(): Viewport {
  const top = MENUBAR_H + safeAreaTop()
  const w = window.innerWidth
  const h = window.innerHeight - (w <= 760 || window.innerHeight <= 500 ? 72 : 96) - safeAreaBottom
  return { w, h, top }
}

// —— 安全区（刘海屏 / 圆角屏）：读取 env(safe-area-inset-top)，旋转时重算 ——

let _safeTop = -1
let safeAreaBottom = 0

export function safeAreaTop(): number {
  if (_safeTop >= 0) return _safeTop
  if (typeof document === 'undefined' || !document.body) return 0
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none'
  document.body.appendChild(probe)
  _safeTop = Math.round(probe.getBoundingClientRect().height)
  probe.style.height = 'env(safe-area-inset-bottom,0px)'
  safeAreaBottom = Math.round(probe.getBoundingClientRect().height)
  probe.remove()
  return _safeTop
}

export function watchViewport(setMobile: (mobile: boolean) => void, reflow: () => void): () => void {
  const mq = window.matchMedia('(max-width: 760px)')
  const apply = () => {
    setMobile(mq.matches)
  }
  apply()
  mq.addEventListener('change', apply)

  // 旋转 / 改窗口 / 手机地址栏收放：重置安全区缓存并把窗口拉回屏内（防抖）
  let timer: number | undefined
  const onResize = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      _safeTop = -1
      reflow()
    }, 140)
  }
  window.addEventListener('resize', onResize)
  window.addEventListener('orientationchange', onResize)
  return () => {
    window.clearTimeout(timer)
    mq.removeEventListener('change', apply)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('orientationchange', onResize)
  }
}
