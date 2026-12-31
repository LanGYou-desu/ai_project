// Bound native allocations independently of the HTTP connection lifetime.
// A disconnected caller must not release a slot still occupied by native work.
export function createPool(capacity, maxWaiting = 0) {
  let active = 0;
  const waiting = [];
  async function run(task) {
    if (active < capacity) active++;
    else {
      if (waiting.length >= maxWaiting) {
        throw Object.assign(new Error('当前请求较多，请稍后重试'), {status:429});
      }
      await new Promise(resolve => waiting.push(resolve));
    }
    try {
      return await task();
    } finally {
      if (waiting.length) waiting.shift()();
      else active--;
    }
  }
  return {run, stats: () => ({active, waiting:waiting.length})};
}

// Covers and post images share a single native memory budget.
export const imageTasks = createPool(1, 6);
