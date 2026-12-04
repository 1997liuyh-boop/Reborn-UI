---
title: resolveFloatingPosition
description: 浮层定位的纯计算：按方位把面板摆到触发器旁边，放不下时翻到对侧，再沿交叉轴挪回视口内，Popover、Tooltip、ContextMenu 等共用同一套规则。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`resolveFloatingPosition` 回答「气泡该落在哪」：给它触发器的位置、面板的尺寸和期望的方位，它返回面板左上角相对视口的坐标，以及最终落在了哪一侧。库内的 `RebornPopover`、`RebornContextMenu`、`RebornGuide`、`RebornMention` 与子菜单都用它，所以同一个 `placement` 在不同浮层组件上表现一致。

它是纯计算，不读写 DOM，也不关心箭头：测量触发器与面板、把坐标写进样式、滚动与缩放时重算，都由调用方负责。自己封装浮层组件时用它而不是另写一套翻转规则，位置才不会和库内组件对不上。

方位的写法（`'bottom-start'` 等）与拆分函数 `resolvePlacement` 在 `~/lib/placement`，两者配合使用。

## API

```ts
function resolveFloatingPosition(options: {
  triggerRect: FloatingRect
  size: FloatingSize
  side: PlacementSide
  align: PlacementAlign
  offset: number
  autoAdjustOverflow?: boolean
  padding?: number
  minOverlap?: number
}): { side: PlacementSide, position: FloatingPoint }
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `triggerRect` | `FloatingRect` | — | 触发器相对视口的位置与尺寸。`getBoundingClientRect()` 的返回值可以直接传。 |
| `size` | `{ width: number, height: number }` | — | 面板的尺寸，单位 px。 |
| `side` | `'top' \| 'bottom' \| 'left' \| 'right'` | — | 面板出现在触发器的哪一侧。 |
| `align` | `'start' \| 'center' \| 'end'` | — | 面板沿触发器那条边的对齐方式。 |
| `offset` | `number` | — | 面板与触发器之间的间距，单位 px。 |
| `autoAdjustOverflow` | `boolean` | `true` | 放不下时是否允许翻转与贴边。关闭后严格按声明的方位摆放。 |
| `padding` | `number` | `8` | 面板与视口边缘至少保留的距离，单位 px。 |
| `minOverlap` | `number` | `12` | 贴边偏移时面板与触发器至少保持的交叠量，单位 px。 |

### 返回值

| 成员 | 类型 | 说明 |
| :--- | :--- | :--- |
| `side` | `PlacementSide` | 最终所在的一侧。发生翻转时与传入的不同，箭头方向、进场动画的起点要以它为准。 |
| `position` | `{ top: number, left: number }` | 面板左上角相对视口的坐标，配合 `position: fixed` 使用。 |

### 同一文件的其它导出

| 导出 | 说明 |
| :--- | :--- |
| `getFloatingPosition` | 只按方位算坐标，不做翻转与贴边。 |
| `getFloatingOverflow` | 面板在四个方向上超出视口的像素数，正数表示溢出。 |
| `shiftCrossAxis` | 只做交叉轴的贴边偏移。 |
| `getArrowCenter` | 箭头在面板边上的落点。 |
| `FLOATING_VIEWPORT_PADDING` / `FLOATING_TRIGGER_GAP` / `FLOATING_MIN_OVERLAP` | 上面几个默认值对应的常量（8 / 8 / 12）。 |

## 使用示例

```vue
<script setup lang="ts">
import type { Placement } from '~/lib/placement'
import { nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { FLOATING_TRIGGER_GAP, resolveFloatingPosition } from '~/lib/floating'
import { resolvePlacement } from '~/lib/placement'

interface Props {
  /** 面板出现的方位 */
  placement?: Placement
}

const props = withDefaults(defineProps<Props>(), { placement: 'bottom-start' })

/** 面板是否显示，双向绑定 */
const open = defineModel<boolean>({ default: false })

const trigger = useTemplateRef<HTMLElement>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')
const style = shallowRef({ top: '0px', left: '0px' })

function update() {
  if (!trigger.value || !panel.value) return
  const { side, align } = resolvePlacement(props.placement)
  const { position } = resolveFloatingPosition({
    triggerRect: trigger.value.getBoundingClientRect(),
    // offsetWidth 不受进场动画的 scale 影响，getBoundingClientRect 会
    size: { width: panel.value.offsetWidth, height: panel.value.offsetHeight },
    side,
    align,
    offset: FLOATING_TRIGGER_GAP,
  })
  style.value = { top: `${position.top}px`, left: `${position.left}px` }
}

// 面板渲染出来之后才量得到尺寸
watch(open, async (value) => {
  if (!value) return
  await nextTick()
  update()
})
</script>

<template>
  <button ref="trigger" type="button" @click="open = !open">
    <slot />
  </button>
  <Teleport to="body">
    <div v-if="open" ref="panel" class="fixed z-50" :style="style">
      <slot name="content" />
    </div>
  </Teleport>
</template>
```

## 使用说明

- **先验证对侧放得下才翻转**：声明的一侧放不下时，会先算出翻到对侧的位置，对侧同样溢出就维持原方向。无条件翻转只会把面板换到一个同样放不下、方向还变了的位置。
- **贴边只动交叉轴**：面板在上下方时只左右挪，在左右方时只上下挪，并且始终与触发器保持 `minOverlap` 的交叠。触发器滚出视口时面板跟着一起出去，而不是被钳在屏幕边缘、和触发器脱节。需要「无论如何留在视口内」的浮层（如右键菜单）在拿到结果后自己再钳一次。
- **坐标相对视口**：面板要用 `position: fixed`，或传送到 `body` 之后自行加上页面滚动距离。面板的某个祖先带 `transform` / `filter` 时，`fixed` 的参照会变成那个祖先，所以库内浮层都传送到 `body`。
- **滚动与缩放时由调用方重算**：这个函数只算一次。浮层打开期间监听滚动（捕获阶段，才能收到内部滚动容器的事件）与窗口缩放，重新测量并调用它。
- **带箭头时 `offset` 传箭头的厚度**：让箭头正好填满面板与触发器之间的空隙。箭头在面板边上的位置用 `getArrowCenter` 算。
- **只能在浏览器里调用**：溢出判断要读 `window.innerWidth` / `innerHeight`。放在 `onMounted` 之后或事件回调里，不要在服务端渲染阶段调用。
