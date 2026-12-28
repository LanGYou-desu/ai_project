<script lang="ts">
  import { APP_ICONS, DEFAULT_APP_ICON } from './app-icons.ts'
  let { id = 'about', size = 48 }: { id?: string; size?: number } = $props()
  const paths = $derived(Object.hasOwn(APP_ICONS, id) ? APP_ICONS[id] : DEFAULT_APP_ICON)
</script>

<svg class="app-icon" width={size} height={size} viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true">
  {#each paths as path (path.fill)}
    <path fill={path.fill} d={path.d} />
  {/each}
</svg>

<style>
  svg { flex: none; filter: drop-shadow(0 2px 0 #25223640) }
</style>
