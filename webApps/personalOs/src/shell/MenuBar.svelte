<script lang="ts">
  // 菜单栏：Logo 菜单 + 应用菜单 + 状态区（磁盘活动 / 主题 / 搜索 / 时钟）
  import {
    system,
    getKernelOrNull,
    openApp,
    openContextMenu,
    toggleLauncher,
    toggleTheme,
    cycleWallpaper,
    shutdownSystem,
    rebootSystem,
    lockScreen,
    pushToast,
    refreshUsage,
    saveSessionNow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
  } from '../state.svelte.ts'
  import { focusedWindow } from '../kernel/wm.ts'
  import AppIcon from '../ui/AppIcon.svelte'
  import Glyph from '../ui/Glyph.svelte'
  import type { MenuItem } from '../state.svelte.ts'

  let now = $state(new Date())
  let lastWrite = $state(0)
  let tick = $state(0)

  $effect(() => {
    const id = setInterval(() => {
      now = new Date()
      tick++
    }, 1000)
    return () => clearInterval(id)
  })

  $effect(() => {
    const w = system.diskWrites
    if (w > 0) lastWrite = Date.now()
  })

  const busy = $derived.by(() => {
    tick
    return Date.now() - lastWrite < 1500
  })

  const focused = $derived(focusedWindow(system.wm))
  const appTitle = $derived(focused ? focused.title : '桌面')

  const time = $derived(now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }))
  const day = $derived(now.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' }))

  function drop(e: MouseEvent, items: MenuItem[]): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openContextMenu(Math.round(r.left), Math.round(r.bottom + 6), items)
  }

  function logoMenu(e: MouseEvent): void {
    drop(e, [
      { label: '关于我', glyph: 'info', onClick: () => openApp('about') },
      { label: '系统设置', glyph: 'gear', onClick: () => openApp('settings') },
      { separator: true },
      {
        label: '立即同步磁盘',
        glyph: 'save',
        onClick: () => {
          const k = getKernelOrNull()
          if (!k) return
          saveSessionNow()
          void k.flush().then((ok) => {
            if (!ok) return
            refreshUsage()
            pushToast({ title: '磁盘已同步', body: '内存盘已写回磁盘镜像。', kind: 'ok' })
          })
        },
      },
      { label: '切换壁纸', glyph: 'grid', onClick: cycleWallpaper },
      { label: '切换主题', glyph: 'sun', onClick: toggleTheme },
      { separator: true },
      { label: '锁定屏幕', glyph: 'lock', onClick: lockScreen },
      { label: '重启…', glyph: 'refresh', onClick: rebootSystem },
      { label: '关机…', glyph: 'power', danger: true, onClick: () => void shutdownSystem() },
    ])
  }

  function appMenu(e: MouseEvent): void {
    const f = focused
    if (!f) return fileMenu(e)
    drop(e, [
      { label: '最小化', glyph: 'minus', onClick: () => minimizeWindow(f.id) },
      {
        label: f.maximized ? '还原窗口' : '最大化',
        glyph: 'expand',
        onClick: () => toggleMaximize(f.id),
      },
      { separator: true },
      { label: '关闭窗口', glyph: 'x', danger: true, onClick: () => closeWindow(f.id) },
    ])
  }

  function fileMenu(e: MouseEvent): void {
    drop(e, [
      { label: '新建终端窗口', glyph: 'terminal', onClick: () => openApp('terminal') },
      { label: '打开文件管理器', glyph: 'folder', onClick: () => openApp('files') },
      { separator: true },
      {
        label: '关闭全部窗口',
        glyph: 'x',
        danger: true,
        disabled: system.wm.windows.length === 0,
        onClick: () => {
          for (const w of [...system.wm.windows]) closeWindow(w.id)
        },
      },
    ])
  }

  function viewMenu(e: MouseEvent): void {
    drop(e, [
      { label: '显示启动器', glyph: 'search', onClick: () => toggleLauncher(true) },
      { separator: true },
      { label: '切换主题', glyph: 'sun', onClick: toggleTheme },
      { label: '切换壁纸', glyph: 'grid', onClick: cycleWallpaper },
    ])
  }
</script>

<div class="menubar">
  <button class="brand" onclick={logoMenu} aria-label="系统菜单">
    <AppIcon size={27} /> Personal OS
  </button>
  <button class="current" onclick={appMenu}>{appTitle}</button>
  <button class="optional" onclick={fileMenu}>操作</button>
  <button class="optional" onclick={viewMenu}>视图</button>
  <button class="optional" onclick={() => openApp('settings')}>设置</button>
  <div class="space"></div>
  <button class="search" onclick={() => toggleLauncher()} aria-label="搜索" title="搜索应用和文件">
    <Glyph name="search" size={17} /><span>搜索</span><kbd>Ctrl K</kbd>
  </button>
  <button class="status" class:warn={!!system.saveError} title={system.saveError || '磁盘与备份'}
    onclick={() => openApp('settings')} aria-label="磁盘状态">
    <Glyph name={system.saveError ? 'warn' : 'database'} size={17} />
    <i class:busy></i>
  </button>
  <button onclick={toggleTheme} aria-label="切换主题" title="切换主题">
    <Glyph name={system.theme === 'glass-dark' ? 'sun' : 'moon'} size={18} />
  </button>
  <button class="clock" onclick={() => pushToast({ title: day, body: now.toLocaleTimeString('zh-CN') })}>
    <span>{day}</span>{time}
  </button>
  <button class="power" onclick={logoMenu} aria-label="电源菜单"><Glyph name="power" size={17} /></button>
</div>

<style>
  .menubar {
    position: absolute;
    inset: 0 0 auto;
    padding: env(safe-area-inset-top, 0px) max(1vw,env(safe-area-inset-right)) 0 max(1vw,env(safe-area-inset-left));
    height: calc(var(--bar-h) + env(safe-area-inset-top, 0px));
    background: var(--surface);
    border-bottom: 2px solid var(--ink);
    box-shadow: inset 0 -2px var(--stroke), 0 2px #24233633;
    display: flex;
    align-items: center;
    gap: 2px;
    z-index: 400;
    user-select: none;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: transparent;
    height: 32px;
    padding: 0 10px;
    font-size: 13px;
    font-weight: 550;
    white-space: nowrap;
    cursor: pointer;
    border: 0;
    border-radius: 4px;
  }
  button:hover { background: var(--surface-hover) }
  .brand { font: 900 18px/1 'Courier New', monospace; letter-spacing: -1px; margin-right: 6px }
  .current { display: block; max-width: 16vw; font-weight: 700; overflow: hidden; text-overflow: ellipsis }
  .space { flex: 1 }
  .search { margin-right: 8px }
  kbd { border-color: var(--stroke-strong); font-weight: 600; padding: 0 4px; border-radius: 3px }
  .clock { font-variant-numeric: tabular-nums; font-weight: 650 }
  .status { gap: 4px }
  i { background: #61d792; width: 8px; height: 8px; border: 1.5px solid var(--ink); border-radius: 50% }
  i.busy { background: #ffbc4d }
  .warn i { background: var(--err) }
  @media (max-width: 840px) {
    .optional, span, kbd { display: none }
    button { padding: 0 7px }
    .brand, .search { margin-right: 0 }
  }
  @media (max-width: 540px) {
    .current, .status:not(.warn) { display: none }
    button { padding: 0 5px; height: 36px }
    .brand { font-size: 16px; gap: 4px }
  }
  @media (max-width: 370px) { .power { display: none } }
</style>
