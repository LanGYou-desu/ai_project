<script lang="ts">
  // 窗口框：标题栏 + 拖拽 + 八向缩放 + 贴边吸附（吸附预览由 Desktop 渲染）
  import {
    system,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
    snapWindow,
    snapRegionAt,
    openContextMenu,
    getKernelOrNull,
    pushToast,
    sysForWindow,
  } from '../state.svelte.ts'
  import { APP_MAP } from '../apps/registry.ts'
  import { MIN_W, MIN_H, type WinState, type Rect } from '../kernel/wm.ts'
  import AppIcon from '../ui/AppIcon.svelte'
  import Glyph from '../ui/Glyph.svelte'

  interface Props {
    win: WinState
  }
  let { win }: Props = $props()

  const active = $derived(system.wm.focusId === win.id)
  const def = $derived(APP_MAP[win.appId])
  const sys = $derived(sysForWindow(win.id))
  const arg = $derived(win.arg)

  let drag: { px: number; py: number; x: number; y: number } | null = null
  let resize: { dir: string; px: number; py: number; rect: Rect } | null = null

  /** 八向缩放手柄的方向（鼠标热区，不参与键盘导航） */
  const RESIZE_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const

  /** 右键标题栏：Windows 式窗口系统菜单 */
  function titleMenu(e: MouseEvent): void {
    e.preventDefault()
    openContextMenu(e.clientX, e.clientY, [
      { label: win.maximized ? '还原窗口' : '最大化', glyph: 'expand', onClick: () => toggleMaximize(win.id) },
      { label: '最小化', glyph: 'minus', onClick: () => minimizeWindow(win.id) },
      { separator: true },
      { label: '关闭窗口', glyph: 'x', danger: true, onClick: () => closeWindow(win.id) },
    ])
  }

  /** 应用崩溃（渲染/副作用抛错）：记内核日志 + 提示，窗口内显示重试面板 */
  function reportAppCrash(error: unknown): void {
    const msg = error instanceof Error ? error.message : String(error)
    getKernelOrNull()?.log.err('app', `${win.appId} 崩溃：${msg}`)
    pushToast({ title: '应用异常', body: `${win.title} 内部出错，已隔离在窗口内`, kind: 'err' })
  }

  function onTitleDown(e: PointerEvent): void {
    if ((e.target as HTMLElement).closest('.tl-group')) {
      return
    }
    focusWindow(win.id)
    if (win.maximized || system.mobile || e.button !== 0) return
    const el = e.currentTarget as HTMLElement
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    drag = { px: e.clientX, py: e.clientY, x: win.rect.x, y: win.rect.y }
    system.dragging = true
  }

  function onTitleMove(e: PointerEvent): void {
    if (!drag) return
    moveWindow(win.id, drag.x + (e.clientX - drag.px), drag.y + (e.clientY - drag.py))
    system.snapHint = snapRegionAt(e.clientX, e.clientY)
  }

  function onTitleUp(e: PointerEvent): void {
    system.dragging = false
    if (!drag) return
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    drag = null
    if (system.snapHint) {
      snapWindow(win.id, system.snapHint)
    } else {
      system.snapHint = null
    }
  }

  function onResizeDown(e: PointerEvent, dir: string): void {
    e.stopPropagation()
    focusWindow(win.id)
    const el = e.currentTarget as HTMLElement
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    resize = { dir, px: e.clientX, py: e.clientY, rect: { ...win.rect } }
    system.dragging = true
  }

  function onResizeMove(e: PointerEvent): void {
    const r = resize
    if (!r) return
    const dx = e.clientX - r.px
    const dy = e.clientY - r.py
    let { x, y, w, h } = r.rect
    if (r.dir.includes('e')) w = r.rect.w + dx
    if (r.dir.includes('s')) h = r.rect.h + dy
    if (r.dir.includes('w')) {
      x = r.rect.x + dx
      w = r.rect.w - dx
      if (w < MIN_W) {
        x = r.rect.x + r.rect.w - MIN_W
        w = MIN_W
      }
    }
    if (r.dir.includes('n')) {
      y = r.rect.y + dy
      h = r.rect.h - dy
      if (h < MIN_H) {
        y = r.rect.y + r.rect.h - MIN_H
        h = MIN_H
      }
    }
    if (w < MIN_W) w = MIN_W
    if (h < MIN_H) h = MIN_H
    resizeWindow(win.id, { x, y, w, h })
  }

  function onResizeUp(e: PointerEvent): void {
    system.dragging = false
    if (!resize) return
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* 忽略 */
    }
    resize = null
  }
</script>

<div
  class="win"
  class:active
  class:maximized={win.maximized}
  style="left: {win.rect.x}px; top: {win.rect.y}px; width: {win.rect.w}px; height: {win.rect.h}px; z-index: {10 + win.z}; display: {win.minimized ? 'none' : 'flex'};"
  onpointerdown={() => focusWindow(win.id)}
  role="dialog"
  aria-label={win.title}
  tabindex="-1"
>
  <!-- 自绘标题栏（拖拽/双击最大化）；键盘用户可用 Alt+Tab、Dock 与菜单栏操作窗口 -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header class="titlebar" onpointerdown={onTitleDown} onpointermove={onTitleMove} onpointerup={onTitleUp} onpointercancel={onTitleUp} ondblclick={(e) => { if (!(e.target as Element).closest("button")) toggleMaximize(win.id) }} oncontextmenu={titleMenu}>
    <AppIcon id={win.appId} size={24} />
    <div class="title">{win.title}</div>
    <div class="tl-group">
      <button aria-label="最小化" onclick={() => minimizeWindow(win.id)}><Glyph name="minus" size={15} stroke={3} /></button>
      {#if !system.mobile}
        <button aria-label={win.maximized ? '还原窗口' : '最大化'} onclick={() => toggleMaximize(win.id)}><Glyph name="expand" size={14} stroke={2.5} /></button>
      {/if}
      <button class="close" aria-label="关闭" onclick={() => closeWindow(win.id)}><Glyph name="x" size={16} stroke={3} /></button>
    </div>
  </header>

  <div class="body">
    {#if def}
      {@const Comp = def.component}
      <!-- 崩溃隔离：单个应用出错不至于带走整个桌面 -->
      <svelte:boundary onerror={reportAppCrash}>
        <Comp {sys} {arg} winId={win.id} />
        {#snippet failed(error, reset)}
          <div class="crash">
            <Glyph name="warn" size={26} />
            <div class="crash-title">这个应用崩溃了</div>
            <div class="crash-msg mono">{error instanceof Error ? error.message : String(error)}</div>
            <div class="crash-actions">
              <button class="btn" onclick={reset}>重试</button>
              <button class="btn" onclick={() => closeWindow(win.id)}>关闭窗口</button>
            </div>
          </div>
        {/snippet}
      </svelte:boundary>
    {/if}
  </div>

  {#if !win.maximized && !system.mobile}
    {#each RESIZE_DIRS as dir (dir)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="rz {dir}" onpointerdown={(e) => onResizeDown(e, dir)} onpointermove={onResizeMove} onpointerup={onResizeUp} onpointercancel={onResizeUp}></div>
    {/each}
  {/if}
</div>

<style>
  .win {
    position: absolute;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border-radius: 9px;
    overflow: hidden;
    background: var(--surface-strong);
    border: 2px solid var(--ink);
    box-shadow: var(--shadow-pop);
    animation: po-window-in .15s ease-out;
  }
  .win.active { box-shadow: var(--shadow-window) }
  .win.maximized { border-radius: 0 }
  .titlebar {
    display: flex;
    align-items: center;
    gap: 9px;
    flex: none;
    height: 42px;
    padding: 0 8px 0 12px;
    cursor: grab;
    touch-action: none;
    user-select: none;
    border-bottom: 2px solid var(--ink);
    background: var(--surface-soft);
    box-shadow: inset 0 2px var(--highlight);
  }
  .titlebar:active { cursor: grabbing }
  .active .titlebar { background: var(--titlebar) }
  .tl-group { display: flex; gap: 6px }
  .tl-group button {
    display: grid;
    place-items: center;
    padding: 0;
    width: 25px;
    height: 25px;
    border-radius: 4px;
    background: #fff9e7;
    border: 2px solid var(--ink);
    color: #242237;
    cursor: pointer;
    box-shadow: 0 2px var(--ink);
  }
  .tl-group .close { background: #ff897d }
  .tl-group button:hover { filter: brightness(.9) }
  .tl-group button:active { transform: translateY(2px); box-shadow: none }
  .title {
    flex: 1;
    font-size: 14px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  @media (max-width: 760px) {
    .win {
      inset: calc(var(--bar-h) + env(safe-area-inset-top)) 0 calc(var(--dock-h) + env(safe-area-inset-bottom)) !important;
      width: auto !important;
      height: auto !important;
      border-radius: 0;
    }
    .tl-group button { width: 32px; height: 30px }
    .titlebar { cursor: default }
  }
  .body {
    container-type: inline-size;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .rz {
    position: absolute;
    z-index: 3;
    touch-action: none;
  }
  .rz.n {
    top: -3px;
    left: 10px;
    right: 10px;
    height: 7px;
    cursor: ns-resize;
  }
  .rz.s {
    bottom: -3px;
    left: 10px;
    right: 10px;
    height: 7px;
    cursor: ns-resize;
  }
  .rz.e {
    right: -3px;
    top: 10px;
    bottom: 10px;
    width: 7px;
    cursor: ew-resize;
  }
  .rz.w {
    left: -3px;
    top: 10px;
    bottom: 10px;
    width: 7px;
    cursor: ew-resize;
  }
  .rz.ne,
  .rz.nw,
  .rz.se,
  .rz.sw {
    width: 13px;
    height: 13px;
  }
  .rz.ne {
    top: -3px;
    right: -3px;
    cursor: nesw-resize;
  }
  .rz.nw {
    top: -3px;
    left: -3px;
    cursor: nwse-resize;
  }
  .rz.se {
    bottom: -3px;
    right: -3px;
    cursor: nwse-resize;
  }
  .rz.sw {
    bottom: -3px;
    left: -3px;
    cursor: nesw-resize;
  }
  /* 触屏：放大八向缩放手柄，方便手指点中 */
  @media (pointer: coarse) {
    .rz.n,
    .rz.s {
      height: 14px;
    }
    .rz.e,
    .rz.w {
      width: 14px;
    }
    .rz.ne,
    .rz.nw,
    .rz.se,
    .rz.sw {
      width: 22px;
      height: 22px;
    }
  }
  .crash {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 26px;
    text-align: center;
    color: var(--text-dim);
  }
  .crash-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--text);
  }
  .crash-msg {
    font-size: 12px;
    max-width: 90%;
    overflow-wrap: anywhere;
  }
  .crash-actions {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }
  .crash-actions .btn {
    padding: 6px 14px;
    border-radius: 5px;
    border: 1px solid var(--stroke);
    background: var(--surface-strong);
    color: var(--text);
    font-size: 12px;
    cursor: pointer;
  }
  .crash-actions .btn:hover {
    border-color: var(--stroke-strong);
  }
</style>
