---
title: useFloatingDismiss
description: 浮层的外部关闭判定：在浮层外按下、带动触发器位移的滚动、焦点移进 iframe 时回调，嵌套的子浮层不算外部。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useFloatingDismiss` 是下拉、气泡这类「锚定在触发器旁、点外面就收起」的浮层共用的关闭判定。它只负责判断「现在该不该收起」并回调 `onDismiss`，不管浮层的显隐状态、定位和 Esc 键。

它主要给库内组件用：`RebornPopover`、`RebornSelectTrigger`、`RebornContextMenu` 直接调用，建立在它们之上的 `RebornSelect`、`RebornTreeSelect`、`RebornCascader`、`RebornDatePicker`、`RebornTimePicker`、`RebornDropdown`、`RebornPopconfirm`、`RebornColorPicker`、`RebornMention` 间接复用。业务代码要一个下拉或气泡时直接用这些组件；只有从零封装自己的浮层组件、又希望它和库内浮层嵌套时互相认得，才需要调用它。

内部做三件事：浮层展开期间在 `document` / `window` 上挂捕获阶段的监听，收起或组件卸载时摘掉；用 `elements` 与已登记的子浮层判断事件目标在不在「自己的范围」内；通过 `provide` / `inject` 把自己的判定函数登记给外层浮层，于是传送到 `body` 的子浮层（气泡里的下拉、下拉面板里的气泡）里的点击和滚动不会被外层当成外部。

## API

```ts
function useFloatingDismiss(options: FloatingDismissOptions): {
  contains: (node: Node | null) => boolean
}

interface FloatingDismissOptions {
  open: MaybeRefOrGetter<boolean>
  dismissEnabled?: MaybeRefOrGetter<boolean>
  onViewportScroll?: (event: Event) => void
  elements: MaybeRefOrGetter<Array<Element | null | undefined>>
  anchor: MaybeRefOrGetter<Element | null | undefined>
  closeOnClickOutside: MaybeRefOrGetter<boolean>
  closeOn?: MaybeRefOrGetter<'mousedown' | 'click'>
  closeOnScroll: MaybeRefOrGetter<boolean>
  closeOnScrollIntent?: MaybeRefOrGetter<boolean>
  onDismiss: (reason: FloatingDismissReason, event: Event) => void
}

type FloatingDismissReason = 'click-outside' | 'scroll' | 'iframe'

// 嵌套登记用，一般不需要直接接触
type NestedOverlayRegistry = (contains: (node: Node | null) => boolean) => () => void
const NESTED_OVERLAY_KEY: InjectionKey<NestedOverlayRegistry>
```

除两个回调外，各选项都可以传 ref、计算属性或函数；`elements` 这类由多个模板引用拼成的值通常写成函数，每次判定时现取。

| 选项 | 说明 |
| :--- | :--- |
| `open` | 浮层当前是否展开。为 `true` 时挂全局监听，变回 `false` 时摘掉。 |
| `dismissEnabled` | 是否允许触发关闭，默认允许。值为 `false` 时监听仍在（`onViewportScroll` 照常回调），只是不调用 `onDismiss`。用于让监听覆盖离场动画：`open` 给「展开或仍在播放离场动画」，`dismissEnabled` 给真正的展开状态。 |
| `onViewportScroll` | 监听挂着期间，任何元素的滚动（捕获阶段）都会先回调它，再做关闭判定。用来在滚动时重新定位浮层，省得自己再挂一份滚动监听。 |
| `elements` | 本浮层自己的范围，通常是触发器外层与面板。事件目标落在这些元素内不算外部；数组里的空值会被跳过。 |
| `anchor` | 触发器元素。滚动的容器包含它（或是页面级滚动）时才算「带动触发器位移」；值为空时任何滚动都算。 |
| `closeOnClickOutside` | 是否在外部按下时关闭；同时控制 iframe 判定。 |
| `closeOn` | 外部按下的判定事件：`'mousedown'`（默认）用 `pointerdown`，鼠标、触屏、触控笔按下即判定；`'click'` 用 `click`，完成一次点击后才判定。运行中切换会重新绑定。 |
| `closeOnScroll` | 是否在带动触发器位移的滚动发生时关闭。 |
| `closeOnScrollIntent` | 是否在浮层外发生 `wheel` / `touchstart` 时就提前关闭，不等真正的滚动；需要 `closeOnScroll` 同时为真才生效，默认不开启。 |
| `onDismiss` | 判定需要关闭时调用，由调用方自己把状态改为收起。`reason` 是关闭原因，`event` 是触发它的原始事件。 |

返回的 `contains(node)` 判断节点是否属于本浮层或任一层已登记的子浮层，可以暴露给父组件做「焦点是否还在组件内」之类的判断（`RebornSelectTrigger` 就把它放进了 `defineExpose`）。

### 关闭原因

| `reason` | 触发条件 |
| :--- | :--- |
| `'click-outside'` | `closeOnClickOutside` 为真，按下（或点击）的目标不在本浮层和子浮层内。 |
| `'scroll'` | `closeOnScroll` 为真，滚动的目标不在本浮层和子浮层内，且它是页面级滚动或滚动容器包含 `anchor`；或开启了 `closeOnScrollIntent` 后在浮层外滚动滚轮、触摸按下。 |
| `'iframe'` | `closeOnClickOutside` 为真，窗口失焦后焦点落在某个 `<iframe>` 上，且这个 iframe 不在本浮层和子浮层内。在 iframe 里点击不会向本文档派发事件，只能这样间接得知。 |

## 使用示例

一个最小的自定义气泡：点击按钮展开，面板传送到 `body`，点外面或页面滚动时收起。

```vue
<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
import { useFloatingDismiss } from '~/composables/useFloatingDismiss'
import { useFloatingHost } from '~/composables/useFloatingHost'

/** 面板是否展开，双向绑定 */
const open = defineModel<boolean>('open', { default: false })

const triggerRef = useTemplateRef<HTMLElement>('triggerRef')
const panelRef = useTemplateRef<HTMLElement>('panelRef')
/** 面板位置：展开时按触发器矩形计算一次 */
const panelStyle = shallowRef<Record<string, string>>({ top: '0px', left: '0px' })

function toggle() {
  const rect = triggerRef.value?.getBoundingClientRect()
  if (!open.value && rect) {
    panelStyle.value = { top: `${rect.bottom + 4}px`, left: `${rect.left}px` }
  }
  open.value = !open.value
}

// 必须在 setup 顶层调用：内部用到 provide / inject，监听随本组件卸载一起清理
useFloatingDismiss({
  open: () => open.value,
  // 触发器也要放进来：否则按下触发器先被判成外部而收起，随后的 click 又把它打开
  elements: () => [triggerRef.value, panelRef.value],
  anchor: () => triggerRef.value,
  closeOnClickOutside: true,
  // 面板是 fixed 定位、只在展开时算一次位置，页面滚动后会与触发器错位，所以滚动即收起
  closeOnScroll: true,
  onDismiss: () => {
    open.value = false
  },
})

// 放在 RebornDialog / RebornDrawer 里时，容器关闭一并收起
useFloatingHost({
  open: () => open.value,
  onHidden: () => {
    open.value = false
  },
})
</script>

<template>
  <button ref="triggerRef" type="button" @click="toggle">
    筛选
  </button>
  <Teleport v-if="open" to="body">
    <div ref="panelRef" class="fixed z-[3000] rounded-lg border border-gray-3 bg-gray-1 p-3 shadow-lg" :style="panelStyle">
      <slot />
    </div>
  </Teleport>
</template>
```

有离场动画、动画期间面板还要跟着触发器滚动时，把「监听挂多久」和「能不能关」分开（`RebornSelectTrigger` 的写法）：

```ts
useFloatingDismiss({
  // leaving 为离场动画进行中：监听一直挂到动画结束
  open: () => open.value || leaving.value,
  // 但只有真正展开时才允许触发关闭
  dismissEnabled: () => open.value,
  // 任何滚动都重新定位面板，不必另挂 scroll 监听
  onViewportScroll: updatePosition,
  elements: () => [triggerRef.value, panelRef.value],
  anchor: () => triggerRef.value,
  closeOnClickOutside: true,
  closeOnScroll: true,
  onDismiss: () => {
    open.value = false
  },
})
```

## 使用说明

- **必须在组件 `setup` 顶层调用，每个组件只调用一次**：它在内部 `provide` 自己的登记函数、`inject` 外层的登记函数，这两个 API 只在组件 `setup` 里有效；监听的清理也登记在当前作用域上，在事件回调里调用既登记不了嵌套关系，也不会被清理。同一个组件里调用两次时，后一次的 `provide` 会覆盖前一次，子浮层只会登记到后一个上。
- **只回调，不改状态**：`onDismiss` 里要自己把显隐置为收起。它不处理 Esc，也不管理焦点，这些由组件自己做。
- **触发器要放进 `elements`**：判定挂在 `document` 的捕获阶段，外部元素上的 `@click.stop` 拦不住它。受控用法里用浮层之外的按钮来切换显隐时，按下按钮会先被判为外部而收起，紧接着按钮自己的 `click` 又把它打开，表现为「点按钮关不掉」。把这个按钮的元素也放进 `elements`，或让按钮只负责打开。
- **打开动作本身不会被当成外部点击**：监听在 `open` 变为 `true` 之后才挂上，触发展开的那次 `pointerdown` 已经派发完。`closeOn` 为 `'click'` 时有一个例外：如果浮层是由外部元素的 `mousedown` / `pointerdown` 打开的，同一次手势随后的 `click` 仍会被判为外部点击。
- **滚动只在「会让浮层与触发器错位」时关闭**：浮层内部列表的滚动、子浮层里的滚动、与触发器无关的容器滚动（例如页面上自动播放的轮播）都放行。页面级滚动的事件目标是 `document`，一律视为会带动触发器。
- **嵌套靠共用的注入键**：所有调用方用同一个 `NESTED_OVERLAY_KEY`，子浮层在 `setup` 时把自己的 `contains` 交给最近的外层浮层，卸载时注销。登记关系跟随组件树而不是 DOM 树，所以子浮层传送到 `body` 也认得。没有接入本函数的浮层（例如直接写的 `Teleport` 面板）不在登记里，在它上面点击会让外层浮层收起。
- **浮层内容里的 `<iframe>` 不算外部**：iframe 判定是「窗口失焦后，等这一轮事件处理完再读 `document.activeElement`」，焦点落在 iframe 上才考虑关闭，并且和按下、滚动一样先用 `contains` 过滤。面板或子浮层里嵌的地图、视频、富文本编辑器这类 iframe 可以正常点进去操作，只有点进浮层之外的 iframe 才以 `'iframe'` 原因收起。前提同样是面板元素放进了 `elements`。
- **监听只在展开期间存在**：`open` 为 `false` 时不挂任何全局监听，列表、表格里成百个收起状态的下拉不会给每次按下、滚动增加开销。展开期间挂的是 `document` 上的 `pointerdown`（或 `click`）、`wheel`、`touchstart`，以及 `window` 上的 `scroll`（捕获）与 `blur`。
- **服务端安全**：没有 `window` 时不挂监听，`contains` 与嵌套登记照常工作。
