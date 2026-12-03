---
title: useGlobalScrollLock
description: 全局共享计数的页面滚动锁，自建全屏层与 RebornDialog、RebornDrawer、RebornOverlay、showLoading 叠加时不会互相解锁。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useGlobalScrollLock` 是 `RebornDialog`、`RebornDrawer`、`RebornOverlay`、`showLoading` / `v-loading`（全屏且开启 `lock` 时）共用的页面滚动锁。所有调用方共享同一个模块级计数器：计数从 0 变为 1 时锁定页面滚动，回到 0 时才解锁。

每次调用返回一份「凭据」：`acquire()` 让计数加 1，`release()` 让计数减 1，凭据自己记着有没有持锁，所以两个方法都可以重复调用。真正锁页面的是 `@vueuse/core` 的 `useScrollLock`，全站只创建一次，由计数驱动。

自己实现全屏层（自定义抽屉、全屏预览等）需要锁滚动时应该用它，而不是另起一套锁。两套锁各管各的，一方释放时会把另一方仍需要的锁一并解开，例如抽屉还开着，页面却已经能滚动了。

## API

```ts
function useGlobalScrollLock(): {
  acquire: () => void
  release: () => void
  isHolding: () => boolean
}

// 返回的锁凭据的类型
type GlobalScrollLock = ReturnType<typeof useGlobalScrollLock>
```

没有参数。要把凭据存进带类型的对象或传给别的函数时，从 `~/composables/useGlobalScrollLock` 导入 `GlobalScrollLock` 来标注。

| 成员 | 说明 |
| :--- | :--- |
| `acquire` | 当前调用方上锁：未持锁时计数加 1，已持锁时重复调用不会重复计数。 |
| `release` | 当前调用方释放：只有持锁时才让计数减 1，计数归零时解锁页面。 |
| `isHolding` | 当前调用方是否持锁。 |

每次调用 `useGlobalScrollLock()` 都会得到一个独立的持锁标记，同一个组件里只调用一次即可。在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会自动 `release()`。

## 使用示例

```vue
<script setup lang="ts">
import { watch } from 'vue'
import { useGlobalScrollLock } from '~/composables/useGlobalScrollLock'

/** 全屏层是否打开，双向绑定 */
const open = defineModel<boolean>({ default: false })

// 在 setup 顶层取凭据：组件卸载时自动释放，不必再写 onUnmounted(release)
const { acquire, release } = useGlobalScrollLock()

// immediate：以打开状态挂载时也要上锁；服务端没有 document，acquire() 直接返回
watch(open, (value) => {
  if (value) acquire()
  else release()
}, { immediate: true })
</script>
```

有退场动画的全屏层，把释放推迟到动画结束，动画期间页面不会提前恢复滚动：

```vue
<script setup lang="ts">
import { watch } from 'vue'
import { useGlobalScrollLock } from '~/composables/useGlobalScrollLock'

interface Props {
  /** 退场动画时长，单位毫秒 */
  duration?: number
}

const props = withDefaults(defineProps<Props>(), { duration: 300 })

/** 全屏层是否打开，双向绑定 */
const open = defineModel<boolean>({ default: false })

const { acquire, release, isHolding } = useGlobalScrollLock()
let timer: ReturnType<typeof setTimeout> | undefined

watch(open, (value) => {
  clearTimeout(timer)
  if (value) acquire()
  // 只有自己持锁时才需要排定释放；动画期间组件被卸载也没关系，作用域销毁会兜底释放
  else if (isHolding()) timer = setTimeout(release, props.duration)
}, { immediate: true })
</script>
```

## 两端差异

UniApp 端没有这个函数，对应的是 [useLockScroll](/composables/use-lock-scroll)：只在 H5 平台起作用，传入「是否需要锁定」的函数后自动上锁、解锁，锁的是 `body` 而不是页面滚动元素，也不做滚动条占位。两者是互相独立的两份文件，不共享计数，逐项对照见那一页的「两端差异」。

## 使用说明

- **在 `setup` 顶层取凭据，在哪里上锁随意**：`useGlobalScrollLock()` 只在调用那一刻有活跃作用域（组件 `setup`、`effectScope`）时才登记自动释放。在事件回调里调用它拿到的凭据没有兜底，漏掉 `release()` 计数就停在大于 0，整站不能滚动。`acquire()` / `release()` 则可以在任何地方调用。
- **锁的是页面实际的滚动元素**：通过 `@vueuse/core` 的 `useScrollLock` 锁定 `document.scrollingElement`（不存在时用 `document.documentElement`），不给 `body` 加 `overflow: hidden`。原因是给 `body` 设 `overflow` 会改变 `sticky` 元素的参照容器，文档站的侧栏会因此上移。相应地，页面滚动发生在某个内部容器（例如布局里 `overflow: auto` 的主区域）而不是根元素上时，这把锁锁不住它。
- **用原生占位代替间距补偿**：计数从 0 变为 1 时，如果页面当前显示着滚动条、根元素又没有设 `scrollbar-gutter: stable`，会给 `<html>` 写上行内样式 `scrollbar-gutter: stable`，用浏览器原生的滚动条占位避免内容横向跳动，并记下原来的行内值；最后一把锁释放时还原为记下的值，没有写过就不动。直接写行内样式而不是加类名，所以不依赖项目的 Tailwind 是否扫描到这个文件。页面本来没有滚动条（短页面、浮动式滚动条），或根元素已经是 `scrollbar-gutter: stable` 时什么也不写。
- **`RebornContextMenu` 不在这个计数器里**：对话框、抽屉、遮罩与加载遮罩共用这一个计数，抽屉里再开对话框、对话框上再盖加载遮罩都不会互相解锁，滚动条占位也只做一次。`RebornContextMenu` 是例外，它展开期间靠拦截滚轮、触摸与方向键来禁止滚动，不改页面样式，也不参与计数。
- **随调用方作用域兜底释放**：在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会自动调用一次 `release()`，漏写释放也不会让计数停在大于 0、把整站滚动锁死。`release()` 是幂等的，组件自己已经释放过时这次调用什么也不做。`RebornOverlay` 关闭时还会把释放推迟到退场动画结束，避免动画期间页面提前恢复滚动，自建全屏层有退场动画时可以照此处理；`RebornDialog` 则在一次打开结束后再延后 200ms 释放，相邻两个弹窗切换时滚动条不会闪一下。
- **比调用方活得久的持锁者要在独立作用域里取凭据**：`showLoading` 的遮罩不随调用它的组件卸载而关闭，它在 `effectScope(true)` 里调用 `useGlobalScrollLock()`，锁只在遮罩 `close()` 时释放。自建的服务式全屏层同理。
- **在哪里上锁都可以**：底层的 `useScrollLock` 在全局第一次 `acquire()` 时创建，放在独立的副作用作用域里，不挂到当时所在的组件上。因此在 `setup`（包括 `immediate: true` 的 `watch` 首次回调）、生命周期钩子或事件回调里上锁效果相同，先上锁的组件卸载也不会连带解锁页面，只有计数归零才会解锁。
- **服务端安全**：没有 `document` 时 `acquire()` 直接返回，不计数。
