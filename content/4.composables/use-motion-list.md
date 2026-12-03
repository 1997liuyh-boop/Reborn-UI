---
title: useMotionList
description: 给 TransitionGroup 列表加上入场、离场与其余项补位的动画，节点的增删仍由 Vue 管理，动画随调用方的作用域结束。
category: 动效
navigation:
  badges:
    - label: Web
      color: info
---

`useMotionList` 给一个 `TransitionGroup` 列表提供三段动画：新项入场、旧项离场、其余项滑到新位置。`RebornToast`、`RebornNotification`、`RebornTree`、`RebornDraggable`、`RebornAvatarGroup` 的列表都用它。自己封装「会增删或重排子项」的列表组件、又希望节奏和这些组件一致时用它；页面里偶尔出现的一个列表过渡，用 `TransitionGroup` 自带的 CSS 类名就够了。

它不接管渲染。节点的创建、销毁、事件与插槽照旧由 Vue 的 `TransitionGroup` 负责，`useMotionList` 只提供两样东西：交给 `TransitionGroup` 的入场 / 离场 JS 钩子，以及一个挂在列表根节点上的指令。

- 离场时，钩子先把离场节点改成绝对定位，钉在它原来的位置上（行内写入 `position`、`left`、`top`、`width`、`height`、`margin`），其余项因此立即排到最终位置，离场节点再播放离场动画，结束后才由 Vue 移除。
- 指令在根节点每次更新前记下所有直接子元素的位置，更新后再量一次；位置变化超过 0.5px 的项，从旧位置用 `translate` 滑到新位置。还在入场、布局位置又没变的子项不在此列，它的入场动画继续播放。用独立的 `translate` 属性而不是 `transform`，是为了不覆盖子项自己的缩放或使用者写的 `transform`（`RebornDraggable` 拖起来的那一项就带着 `scale`）。
- 一个节点同时只有一段动画。新动画开始前，上一段会被取消并释放它的完成回调；动画结束或被取消后，它改过的行内样式恢复成动画前的值。

## API

```ts
function useMotionList(options?: MotionListOptions): {
  directive: ObjectDirective<HTMLElement>
  enter: (element: Element, done: () => void) => void
  leave: (element: Element, done: () => void) => void
  cancel: (element: Element) => void
}

interface MotionListOptions {
  enabled?: () => boolean
  enter?: (element: HTMLElement) => DOMKeyframesDefinition
  leave?: (element: HTMLElement) => DOMKeyframesDefinition
  duration?: number
}
```

`DOMKeyframesDefinition` 是 `motion-v` 的关键帧类型，`MotionListOptions` 与函数从同一个文件导出。

| 选项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `enabled` | 不传视为开启 | 返回 `false` 时关闭全部动画。是 getter，每次要播放动画前都会读取，可以在里面读响应式状态。 |
| `enter` | `{ opacity: [0, 1], translate: ['0px -6px', '0px 0px'] }` | 入场关键帧，入参是入场的元素，可以按元素上的属性决定方向。 |
| `leave` | `{ opacity: 0, translate: '0px -4px' }` | 离场关键帧，入参是离场的元素。 |
| `duration` | `0.2` | 入场、离场、补位共用的时长，单位秒。缓动固定为 `easeOut`。 |

| 返回成员 | 说明 |
| :--- | :--- |
| `directive` | 挂在 `TransitionGroup` 上的指令，负责其余项的补位。在 `<script setup>` 里赋给一个 `v` 开头的变量即可在模板中使用。 |
| `enter` | 交给 `TransitionGroup` 的 `@enter`。动画关闭或元素不是 `HTMLElement` 时立即调用 `done`。 |
| `leave` | 交给 `TransitionGroup` 的 `@leave`，行为同上。 |
| `cancel` | 交给 `@enter-cancelled` 与 `@leave-cancelled`：停掉该元素的动画，并调用它的完成回调。 |

关键帧里写数组表示「从第一个值到最后一个值」；只写单个值表示从元素当前的计算样式出发。

## 使用示例

### 基本用法

指令与四个钩子要一起接上，写法与 `RebornDraggable`、`RebornTree` 相同。

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { useMotionList } from '~/composables/useMotionList'

interface Todo {
  id: number
  text: string
}

const todos = shallowRef<Todo[]>([
  { id: 1, text: '写周报' },
  { id: 2, text: '评审设计稿' },
])
let seed = 2

const listMotion = useMotionList()
// <script setup> 里以 v 开头的变量可以直接当指令用
const vMotionList = listMotion.directive

function add() {
  todos.value = [{ id: ++seed, text: `新任务 ${seed}` }, ...todos.value]
}

function remove(id: number) {
  todos.value = todos.value.filter(todo => todo.id !== id)
}
</script>

<template>
  <button type="button" @click="add">新增</button>

  <!-- relative：离场项按绝对定位钉在原处，需要以列表根节点为参照 -->
  <TransitionGroup
    v-motion-list tag="ul" class="relative flex flex-col gap-2" :css="false"
    @enter="listMotion.enter" @leave="listMotion.leave"
    @enter-cancelled="listMotion.cancel" @leave-cancelled="listMotion.cancel"
  >
    <li v-for="todo in todos" :key="todo.id" @click="remove(todo.id)">
      {{ todo.text }}
    </li>
  </TransitionGroup>
</template>
```

### 按元素决定进出方向

`RebornToast` 的顶部栈从上方滑入、底部栈从下方滑入。方位写在每一项的 `data-placement` 上，关键帧函数从元素上读：

```ts
const listMotion = useMotionList({
  duration: 0.24,
  enter: element => ({
    opacity: [0, 1],
    translate: [`0px ${element.dataset.placement?.startsWith('bottom') ? 16 : -16}px`, '0px 0px'],
  }),
  leave: element => ({
    opacity: 0,
    translate: `0px ${element.dataset.placement?.startsWith('bottom') ? 8 : -8}px`,
  }),
})
```

### 按条件关闭

`RebornTree` 开启虚拟滚动时关闭动画：虚拟切片会随滚动增删行，这些增删不该有过渡。

```ts
const listAnimated = computed(() => props.animated && !useVirtual.value)
const listMotion = useMotionList({ enabled: () => listAnimated.value })
```

## 使用说明

- **指令和四个钩子缺一不可**：只接钩子，增删时其余项会瞬间跳到新位置；只挂指令，进出没有动画。`@enter-cancelled` / `@leave-cancelled` 接 `cancel`，是为了动画被打断时把 Vue 传进来的完成回调也调用掉，否则连续增删后会残留离场节点。`:css="false"` 告诉 Vue 这组过渡完全由 JS 钩子结束，不必再去检测 CSS 过渡，库内调用方都带着它。
- **列表根节点要是定位元素**：离场节点按 `offsetLeft` / `offsetTop` 钉在原处，这两个值相对的是最近的定位祖先。根节点没有定位时参照物会落到更外层的祖先上，离场项的位置就不再由列表自己决定。库内的列表根节点都带 `relative`，或本身就是 `fixed` 的栈容器。根节点是 `flex-direction: column-reverse` 时，离场节点改为跟随底边定位，底部逆序的消息栈高度收缩时它才不会跟着下移。
- **只管根节点的直接子元素**：补位量的是根节点的直接子 `HTMLElement`，更深层的节点不参与。列表项之间套了一层包裹元素时，要把指令挂到真正的列表容器上。
- **动画期间的行内样式由它接管**：离场节点的 `position`、`left`、`top`、`bottom`、`width`、`height`、`margin`，以及关键帧里出现的属性，动画结束或被取消后恢复成动画前的行内值。动画期间不要自己改这些行内样式，改了也会被恢复掉。
- **根节点重渲染不会打断还在入场的子项**：指令在每次更新前除了记下视觉位置，还记下每个在场子项的 `offsetLeft` / `offsetTop`（布局位置，不受 `translate` 影响）。更新后，仍在播放入场动画、且布局位置没变的子项原样跳过，不取消、不参与补位，所以另一项加入、兄弟项内容更新这类重渲染不会截断它的淡入。其余在场子项的动画会被取消后重新量位置，位移从当前画面接续。
- **入场途中布局位置变了，仍会被取消并补位**：比如它上方又插进一项。这时位移由补位从当前画面接续，但入场关键帧里的其他属性没有东西接续，透明度会直接到终值。
- **关闭与「减少动态效果」走同一条路**：`enabled` 返回 `false`，或系统开启了 `prefers-reduced-motion: reduce` 时，入场与离场钩子立即调用 `done`，节点直接出现或移除；下一次根节点更新时，还在播放的动画会被取消。偏好是每次播放前读取的，页面打开后再切换系统设置也会生效。
- **清理跟随调用方的作用域**：在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会取消所有进行中的动画，并调用它们的完成回调。指令在根节点卸载前也会取消其子项的动画。在作用域之外调用时，只有指令的这层兜底。
- **服务端不执行**：指令只有客户端钩子，`TransitionGroup` 的入场 / 离场钩子也只在客户端触发，服务端渲染结果里没有任何动画相关的行内样式。
- **依赖**：动画通过 `~/lib/motion` 的 `runMotion` 交给 `motion-v` 执行，这个文件随 `init` 一起复制。
