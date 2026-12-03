---
title: useFloatingHost
description: 弹窗、抽屉把自身的显隐提供给内部的下拉、气泡与文字提示，容器关闭时这些传送到 body 的浮层一并收起。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useFloatingHost` 解决的是「容器关了，里面展开着的浮层还留在页面上」。`RebornDialog` 没开 `destroy-on-close`、`RebornDrawer` 关闭时，内容只是隐藏，组件没有卸载；而内容里展开着的下拉、气泡卡片、文字提示的面板传送到了 `body`，不会跟着容器一起隐藏。最典型的情况是按 Esc 关闭弹窗：气泡卡片自己不响应 Esc，弹窗消失后它孤零零地留在原处。

这个文件导出一对函数。容器调用 `provideFloatingHost()` 把「当前是否展开」提供给后代；浮层调用 `useFloatingHost()` 订阅它，容器开始关闭的那一刻收起自己。

它是库内组件之间的协作约定，业务代码基本用不到：`RebornDialog`、`RebornDrawer` 是提供方，`RebornSelectTrigger`（各下拉类组件共用）、`RebornPopover`、`RebornTooltip` 是订阅方，直接使用这些组件时联动已经生效。只有两种情况需要自己调用：封装了一个内容「隐藏但不卸载」的容器，或封装了一个面板传送到容器之外的浮层。

## API

```ts
// 容器侧：向内部浮层提供「当前是否展开」
function provideFloatingHost(visible: () => boolean): void

// 浮层侧：所在容器关闭时收起自己
function useFloatingHost(options: FloatingHostOptions): void

interface FloatingHostOptions {
  open: () => boolean
  onHidden: () => void
  onHostHidden?: () => void
}
```

| 成员 | 说明 |
| :--- | :--- |
| `provideFloatingHost(visible)` | `visible` 是返回容器当前是否展开的函数，内部通过 `provide` 下发给所有后代。返回的值变为 `false` 的时刻就是内部浮层收起的时刻，所以应当传「开始关闭」就变 `false` 的那个状态，而不是离场动画结束才变的状态。 |
| `useFloatingHost(options)` | 订阅最近一层容器的显隐。不在任何容器内时什么也不做，没有返回值。 |
| `options.open` | 浮层当前是否展开。容器关闭时它返回 `false` 的话不会调用 `onHidden`。 |
| `options.onHidden` | 容器关闭、且浮层正展开着时调用，在这里把浮层收起。 |
| `options.onHostHidden` | 可选。容器关闭时无条件调用，不看浮层是否展开，先于 `onHidden` 执行。用来取消还没到点的延时打开。 |

注入键没有导出，容器与浮层只能通过这两个函数接入。

## 使用示例

### 浮层侧：容器关闭时收起自己

```vue
<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { useFloatingHost } from '~/composables/useFloatingHost'

/** 面板是否展开，双向绑定 */
const open = defineModel<boolean>('open', { default: false })

/** 悬停后延时打开的定时器 */
let openTimer: ReturnType<typeof setTimeout> | undefined

function cancelPendingOpen() {
  clearTimeout(openTimer)
  openTimer = undefined
}

function onMouseEnter() {
  cancelPendingOpen()
  openTimer = setTimeout(() => {
    open.value = true
  }, 200)
}

function onMouseLeave() {
  cancelPendingOpen()
  open.value = false
}

// 在 setup 顶层调用；不在弹窗、抽屉里时这一行什么也不做
useFloatingHost({
  open: () => open.value,
  // 容器关闭时面板正展开着：收起
  onHidden: () => {
    open.value = false
  },
  // 容器关闭时无条件调用：延时还没到就取消，否则到点后面板会出现在已关闭的容器上
  onHostHidden: cancelPendingOpen,
})

onBeforeUnmount(cancelPendingOpen)
</script>

<template>
  <button type="button" @mouseenter="onMouseEnter" @mouseleave="onMouseLeave">
    更多
  </button>
  <!-- 面板传送到 body，容器隐藏时不会跟着隐藏，所以需要上面的订阅 -->
  <Teleport v-if="open" to="body">
    <div class="fixed right-4 top-16 z-[3000] rounded-lg border border-gray-3 bg-gray-1 p-3 shadow-lg">
      <slot />
    </div>
  </Teleport>
</template>
```

### 容器侧：自己封装的「隐藏不卸载」容器

```vue
<script setup lang="ts">
import { provideFloatingHost } from '~/composables/useFloatingHost'

/** 面板是否展开，双向绑定 */
const open = defineModel<boolean>('open', { default: false })

// 在 setup 顶层调用；内容用 v-show 隐藏、不会卸载，所以要通知里面的浮层
provideFloatingHost(() => open.value)
</script>

<template>
  <section v-show="open" class="rounded-xl border border-gray-3 p-4">
    <!-- 这里的 RebornSelect、RebornPopover、RebornTooltip 会在 open 变为 false 时自行收起 -->
    <slot />
  </section>
</template>
```

## 使用说明

- **两个函数都必须在组件 `setup` 顶层调用**：它们分别基于 `provide` 和 `inject`，在事件回调或组件之外调用不生效。订阅用的 `watch` 随调用它的组件卸载而停止，不需要手动清理。
- **只认最近一层容器**：浮层订阅的是组件树上离它最近的那个提供方。抽屉里的弹窗里的下拉只跟随弹窗；外层抽屉关闭时，弹窗自己不会因此关闭，下拉也就不会收到通知。
- **`onHidden` 管已展开的，`onHostHidden` 管还没展开的**：容器由展开变为关闭时通知一次，先无条件调用 `onHostHidden`，再在浮层正展开着时调用 `onHidden`。浮层带延时打开（悬停触发、设置了打开延时）时，容器关闭那一刻浮层还没展开，`onHidden` 不会被调用，挂起的定时器要靠 `onHostHidden` 取消，否则到点后浮层会显示在已关闭的容器上。库内 `RebornTooltip` 用它清显隐定时器，`RebornPopover` 用它取消悬停任务；`RebornSelectTrigger` 没有延时打开，没有传。`onHostHidden` 在浮层没展开时同样会被调用，里面只放取消定时器这类可以重复执行的操作。
- **只通知变化，不拦之后的打开**：订阅的是显隐的变化。容器已经关闭之后浮层再被打开，不会收到通知，也不会被拦下。
- **容器卸载内容时不需要它**：`RebornDialog` 开了 `destroy-on-close`，或容器用 `v-if` 控制内容时，里面的浮层随内容一起卸载，面板自然消失。提供方只对「隐藏但保留」的内容有意义，不过多调用一次也没有副作用。
- **`onHidden` 在本轮渲染之前执行**：订阅用的是默认时机的 `watch`，容器的显隐状态变化后、这一轮 DOM 更新之前回调，所以浮层与容器在同一轮渲染里一起开始收起，不会先后错开一帧。
- **与 `useFloatingDismiss` 配合**：两者各管一件事，`useFloatingDismiss` 负责点外面、滚动时收起，`useFloatingHost` 负责容器关闭时收起。自己封装浮层组件时通常两个都要接，写法见 [useFloatingDismiss](/composables/use-floating-dismiss) 的示例。
- **服务端安全**：只有 `provide` / `inject` 和一个 `watch`，不访问 DOM。
