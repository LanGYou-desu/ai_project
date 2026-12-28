// @vitest-environment happy-dom
import { expect, it } from 'vitest'
import { mount, tick, unmount } from 'svelte'
import Notepad from '../src/apps/Notepad.svelte'
import { Kernel } from '../src/kernel/kernel.ts'
import { MemoryPersister } from '../src/drivers/disk-http.ts'
import { initialWm } from '../src/kernel/wm.ts'
import { system } from '../src/state.svelte.ts'

it('编辑后另存到新路径，原稿不变', async () => {
  const k = await Kernel.boot(new MemoryPersister(), [])
  const sys = k.sysFor('notepad', 1, { fs: 'rw' })
  sys.fs.write('/原文.txt', '原文')
  const target = document.createElement('div')
  document.body.append(target)
  const instance = mount(Notepad, { target, props: { sys, arg: '/原文.txt', winId: 1 } })
  try {
    await tick()
    const editor = target.querySelector('textarea')!
    expect(editor.value).toBe('原文')
    editor.value = '新内容'
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    editor.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, shiftKey: true, bubbles: true }))
    await tick()
    const path = target.querySelector<HTMLInputElement>('.savebar input')!
    path.value = '/副本.txt'
    path.dispatchEvent(new Event('input', { bubbles: true }))
    await tick()
    path.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await tick()
    expect(sys.fs.readText('/原文.txt')).toBe('原文')
    expect(sys.fs.readText('/副本.txt')).toBe('新内容')
    expect(editor.value).toBe('新内容')
  } finally {
    await unmount(instance)
    system.wm = initialWm
    target.remove()
    await k.flush()
  }
})
