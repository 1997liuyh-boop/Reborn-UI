---
title: useVirtualList
description: 定高列表的虚拟窗口：按滚动距离算出该渲染哪一段，只做计算不碰 DOM，RebornSelect、RebornTree、RebornTransfer 的虚拟滚动共用它。
category: 列表
navigation:
  badges:
    - label: Web
      color: info
---

`useVirtualList` 给**行高固定的长列表**算出「此刻该渲染第几行到第几行」。列表有几千项时，全部渲染成 DOM 会让展开与滚动都变慢；虚拟滚动只渲染可视区附近的几十行，其余用一个等高的占位层撑出滚动条。

它只负责计算，不读写 DOM：滚动距离与可视高度由调用方通过 `setScrollTop` / `setViewport`（或一步到位的 `measure`）喂进来，它返回渲染区间 `range`、窗口层的位移 `offset` 和占位层的高度 `totalHeight`。滚动容器是原生元素还是 `RebornScrollbar`、尺寸变化用不用 `ResizeObserver` 盯，都由调用方决定。

每行的高度必须相同。行高不固定的列表不能用它，位置是按「下标 × 行高」算的。

## API

```ts
function useVirtualList(options: VirtualListOptions): {
  range: ComputedRef<{ start: number, end: number }>
  offset: ComputedRef<number>
  totalHeight: ComputedRef<number>
  viewport: ShallowRef<number>
  setScrollTop: (scrollTop: number) => void
  setViewport: (height: number) => void
  onScroll: (event: Event) => void
  measure: (container: HTMLElement | null | undefined) => void
  reset: (container?: HTMLElement | null) => void
  scrollTopFor: (index: number, target?: VirtualScrollTarget) => number | null
}

function computeVirtualRange(input: VirtualRangeInput): {
  start: number
  end: number
  offset: number
  totalHeight: number
}
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `count` | `MaybeRefOrGetter<number>` | — | 总条数。 |
| `itemHeight` | `MaybeRefOrGetter<number>` | — | 每行的步长，单位 px，含行间距。 |
| `buffer` | `MaybeRefOrGetter<number>` | `4` | 可视区上下各多渲染的行数。 |
| `gap` | `MaybeRefOrGetter<number>` | `0` | 行间距，单位 px。末行之后没有间距，`totalHeight` 会扣掉一个。 |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | 为 `false` 时不裁剪，`range` 覆盖全部条目、`offset` 为 0。 |
| `fallbackViewport` | `number` | `240` | 第一次实测之前使用的可视高度，单位 px。 |

### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `range` | 应当渲染的区间 `[start, end)`，下标对应原始数据。 |
| `offset` | 窗口层相对占位层的位移，单位 px，始终是行高的整数倍。 |
| `totalHeight` | 占位层的高度，单位 px。 |
| `viewport` | 当前记录的可视高度，单位 px。 |
| `setScrollTop` | 记录滚动距离。换算出的行号没变时不触发重算。 |
| `setViewport` | 记录可视高度。传入 0 或负数时保留上一次的值。 |
| `onScroll` | 可直接绑到 `@scroll` 的处理函数，从事件目标读 `scrollTop`。 |
| `measure` | 从滚动容器同时读可视高度与滚动距离。 |
| `reset` | 回到顶部；传入容器时连它的 `scrollTop` 一起归零。 |
| `scrollTopFor` | 算出让某一行可见所需的 `scrollTop`，已经可见时返回 `null`。 |

`scrollTopFor` 的第二个参数：

| 字段 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `align` | `'nearest' \| 'center' \| 'start'` | `'nearest'` | `nearest` 只在越界时滚最小距离；`center` 摆到可视区中间；`start` 对齐顶部。 |
| `current` | `number` | 最近一次记录的滚动距离 | 滚动容器当前的 `scrollTop`。 |
| `padding` | `number` | `0` | 列表上方的内边距，单位 px。 |
| `max` | `number` | `padding + totalHeight - viewport` | 容器真实的最大滚动距离。列表下方还有内边距或其它内容时传 `scrollHeight - clientHeight`，否则末尾几行对不齐。 |

### computeVirtualRange

同一套区间计算的纯函数版本，不创建任何响应式状态。列表个数不固定、没法给每个列表各建一个 `useVirtualList` 实例时用它，例如级联面板的每一列各有自己的滚动位置。

| 字段 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `count` | `number` | — | 总条数。 |
| `itemHeight` | `number` | — | 每行的步长，单位 px。 |
| `scrollTop` | `number` | — | 滚动容器的 `scrollTop`。 |
| `viewport` | `number` | — | 可视高度，单位 px。 |
| `buffer` | `number` | `4` | 可视区上下各多渲染的行数。 |
| `gap` | `number` | `0` | 行间距，单位 px。 |

返回的 `start`、`end`、`offset`、`totalHeight` 含义同 `useVirtualList` 的 `range`、`offset`、`totalHeight`。它每次调用都重新计算，「同一行内的滚动不重算」要由调用方自己保证：只在换算出的行号变化时才触发依赖它的计算。

## 使用示例

```vue
<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { useVirtualList } from '~/composables/useVirtualList'

interface Props {
  /** 全部数据 */
  items: string[]
}

const props = defineProps<Props>()

const container = useTemplateRef<HTMLElement>('container')
const { range, offset, totalHeight, onScroll, measure } = useVirtualList({
  count: () => props.items.length,
  itemHeight: 32,
})

/** 带上真实下标：窗口滑动时 DOM 顺序与数据下标不再一一对应 */
const rows = computed(() =>
  props.items.slice(range.value.start, range.value.end).map((text, i) => ({ text, index: range.value.start + i })),
)

// 挂载后容器才有真实高度
onMounted(() => measure(container.value))
</script>

<template>
  <div ref="container" class="h-60 overflow-y-auto" @scroll.passive="onScroll">
    <!-- 占位层撑出滚动条，窗口层按位移平移 -->
    <div :style="{ height: `${totalHeight}px` }">
      <div :style="{ transform: `translateY(${offset}px)` }">
        <div v-for="row in rows" :key="row.index" class="h-8 leading-8">
          {{ row.text }}
        </div>
      </div>
    </div>
  </div>
</template>
```

键盘移动高亮项时，把它滚进可视区：

```ts
function scrollToIndex(index: number) {
  const el = container.value
  if (!el) return
  const target = scrollTopFor(index, { current: el.scrollTop })
  // 已经可见时返回 null，不必滚动
  if (target !== null) el.scrollTop = target
}
```

## 使用说明

- **行号变了才重算**：`setScrollTop` 把滚动距离换算成行号，行号不变时不写响应式状态，同一行内的像素级滚动不会让列表重渲染。
- **容器显示之后再量高度**：下拉面板收起时 `clientHeight` 是 0，`setViewport` 会忽略它并保留上一次的值。面板展开动画开始后调用一次 `measure`，窗口容量才以真实高度为准；容器高度会变（父元素伸缩、搜索框显隐）时，由调用方用 `ResizeObserver` 盯住并调用 `setViewport`。
- **数据换了一批要回到顶部**：搜索过滤、翻页之后调用 `reset(container)`，否则滚动位置停在旧数据的偏移上。数据只是变少（移走几项）时不必处理，`range` 会按最大可滚距离截断，不会落到数据之外渲染成空白。
- **行的 key 用真实下标**：窗口滑动时同一下标就是同一条数据，节点按位复用；用 `v-for` 的局部下标做 key 会让每次滑动都整批重建。
- **`gap` 只影响总高度**：行间距已经含在 `itemHeight` 里，`gap` 的作用是让占位层的高度与不开虚拟滚动时的列表高度一致（末行之后没有间距）。
- **`enabled` 用于同一个组件兼顾两种模式**：组件的 `virtual` 属性为 `false` 时传 `enabled: false`，模板不必分两套写法，`range` 直接覆盖全部条目。
