<script lang="ts">
  import { system, skipBoot } from '../state.svelte.ts'
  import AppIcon from '../ui/AppIcon.svelte'
</script>

<svelte:window onkeydown={skipBoot} />

<div class="boot">
  <AppIcon size={72} />
  <strong>Personal OS</strong>
  {#if system.bootError}
    <p role="alert">{system.bootError}</p>
    <button class="btn primary" onclick={() => location.reload()}>重试</button>
  {:else}
    <div class="meter"></div>
    <span>{system.bootLines.at(-1)?.text ?? '正在启动'}</span>
    <button onclick={skipBoot}>跳过启动动画</button>
  {/if}
</div>

<style>
  .boot {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: #fff4d5;
    background: #242636;
    font: 13px var(--font-mono);
  }
  strong { font: 900 26px 'Courier New', monospace }
  .meter {
    width: 190px;
    height: 12px;
    border: 2px solid;
    padding: 2px;
  }
  .meter::after {
    content: '';
    display: block;
    height: 100%;
    background: repeating-linear-gradient(90deg, #83f1ce 0 8px, transparent 8px 10px);
    animation: load .65s steps(18) both;
  }
  @keyframes load { from { width: 0 } to { width: 100% } }
  span, p { max-width: 90%; text-align: center; overflow-wrap: anywhere }
  button:not(.btn) { border: 0; background: none; color: #c4c7d9; cursor: pointer; padding: 10px }
</style>
