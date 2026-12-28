<script lang="ts">
  // 7 × 9 的数码字形，冒号占两格。
  const digits: Record<string, string> = {
    '0': 'M1 0h5v1h1v7H6v1H1V8H0V1h1z M2 2v5h3V2z',
    '1': 'M3 0h2v7h2v2H0V7h3V3H1V2h1V1h1z',
    '2': 'M0 1h1V0h5v1h1v4H6v1H2v1h5v2H0V5h1V4h4V2H2v1H0z',
    '3': 'M0 0h6v1h1v3H6v1h1v3H6v1H0V7h5V5H2V3h3V2H0z',
    '4': 'M0 0h2v4h2V0h2v4h1v2H6v3H4V6H0z',
    '5': 'M0 0h7v2H2v1h4v1h1v4H6v1H0V7h5V5H0z',
    '6': 'M1 0h5v2H2v1h4v1h1v4H6v1H1V8H0V1h1z M2 5v2h3V5z',
    '7': 'M0 0h7v4H6v1H5v1H4v3H2V5h1V4h1V3h1V2H0z',
    '8': 'M1 0h5v1h1v3H6v1h1v3H6v1H1V8H0V5h1V4H0V1h1z M2 2v1.5h3V2z M2 5.5V7h3V5.5z',
    '9': 'M1 0h5v1h1v7H6v1H1V7h4V6H1V5H0V1h1z M2 2v2h3V2z',
    ':': 'M0 2h2v2H0z M0 6h2v2H0z',
  }
  const offsets = [0, 8, 17, 21, 29]
  let now = $state(new Date())
  const time = $derived(now.toTimeString().slice(0, 5))
  const day = $derived(now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }))
  $effect(() => {
    const id = setInterval(() => now = new Date(), 1000)
    return () => clearInterval(id)
  })
</script>

<div class="desk-clock">
  <svg viewBox="0 0 36 9" role="img" aria-label={time} fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges">
    {#each time.split('') as digit, i (i)}
      <path transform="translate({offsets[i]} 0)" d={digits[digit]} />
    {/each}
  </svg>
  <div>{day}　{now.toLocaleDateString('zh-CN', { weekday: 'long' })}</div>
</div>

<style>
  .desk-clock {
    position: absolute;
    top: calc(var(--bar-h) + env(safe-area-inset-top, 0px) + 7.6vh);
    left: 50%;
    transform: translateX(-50%);
    color: #fff9e1;
    text-align: center;
    user-select: none;
    pointer-events: none;
  }
  svg {
    display: block;
    width: clamp(210px, min(24vw, 37vh), 360px);
    filter: drop-shadow(0 4px #204566aa) drop-shadow(0 1px 1px #1e375c77);
  }
  div div {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    white-space: nowrap;
    margin-top: 15px;
    font-size: clamp(14px, 1.25vw, 18px);
    font-weight: 700;
    letter-spacing: .1em;
    text-shadow: 0 2px 0 #245273, 0 1px 5px #0f537e;
  }
  div div::before, div div::after {
    content: '';
    width: 13px;
    height: 13px;
    background: #ffec99;
    clip-path: polygon(40% 0,60% 0,60% 25%,75% 25%,75% 40%,100% 40%,100% 60%,75% 60%,75% 75%,60% 75%,60% 100%,40% 100%,40% 75%,25% 75%,25% 60%,0 60%,0 40%,25% 40%,25% 25%,40% 25%);
  }
  @media (orientation: portrait) {
    :global(html[data-wallpaper='deep']) .desk-clock {
      top: calc(var(--bar-h) + env(safe-area-inset-top, 0px) + 12vh);
    }
  }
  @media (max-height: 520px) { .desk-clock { top: calc(var(--bar-h) + 3vh) } }
</style>
