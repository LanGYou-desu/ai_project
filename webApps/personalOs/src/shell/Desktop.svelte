<script lang="ts">
  // 桌面：壁纸、桌面图标、窗口层、Dock、菜单栏、启动器、吸附预览
  import {
    system,
    openApp,
    openPath,
    closeWindow,
    minimizeWindow,
    closeMenus,
    cycleWallpaper,
    toggleTheme,
    toggleLauncher,
    lockScreen,
    openContextMenu,
    getKernelOrNull,
    snapPreviewRect,
    snapWindow,
    toggleMaximize,
    wmDispatch,
    onKernelEvent,
    pushToast,
  } from '../state.svelte.ts'
  import { focusedWindow } from '../kernel/wm.ts'
  import { PATHS } from '../services/installer.ts'
  import { profile } from '../data/profile.ts'
  import { APP_MAP } from '../apps/registry.ts'
  import DeskClock from './DeskClock.svelte'
  import AppIcon from '../ui/AppIcon.svelte'
  import MenuBar from './MenuBar.svelte'
  import Dock from './Dock.svelte'
  import Launcher from './Launcher.svelte'
  import ContextMenu from './ContextMenu.svelte'
  import Toasts from './Toasts.svelte'
  import WindowFrame from './WindowFrame.svelte'

  interface DeskIcon {
    app: string
    title: string
  }

  let icons = $state<DeskIcon[]>([])
  let selected = $state<string | null>(null)

  function loadIcons(): void {
    const fallback = profile.desktop.map((d) => ({ app: d.app, title: d.title }))
    const k = getKernelOrNull()
    if (!k) {
      icons = fallback
      return
    }
    try {
      const entries = k.fs.readdir(PATHS.desktop)
      const list: DeskIcon[] = []
      for (const e of entries) {
        if (e.type !== 'file' || !e.name.endsWith('.app')) continue
        try {
          const j = JSON.parse(k.fs.readText(PATHS.desktop + '/' + e.name)) as DeskIcon
          if (j.app && APP_MAP[j.app]) list.push({ app: j.app, title: j.title ?? APP_MAP[j.app].title })
        } catch {
          /* 损坏的快捷方式：跳过 */
        }
      }
      icons = list.length > 0 ? list : fallback
    } catch {
      icons = fallback
    }
  }

  $effect(() => {
    loadIcons()
    return onKernelEvent('fs:changed', () => loadIcons())
  })

  function desktopMenu(e: MouseEvent): void {
    const t = e.target as HTMLElement
    if (t.closest('.win') || t.closest('.dock') || t.closest('.menubar')) return
    e.preventDefault()
    openContextMenu(e.clientX, e.clientY, [
      { label: '新建终端窗口', glyph: 'terminal', onClick: () => openApp('terminal') },
      { label: '打开文件管理器', glyph: 'folder', onClick: () => openApp('files') },
      { separator: true },
      { label: '切换壁纸', glyph: 'grid', onClick: cycleWallpaper },
      { label: system.theme === 'glass-dark' ? '切换为亮色主题' : '切换为暗色主题', glyph: 'sun', onClick: toggleTheme },
      { label: '显示启动器', glyph: 'search', onClick: () => toggleLauncher(true) },
      { separator: true },
      { label: '重新加载系统', glyph: 'refresh', onClick: () => location.reload() },
    ])
  }

  function iconMenu(e: MouseEvent, icon: DeskIcon): void {
    e.preventDefault()
    e.stopPropagation()
    openContextMenu(e.clientX, e.clientY, [
      { label: '打开', glyph: 'external', onClick: () => openApp(icon.app) },
      { label: '在文件中显示', glyph: 'folder', onClick: () => openApp('files', PATHS.desktop) },
    ])
  }

  // 快捷键对齐 Windows 习惯（取浏览器可拦截的子集；Alt+F4 与 Win 组合被操作系统占用，用近邻键位替代）
  function onKeydown(e: KeyboardEvent): void {
    if (system.phase !== 'desktop' || e.isComposing || e.defaultPrevented) return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && !e.altKey && k === 'k') {
      e.preventDefault()
      toggleLauncher()
      return
    }
    if (e.key === 'Escape') {
      closeMenus()
      toggleLauncher(false)
      return
    }
    if (system.launcher) return
    if (e.key === 'F1') {
      e.preventDefault()
      openApp('about')
      return
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'Tab') {
      // 同 Windows：Alt+Tab 切换窗口，加 Shift 反向
      e.preventDefault()
      wmDispatch({ type: 'cycle-focus', dir: e.shiftKey ? -1 : 1 })
      return
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && (k === 'w' || k === 'm')) {
      // Alt+W 关窗 / Alt+M 最小化
      const f = focusedWindow(system.wm)
      if (!f) return
      e.preventDefault()
      if (k === 'w') closeWindow(f.id)
      else minimizeWindow(f.id)
      return
    }
    if (e.ctrlKey && e.altKey) {
      const f = focusedWindow(system.wm)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // 同 Windows 的 Win+左/右：贴左半屏 / 贴右半屏
        if (!f) return
        e.preventDefault()
        snapWindow(f.id, e.key === 'ArrowLeft' ? 'left' : 'right')
        return
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        // 同 Windows 的 Win+上/下：最大化 / 还原（未最大化则最小化）
        if (!f) return
        e.preventDefault()
        if (e.key === 'ArrowUp') {
          if (!f.maximized) toggleMaximize(f.id)
        } else if (f.maximized) {
          toggleMaximize(f.id)
        } else {
          minimizeWindow(f.id)
        }
        return
      }
      if (k === 'd') {
        // 同 Windows 的 Win+D：显示桌面；再按一次恢复
        e.preventDefault()
        const anyVisible = system.wm.windows.some((w) => !w.minimized)
        wmDispatch({ type: anyVisible ? 'minimize-all' : 'restore-all' })
        return
      }
      if (k === 'l') {
        // 同 Windows 的 Win+L：锁定屏幕（Win 键被系统占用，改用 Ctrl+Alt+L）
        e.preventDefault()
        lockScreen()
      }
    }
  }

  function emptyClick(e: PointerEvent): void {
    const t = e.target as HTMLElement
    if (!t.closest('.desk-icon')) selected = null
  }

</script>

<svelte:window onkeydown={onKeydown} />

<div class="desktop" oncontextmenu={desktopMenu} onpointerdown={emptyClick} role="presentation">
  <MenuBar />
  {#if !system.wm.windows.some(w => !w.minimized)}<DeskClock />{/if}

  <div class="icons">
    {#each icons as icon, i (i)}
      <button
        class="desk-icon"
        class:sel={selected === icon.title}
        onclick={() => openApp(icon.app)}
        onpointerdown={(e) => {
          if ((e.target as HTMLElement).closest('button')) selected = icon.title
        }}
        oncontextmenu={(e) => iconMenu(e, icon)}
        title={icon.title}
      >
        <AppIcon id={icon.app} size={54} />
        <span class="label">{icon.title}</span>
      </button>
    {/each}
  </div>

  <div class="windows" inert={system.launcher} class:dragging={system.dragging}>
    {#each system.wm.windows as win (win.id)}
      <WindowFrame {win} />
    {/each}
  </div>

  {#if system.snapHint}
    {@const rect = snapPreviewRect(system.snapHint)}
    <div
      class="snap-preview"
      style="left: {rect.x}px; top: {rect.y}px; width: {rect.w}px; height: {rect.h}px;"
    ></div>
  {/if}

  <Dock />
  <Launcher />
  <ContextMenu />
  <Toasts />
</div>

<style>
  .desktop {
    position: fixed;
    inset: 0;
    overflow: hidden;
  }

  .icons {
    position: absolute;
    top: calc(var(--bar-h) + env(safe-area-inset-top, 0px) + 3vh);
    bottom: calc(var(--dock-h) + env(safe-area-inset-bottom, 0px));
    left: calc(1.5vw + env(safe-area-inset-left, 0px));
    display: flex;
    flex-flow: column wrap;
    gap: clamp(4px, 1.6vh, 20px) 4px;
    z-index: 5;
  }
  .desk-icon {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 86px;
    padding: 6px 2px;
    border: 2px solid transparent;
    background: transparent;
    border-radius: 6px;
    cursor: pointer;
  }
  .desk-icon:hover, .desk-icon:focus-visible, .desk-icon.sel {
    background: #ecfbff44;
    border-color: #fffce399;
  }
  .desk-icon :global(svg) { filter: drop-shadow(0 3px 0 #1c1c3d66) }
  .label {
    font-size: 13px;
    font-weight: 650;
    color: #fff9eb;
    text-shadow: 0 1px #222137;
    background: #242438d9;
    border-radius: 4px;
    padding: 1px 7px 2px;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .desk-icon.sel .label { background: #17616d }
  .windows {
    position: absolute;
    inset: 0;
    z-index: 10;
    pointer-events: none;
  }
  .windows :global(.win) { pointer-events: auto }
  .windows.dragging :global(.win.active) { will-change: left, top, width, height }
  .snap-preview {
    position: absolute;
    z-index: 8;
    background: #bdefda88;
    border: 3px dashed var(--accent);
    pointer-events: none;
  }
  @media (max-height: 670px), (max-width: 760px) {
    .icons { gap: 4px }
    .desk-icon { width: 74px; padding: 2px 0; gap: 3px }
    .desk-icon :global(svg) { width: 42px; height: 42px }
    .label { font-size: 12px }
  }
  @media (max-width: 580px) and (orientation: portrait) {
    .icons {
      top: auto;
      left: 0;
      right: 0;
      bottom: calc(var(--dock-h) + env(safe-area-inset-bottom, 0px) + 3vh);
      flex-flow: row nowrap;
      justify-content: space-evenly;
      gap: 0;
      overflow-x: auto;
    }
    .desk-icon { min-width: 60px; width: 19% }
  }
</style>
