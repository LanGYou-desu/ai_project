<script lang="ts">
  // Dock：点击已聚焦的应用 = 最小化（macOS 习惯）。
  import {
    system,
    openApp,
    focusWindow,
    minimizeWindow,
    restoreWindow,
    closeWindow,
    openContextMenu,
    toggleLauncher,
  } from '../state.svelte.ts'
  import { topAppWindow } from '../kernel/wm.ts'
  import { APP_MAP, DOCK_PINNED } from '../apps/registry.ts'
  import AppIcon from '../ui/AppIcon.svelte'

  const running = $derived(new Set(system.wm.windows.map((w) => w.appId)))
  const extraRunning = $derived([...running].filter((id) => !DOCK_PINNED.includes(id) && APP_MAP[id]))
  const items = $derived([...DOCK_PINNED, ...extraRunning])

  function clickApp(appId: string): void {
    const top = topAppWindow(system.wm, appId)
    if (!top) return openApp(appId)
    if (top.minimized) {
      restoreWindow(top.id)
      return
    }
    if (system.wm.focusId === top.id) {
      minimizeWindow(top.id)
      return
    }
    focusWindow(top.id)
  }

  function appMenu(e: MouseEvent, appId: string): void {
    e.preventDefault()
    e.stopPropagation()
    const wins = system.wm.windows.filter((w) => w.appId === appId)
    openContextMenu(e.clientX, e.clientY, [
      { label: '打开', glyph: 'external', onClick: () => openApp(appId) },
      ...wins.map(w => ({
        label: w.title,
        glyph: 'list',
        onClick: () => w.minimized ? restoreWindow(w.id) : focusWindow(w.id),
      })),
      { separator: true },
      {
        label: '关闭窗口',
        glyph: 'x',
        danger: true,
        disabled: wins.length === 0,
        onClick: () => {
          for (const w of [...system.wm.windows]) if (w.appId === appId) closeWindow(w.id)
        },
      },
    ])
  }
</script>

<div class="dock-wrap">
  <div class="dock">
    <button class="item launcher" onclick={() => toggleLauncher()} title="启动器" aria-label="启动器">
      <AppIcon id="launcher" size={42} />
      <span class="label">启动器</span>
    </button>

    <div class="divider"></div>

    {#each items as appId (appId)}
      {@const def = APP_MAP[appId]}
      {#if def}
        <button
          class="item"
          class:active={system.wm.windows.some(w => w.appId === appId && w.id === system.wm.focusId)}
          onclick={() => clickApp(appId)}
          oncontextmenu={(e) => appMenu(e, appId)}
          title={def.title}
        >
          <AppIcon id={def.icon} size={46} />
          {#if running.has(appId)}<span class="dot"></span>{/if}
          <span class="label">{def.title}</span>
        </button>
      {/if}
    {/each}
  </div>
</div>

<style>
  .dock-wrap {
    position: absolute;
    bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    z-index: 300;
    pointer-events: none;
  }
  .dock {
    pointer-events: auto;
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 5px 11px 8px;
    background: var(--surface);
    border: 3px solid var(--ink);
    border-radius: 12px;
    box-shadow: inset 0 3px var(--highlight), inset 0 -4px var(--stroke), 0 5px #24213488;
    max-width: calc(100vw - 16px);
  }
  .divider { width: 2px; height: 36px; margin: 0 3px; background: var(--stroke) }
  .item {
    position: relative;
    display: grid;
    place-items: center;
    width: 55px;
    height: 53px;
    background: transparent;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    padding: 0;
    transition: transform var(--dur-fast);
  }
  .item.active { background: var(--surface-hover) }
  .item .label {
    display: none;
    position: absolute;
    bottom: calc(100% + 9px);
    background: var(--surface);
    border: 2px solid var(--ink);
    border-radius: 5px;
    padding: 3px 9px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: var(--shadow-pop);
    pointer-events: none;
  }
  @media (hover: hover) {
    .item:hover { transform: translateY(-6px) }
    .item:hover .label { display: block }
  }
  .dot { position: absolute; bottom: -2px; width: 12px; height: 3px; background: var(--text) }
  @media (max-width: 760px), (max-height: 500px) {
    .dock-wrap { bottom: calc(9px + env(safe-area-inset-bottom, 0px)) }
    .dock { padding: 2px 6px 5px; gap: 2px; border-width: 2px; overflow-x: auto; scrollbar-width: none }
    .item { width: clamp(36px, 12vw, 46px); flex: none; height: 44px }
    .item :global(svg) { width: 34px; height: 34px }
    .item:hover { transform: none }
    .item:hover .label { display: none }
  }
</style>
