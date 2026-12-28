<script lang="ts">
  import { onMount } from 'svelte'
  import { system, enterDesktop } from '../state.svelte.ts'
  import { profile } from '../data/profile.ts'
  import AppIcon from '../ui/AppIcon.svelte'
  import DeskClock from './DeskClock.svelte'
  let unlock: HTMLButtonElement
  onMount(() => unlock.focus({ preventScroll: true }))
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); enterDesktop() } }} />

<div class="login">
  <DeskClock />
  <div class="raised fade-up">
    <AppIcon size={60} />
    <strong>{profile.owner}</strong>
    <button bind:this={unlock} class="btn primary" onclick={enterDesktop}>{system.locked ? '解锁' : '进入桌面'}<kbd>Enter</kbd></button>
    <label><input type="checkbox" bind:checked={system.autoLogin} />自动进入桌面</label>
  </div>
</div>

<style>
  .login {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: #15213a33;
    padding-top: 15vh;
  }
  .raised { display: grid; justify-items: center; gap: 14px; padding: 26px 42px; }
  strong { font-size: 20px }
  button { padding: 9px 25px; gap: 12px }
  label { display: flex; gap: 6px; font-size: 13px; align-items: center; cursor: pointer }
  @media (max-height: 580px) {
    .login { padding: 0 }
    .login :global(.desk-clock) { display: none }
  }
</style>
