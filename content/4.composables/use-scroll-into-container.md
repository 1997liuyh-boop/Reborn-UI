---
title: useScrollIntoContainer
description: 把元素滚进它最近的滚动容器，不连带滚动页面与其它祖先容器，平滑滚动用自带的补间，RebornMenu 定位到选中项时用它。
category: 列表
navigation:
  badges:
    - label: Web
      color: info
---

`useScrollIntoContainer` 是原生 `element.scrollIntoView()` 的替代：把元素滚到可见，但**只滚最近的那个滚动容器**。

原生的 `scrollIntoView` 会让所有祖先滚动容器一起动，包括页面本身。侧栏菜单挂载时用它定位到选中项，整页会被拽到菜单所在的位置；侧栏与内容区各自滚动的布局里尤其明显。这个函数自下而上找到第一个在该方向上真正可滚动的祖先，只改它的 `scrollTop` / `scrollLeft`，找到 `body` 为止，页面本身不算。

平滑滚动用自带的 rAF 补间而不是原生的 `behavior: 'smooth'`：原生平滑滚动的时长与曲线由浏览器各自决定，系统关闭了平滑滚动时还会直接跳到终点。

## API

```ts
function useScrollIntoContainer(): {
  scrollIntoContainer: (
    el: HTMLElement,
    options: {
      block: ScrollLogicalPosition
      inline: ScrollLogicalPosition
      behavior?: ScrollBehavior
    },
  ) => void
}
```

没有参数。`scrollIntoContainer` 的第二个参数：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `block` | `'start' \| 'center' \| 'end' \| 'nearest'` | 纵向对齐方式，语义同原生 `scrollIntoView` 的 `block`。 |
| `inline` | `'start' \| 'center' \| 'end' \| 'nearest'` | 横向对齐方式，语义同原生的 `inline`。 |
| `behavior` | `'smooth' \| 'instant' \| 'auto'` | 传 `'smooth'` 时用 300ms 的补间，其余取值直接落到终点。 |

## 使用示例

```vue
<script setup lang="ts">
import { nextTick, watch } from 'vue'
import { useScrollIntoContainer } from '~/composables/useScrollIntoContainer'

interface Props {
  /** 全部条目的标识 */
  keys: string[]
}

defineProps<Props>()

/** 当前选中的条目，双向绑定 */
const selected = defineModel<string>()

const { scrollIntoContainer } = useScrollIntoContainer()

// 选中项变化后把它滚进列表的可视区；flush 之后 DOM 才是新的
watch(selected, async (key) => {
  await nextTick()
  const el = document.querySelector<HTMLElement>(`[data-key="${key}"]`)
  if (el) scrollIntoContainer(el, { block: 'nearest', inline: 'nearest', behavior: 'smooth' })
})
</script>

<template>
  <ul class="h-60 overflow-y-auto">
    <li v-for="key in keys" :key="key" :data-key="key" @click="selected = key">
      {{ key }}
    </li>
  </ul>
</template>
```

## 使用说明

- **两个轴各找各的容器**：纵向与横向分别向上找可滚动的祖先，可以是两个不同的元素。某个轴上找不到可滚动的祖先时，那个轴什么也不做。
- **「可滚动」要同时满足两条**：内容确实溢出（`scrollHeight > clientHeight`），且 `overflow` 是 `auto` / `scroll` / `overlay`。只设了 `overflow: hidden` 的祖先会被跳过。
- **`nearest` 与原生一致**：已经完整可见时不滚；元素比容器还大时优先对齐起始边。
- **新的滚动会打断同轴上还没跑完的那一次**：连续快速切换选中项不会出现两段补间互相拉扯。
- **减弱动画偏好下不做补间**：系统开启「减少动态效果」时，`behavior: 'smooth'` 也直接落到终点。
- **虚拟列表里不能用它**：目标行可能还没有渲染成 DOM。定高虚拟列表用 [`useVirtualList`](/composables/use-virtual-list) 的 `scrollTopFor` 按下标算位置。
- **随作用域清理**：在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会停掉还在跑的补间。
