---
title: useLiquidSlider
description: 选中滑块的落位与液体形变：把量到的选中项矩形写成滑块的行内样式，切换时先朝目标拉长再收拢，Tabs、Radio、Segmented 共用。
category: 动效
navigation:
  badges:
    - label: Web
      color: info
---

`useLiquidSlider` 驱动「垫在选中项下面的那块滑块」。`RebornTabs` 的卡片 / 胶囊底板、`RebornRadioGroup` 的按钮型、`RebornSegmented` 的选中块都用它，三者的切换节奏因此一致。业务代码一般用不到它，自己封装分段控件、带底板的导航这类「一组选项里有一块跟着选中项移动的底色」的组件时才需要。

分工很明确：调用方负责量出选中项相对容器的矩形，并判断这次是「切换了选中项」还是「只是尺寸变了」；`useLiquidSlider` 负责把矩形写成 `left` / `top` / `width` / `height` 行内样式，并决定这一次是直接落位、弹簧滑过去，还是跑液体形变。它不观察 DOM，也不知道选项是什么。

液体形变分两段。第一段用 0.11 秒把滑块朝目标拉长：领先的一端直接到达目标，拖尾的一端留在起点，拉伸后的长度最多是起止两项主轴尺寸之和的 1.1 倍，跨很多项切换时是一段定长的滑块追向目标，而不是铺满整排；交叉轴同时压扁一点，幅度随位移增大，上限 12%。第二段用弹簧（`motionPresets.spring`）收拢到目标矩形。领先一端先到的用处是让选中项的反色文字从一开始就有底色衬着。

## API

```ts
function useLiquidSlider(
  element?: MaybeRefOrGetter<HTMLElement | null | undefined>,
): {
  style: ShallowRef<Record<string, string>>
  move: (next: SliderRect, options: SliderMoveOptions) => void
  hide: () => void
}

/** 滑块落点，相对容器左上角 */
interface SliderRect {
  left: number
  top: number
  width: number
  height: number
}

interface SliderMoveOptions {
  switching: boolean
  liquid: boolean
  vertical: boolean
  instant?: boolean
}
```

| 成员 | 说明 |
| :--- | :--- |
| `element` | 滑块元素，模板引用或 getter 均可。传入后动画途中的每一帧直接写这个元素的行内样式，只在落位时同步一次 `style`；不传时每一帧都更新 `style`，宿主组件会逐帧重渲染。 |
| `style` | 滑块的行内样式，绑到滑块元素的 `:style` 上。初始值是 `{ opacity: '0' }`，第一次 `move()` 之前滑块不可见。 |
| `move` | 移动到新的落点。是否形变、是否直接到位由 `options` 与当前所处的动画阶段决定，见下表。 |
| `hide` | 没有选中项时调用：停掉动画、隐藏滑块，并丢掉当前位置，下次 `move()` 直接落位而不是从旧位置滑过来。 |

`SliderMoveOptions` 各字段：

| 字段 | 说明 |
| :--- | :--- |
| `switching` | 这次是否真的换了选中项。只有 `true` 才会有动画，尺寸变化引起的重新测量传 `false`。 |
| `liquid` | 切换时是否跑液体形变。`false` 时切换只用弹簧滑到目标。`RebornTabs` 只给 `rounded` / `capsule` 两种类型开启，卡片型的底板就是那张卡片，拉长会像渲染出错。 |
| `vertical` | 主轴是否为竖向。竖排时沿 `top` / `height` 拉伸，压扁的是横向。 |
| `instant` | 仅在 `switching` 为 `true` 且 `liquid` 为 `false` 时有效：跳过弹簧，直接落位。 |

`move()` 的实际行为：

| 情况 | 行为 |
| :--- | :--- |
| 系统开启了「减少动态效果」 | 停掉动画，直接落位。 |
| 第一次调用，或 `hide()` 之后的第一次调用 | 没有起点，直接落位。 |
| `switching: true`、`liquid: true` | 从当前画面出发跑液体形变。上一次形变还没结束时，从途中的位置接续，不跳回起点。 |
| `switching: true`、`liquid: false` | 弹簧滑到目标；`instant: true` 时直接落位。 |
| `switching: false`，没有动画在进行 | 直接落位。 |
| `switching: false`，液体形变的拉伸段还在进行 | 只改写最终落点，动画不打断，由收拢段落到新落点。 |
| `switching: false`，液体形变的收拢段还在进行 | 落点与上一次相同则不打断；不同则从当前画面起一段新的弹簧，落到新落点。 |
| `switching: false`、`liquid: false`，弹簧还在进行且主轴方向没变 | 落点与上一次相同则不打断；不同则从当前画面改道，仍用弹簧。 |

## 使用示例

下面是 `RebornSegmented` 选中块的简化版：容器与选中项各量一次，相减得到滑块落点；选中项换了才算切换。

```vue
<script setup lang="ts">
import { useMutationObserver, useResizeObserver } from '@vueuse/core'
import { onMounted, useTemplateRef } from 'vue'
import { useLiquidSlider } from '~/composables/useLiquidSlider'

const options = ['日', '周', '月']
/** 当前选中的选项，双向绑定 */
const model = defineModel<string>({ default: '日' })

const rootRef = useTemplateRef<HTMLElement>('rootRef')
const sliderRef = useTemplateRef<HTMLElement>('sliderRef')
// 传入滑块元素：动画途中直接写它的行内样式，本组件不会逐帧重渲染
const { style: sliderStyle, move, hide } = useLiquidSlider(sliderRef)

/** 上一次量到的选中项；只有它换了才算一次切换 */
let lastChecked: HTMLElement | null = null

function updateSlider() {
  const root = rootRef.value
  if (!root) return
  const item = root.querySelector<HTMLElement>('[data-checked="true"]')
  if (!item) {
    lastChecked = null
    hide()
    return
  }
  const switching = lastChecked !== null && lastChecked !== item
  lastChecked = item
  const rootRect = root.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  move(
    {
      // 滑块绝对定位在容器里，落点要减掉容器的边框
      left: rect.left - rootRect.left - root.clientLeft,
      top: rect.top - rootRect.top - root.clientTop,
      width: rect.width,
      height: rect.height,
    },
    { switching, liquid: true, vertical: false },
  )
}

// 选中项切换、选项增删、文案变化、容器尺寸变化都重新量一次
useMutationObserver(rootRef, updateSlider, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-checked'],
})
useResizeObserver(rootRef, updateSlider)
onMounted(updateSlider)
</script>

<template>
  <div ref="rootRef" class="relative inline-flex rounded-md bg-gray-2 p-0.5">
    <!-- 滑块放在最前，z-0 垫在选项下面；位置由 sliderStyle 给出 -->
    <span ref="sliderRef" aria-hidden="true" class="pointer-events-none absolute z-0 rounded-sm bg-gray-1" :style="sliderStyle" />
    <button
      v-for="option in options" :key="option" type="button"
      class="relative z-[1] px-3 py-1" :data-checked="model === option" @click="model = option"
    >
      {{ option }}
    </button>
  </div>
</template>
```

`RebornTabs` 的卡片型底板不要形变，只滑动，区别只在入参：

```ts
move(rect, { switching, liquid: false, vertical: isVertical.value })
```

## 使用说明

- **`switching` 要由调用方算准**：`useLiquidSlider` 分不出「换了选中项」和「字体加载完、容器变宽后重新量了一次」，只认这个入参。重新测量时误传 `true`，滑块会在字体加载完或窗口缩放时无故跑一次形变。首次落位不受影响：没有起点时无论传什么都直接落位。
- **拉伸途中的重新测量只改写落点**：切换时选中项常会加粗、宽度随之变化，`ResizeObserver` 紧跟着切换再回调一次。这次回调如果直接落位，刚开始的形变就被它打断，看起来像没有动画。所以拉伸段收到 `switching: false` 的 `move()` 只记下新落点，由收拢段统一落过去。自己封装时照常在观察器回调里调用 `move()` 即可，不需要自己去重或延迟。
- **滑块要绝对定位在量矩形所用的容器里**：`left` / `top` 是相对容器内边距盒左上角的像素值，容器需要是定位元素（如 `relative`），容器有边框时落点要减掉 `clientLeft` / `clientTop`。滑块放在所有选项之前并压在下层，选项自身抬高一层，滑过途中才不会盖住沿途的文字。
- **这些行内样式归它管**：每次落位都会写 `margin: 0`、`min-height: 0`、`left`、`top`、`width`、`height`、`transition-property`、`transition-duration` 与 `transform`（横排 `scaleY`、竖排 `scaleX`）。外边距与最小高度清零是为了抵消容器给全体子节点加的样式（如表单项给组内子节点的 `min-h-*`），让滑块正好落在量到的位置。不要再用类名或别的行内样式控制这几个属性。它不写 `opacity`，显示后的透明度由类名决定。
- **位置不走 CSS 过渡，颜色走**：行内的 `transition-property` 写成 `color, background-color, border-color, box-shadow`，行内的 `transition-duration` 被清空。位置、尺寸与 `transform` 不在清单里，完全由脚本逐帧给值，不会再叠一层 CSS 插值；清单里的颜色类属性按滑块类名上的时长与缓动过渡，所以滑块类名上要自己带时长（库内三个组件是 `duration-300 ease-out`）。`RebornRadioGroup` 按钮型的各选项配色不同时，切换过程中滑块底色就是这样渐变过去的。清单里没有 `opacity`：滑块首次出现时透明度由行内的 0 交回类名，参与过渡的话会淡入一下，和宿主「同一帧把选中底色交给滑块」的做法冲突。行内的 `transition-property` 会盖过类名上的同名声明，包括 `motion-reduce:transition-none`，所以「减少动态效果」开启时这里改写成 `none`，颜色也直接切换。
- **`hide()` 立即生效**：隐藏时行内写的是 `opacity: 0` 与 `transition-duration: 0ms`，不会有淡出；下一次 `move()` 落位时这个 0ms 被清掉。
- **传入滑块元素时 `style` 不是逐帧更新的**：动画途中 `style` 停在上一次落位的值，元素上的行内样式才是当前画面，所以滑块元素上只绑 `:style="style"`，不要把 `style` 展开后与别的样式合并成新对象。合并出的新对象会让 Vue 在宿主每次重渲染时按旧值重写行内样式，把动画途中的画面盖回去。滑块元素用 `v-if` 切换也没问题，取不到元素的那几帧会退回更新 `style`。
- **尊重「减少动态效果」**：每次 `move()` 都读取系统偏好，开启时一律直接落位。在组件 `setup` 里调用时还会在挂载后监听偏好变化，动画途中切换偏好会立即落到终点；在独立的 `effectScope` 里调用时不监听，只按每次调用时的偏好执行。
- **清理跟随调用方的作用域**：组件卸载或 `effectScope` 停止时，进行中的动画会被停掉、偏好监听会被移除。在作用域之外调用也能工作，但没有人替你停动画。
- **服务端不执行任何动画**：服务端只会拿到初始的 `{ opacity: '0' }`，滑块在服务端渲染结果里是隐藏的；量矩形要在挂载后进行。库内三个组件的做法是首屏先由选中项自己画底色，滑块落位的同一帧再交给滑块，避免先闪一下没有选中态的样子。
- **依赖**：动画由 `motion-v` 的 `animate` 驱动，弹簧参数与偏好读取来自 `~/lib/motion`，这个文件随 `init` 一起复制。
