<script lang="ts">
  import AppIcon from '../ui/AppIcon.svelte'
</script>

<div class="off">
  <AppIcon size={64} />
  <strong>Personal OS 已关机</strong>
  <span>磁盘已同步，可以关闭此页面。</span>
  <button class="btn primary" onclick={() => location.reload()}>重新开机</button>
</div>

<style>
  .off { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center;
    background: #242636; color: #fff6dc; gap: 14px }
  strong { font: bold 18px var(--font-mono) }
</style>
