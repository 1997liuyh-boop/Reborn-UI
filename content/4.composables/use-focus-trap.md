---
title: useFocusTrap
description: 焦点陷阱：模态浮层打开期间把 Tab 圈在容器内，关闭后把焦点还给打开前的元素，另导出 getFocusableElements。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useFocusTrap` 让键盘焦点留在模态浮层里。对话框盖住页面之后，鼠标点不到遮罩后面的内容，但 Tab 键仍然能把焦点移过去：用户看着对话框，焦点却落在背后某个看不见的按钮上，再按回车就触发了它。焦点陷阱做三件事：打开时把焦点移进浮层，Tab 到最后一个元素时回到第一个（Shift + Tab 反向），关闭时把焦点还给打开之前的那个元素。

它只提供处理函数，不自行监听事件。原因是多层浮层会叠加（抽屉里再开对话框），同一时刻只应有最上面那层接管 Tab；谁在最上层只有调用方知道，所以由调用方在自己的 `keydown` / `focusin` 监听里判断之后再交给它。

非模态的浮层（没有遮罩、页面其余部分仍可操作的抽屉或气泡）不要圈焦点，用户需要能 Tab 回页面。

## API

```ts
function useFocusTrap(options: FocusTrapOptions): {
  capture: () => void
  activate: () => void
  deactivate: () => void
  focusFirst: () => void
  handleTab: (event: KeyboardEvent) => boolean
  handleFocusin: (event: FocusEvent) => boolean
}

function getFocusableElements(container: HTMLElement | null | undefined): HTMLElement[]
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `container` | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | — | 圈住焦点的容器。 |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | 为 `false` 时 `handleTab` / `handleFocusin` 不处理并返回 `false`。 |

### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `capture` | 只记下当前焦点所在的元素，不移动焦点。 |
| `activate` | 进入陷阱：记下当前焦点所在的元素，再把焦点移进容器，等于 `capture` 加 `focusFirst`。 |
| `deactivate` | 离开陷阱：把焦点还给进入前的元素。 |
| `focusFirst` | 把焦点移进容器：优先带 `autofocus` 属性的元素，其次第一个可聚焦元素，都没有就落在容器自身。 |
| `handleTab` | 在 `keydown` 里调用。按的是 Tab 且焦点在首尾边界（或在容器外）时接管并返回 `true`。 |
| `handleFocusin` | 在 `focusin` 里调用。焦点跑到了容器外时拉回来并返回 `true`。 |

`getFocusableElements` 返回容器内按 Tab 能到达的元素，顺序同文档顺序。禁用的、`tabindex` 为负的、`hidden` 或 `inert` 内的、自身或祖先 `display: none` 的、`visibility: hidden` 的都不算，所以 `v-show` 收起的区块、未激活的标签页面板里的控件不会被当成首尾。

## 使用示例

```vue
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { useFocusTrap } from '~/composables/useFocusTrap'

/** 面板是否打开，双向绑定 */
const open = defineModel<boolean>({ default: false })

const panel = useTemplateRef<HTMLElement>('panel')
const trap = useFocusTrap({ container: panel, enabled: () => open.value })

watch(open, async (value) => {
  if (value) {
    // 面板渲染出来之后才能把焦点移进去
    await nextTick()
    trap.activate()
  }
  else {
    trap.deactivate()
  }
})

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') open.value = false
  else trap.handleTab(event)
}

// 监听挂在 document 上：焦点被鼠标带到面板之外时，面板自己的监听收不到按键
onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('focusin', trap.handleFocusin)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('focusin', trap.handleFocusin)
})
</script>

<template>
  <!-- tabindex="-1"：面板里没有可聚焦元素时，焦点落在面板自身 -->
  <div v-if="open" ref="panel" role="dialog" aria-modal="true" tabindex="-1">
    <slot />
  </div>
</template>
```

## 使用说明

- **容器自身要能聚焦**：给容器加 `tabindex="-1"`。容器里没有任何可聚焦元素时（纯文本的提示框），焦点落在容器上，Tab 也停在容器上；没有这个属性时 `focus()` 不生效，焦点会留在页面上。
- **`activate` 要等容器渲染出来**：用 `v-if` 控制显示时，在 `nextTick` 之后调用；有进场动画且面板初始为 `visibility: hidden` 时，等它可见之后再调用，否则里面的元素都被判为不可聚焦。
- **中间位置的 Tab 交还给浏览器**：`handleTab` 只在首尾边界接管并调用 `preventDefault`，其余情况返回 `false`，焦点按浏览器的默认顺序移动。所以容器里的 `tabindex` 正值、单选组的方向键等原生行为不受影响。
- **记录与聚焦不在同一时刻时用 `capture`**：浮层带进场动画、要等动画结束才聚焦时，在打开之初调用 `capture`，动画结束后调用 `focusFirst`。中间若有子组件在挂载时自行拿走了焦点，`activate` 会因为焦点已在容器内而不记录，关闭后就无处归还。
- **多层叠加时只让最上层处理**：每一层都有自己的陷阱实例，各自的 `keydown` 监听里先判断「我是不是最上层」，不是就不要调用 `handleTab`。`RebornDialog` 与 `RebornDrawer` 共用一个弹层栈来判断，Tab 只由栈顶那一层接管。
- **焦点在传送出去的子浮层里时不要接管**：容器里的下拉、气泡卡片把面板传送到了 `body`，不是容器的 DOM 后代。此时调用 `handleTab` 会把焦点从子浮层里拉回容器，气泡里的两个输入框之间都无法 Tab。`RebornDialog` 的做法是先判断焦点是否在面板外的其它元素上，是就不调用。
- **回绕时会滚动到目标**：`handleTab` 回到首尾元素时不带 `preventScroll`，目标已滚出可视区时浏览器会把它滚回来；`focusFirst` 与 `deactivate` 带 `preventScroll`，打开和关闭浮层不会让页面跳动。
- **归还焦点时元素可能已经不在了**：打开浮层的按钮在浮层关闭前被移除（列表项被删除）时，`deactivate` 什么也不做，焦点留在 `body` 上。
- **`activate` 重复调用是安全的**：焦点已经在容器内时不会覆盖之前记下的元素。
- **服务端安全**：所有方法都只在被调用时访问 `document`，在 `setup` 里创建实例不会报错。
