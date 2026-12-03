---
title: useControlledModel
description: 给自定义组件的 v-model 同时提供受控与非受控两种用法，按调用方是否传值决定读父级值还是内部值，含布尔简写 useBooleanModel。
category: 表单
navigation:
  badges:
    - label: Web
      color: info
    - label: UniApp
      color: success
---

`useControlledModel` 是给**自己封装组件的人**用的：组件想让 `v-model` 既能由父级绑定（受控），也能不绑定、由组件自己记住状态并带一个默认值（非受控）时，用它代替直接读写 `defineModel` 返回的引用。在页面里使用现成组件的业务代码用不到它。

它内部用 [`useRawProp`](/composables/use-raw-prop) 判断调用方有没有在组件标签上写这个属性：写了（包括显式写成 `undefined` / `null`）就读父级传入的值，没写就读函数内部保存的一份值。写入时，非受控先更新内部值，然后两种情况都通过组件实例派发 `update:xxx` 事件。组件仍然用 `defineModel` 声明这个模型，只是不再用它返回的引用做交互。

不直接用 `defineModel` 的原因有两个，都出在「没传」这个状态上：

- **布尔类型的模型读不出「没传」**：`defineModel<boolean>()` 声明的属性没有 `default` 时，Vue 会把「没传」转成 `false`，组件里读到的值和「父级传了 `false`」完全一样，「不绑定时默认可见 / 默认展开」这类行为就没法实现。写成 `defineModel<boolean>({ default: undefined })` 可以跳过这次转换，但仍然分不清「没传」和「显式传了 `undefined`」。
- **`defineModel` 的引用自带一份本地缓存**：它只有在父级同时传了值和 `onUpdate:xxx` 监听时才认为模型由父级接管，否则写入的值存在自己的缓存里。组件在非受控状态下交互过之后，父级再绑定一个空值，缓存里的旧值会继续显示。`useControlledModel` 不写这份缓存，受控时只认父级当前传入的值。

同一文件还导出布尔模型的简写 `useBooleanModel`。两端各有一份实现，导出名、签名与行为一致；UniApp 端另外保留了 `useBooleanModel.ts` 这个转出口文件，出入见「两端差异」。

## API

### useControlledModel

```ts
interface ControlledModelOptions<T> {
  initial: T
  resolve?: (value: unknown) => T
}

function useControlledModel<T>(
  name: string,
  options: ControlledModelOptions<T>
): WritableComputedRef<T>
```

| 参数 | 说明 |
| :--- | :--- |
| `name` | 模型对应的属性名，写驼峰形式：默认的 `v-model` 是 `'modelValue'`，`v-model:open` 是 `'open'`。 |
| `options.initial` | 调用方没传这个属性时的内部初值，只在调用时读取一次。 |
| `options.resolve` | 调用方传了这个属性时，把父级传入的值换算成展示值；显式的 `undefined` / `null` 怎么显示由它决定。不传时原样返回父级的值。 |

返回一个可读写的计算属性：

- **读**：调用方传了该属性时返回 `resolve(父级传入的值)`，否则返回内部值。
- **写**：非受控时，新值与内部值相同（`Object.is`）就直接返回，不派发事件；不同则更新内部值再派发 `update:<name>`。受控时不改任何本地状态，每次写入都派发 `update:<name>`。

### useBooleanModel

```ts
function useBooleanModel(name: string, initial?: boolean): WritableComputedRef<boolean>
```

布尔模型的简写，等价于 `useControlledModel<boolean>(name, { initial, resolve: value => !!value })`：`initial` 默认 `false`；受控时按真值显示，显式传 `undefined` / `null` 视为 `false`。

## 使用示例

### 布尔模型：不绑定时默认展开

```vue
<script setup lang="ts">
import { useBooleanModel } from '~/composables/useControlledModel'

interface Props {
  /** 面板标题 */
  title?: string
}

defineProps<Props>()

/** 是否展开（v-model:open）；这里只声明属性类型与 update:open 事件，读写交给 useBooleanModel */
defineModel<boolean>('open', { default: undefined })

// 没绑定 v-model:open 时默认展开，开合状态由组件自己记住
const open = useBooleanModel('open', true)
</script>

<template>
  <section>
    <button type="button" :aria-expanded="open" @click="open = !open">
      {{ title }}
    </button>
    <div v-show="open">
      <slot />
    </div>
  </section>
</template>
```

使用方两种写法都可以：

```vue
<!-- 非受控：默认展开，点击标题后自己收起 -->
<MyPanel title="筛选条件" />

<!-- 受控：开合完全由 expanded 决定 -->
<MyPanel v-model:open="expanded" title="筛选条件" />
```

### 数值模型：带默认值，显式空值回到默认值

```vue
<script setup lang="ts">
import { useControlledModel } from '~/composables/useControlledModel'

interface Props {
  /** 未绑定 v-model 时的初始评分 */
  defaultValue?: number
}

const props = withDefaults(defineProps<Props>(), {
  defaultValue: 0,
})

/** 当前评分（v-model）；只声明类型与 update:modelValue 事件 */
defineModel<number | null>()

const score = useControlledModel<number>('modelValue', {
  initial: props.defaultValue,
  // 父级显式传了 null / undefined 时回到默认值，不沿用上一次交互留下的值
  resolve: value => (value as number | null | undefined) ?? props.defaultValue,
})
</script>

<template>
  <button
    v-for="n in 5"
    :key="n"
    type="button"
    :aria-pressed="n <= score"
    @click="score = n"
  >
    {{ n }}
  </button>
</template>
```

### UniApp 端的写法

UniApp 端的用法与 Web 端相同，只是导入路径的别名换成 `@/`：

```vue
<script setup lang="ts">
import { useBooleanModel } from '@/composables/useControlledModel'

/** 是否显示（v-model:show）；只声明属性类型与 update:show 事件 */
defineModel<boolean>('show', { default: undefined })

// 没绑定 v-model:show 时默认显示
const show = useBooleanModel('show', true)
</script>

<template>
  <view v-if="show">
    <slot />
    <text @click="show = false">关闭</text>
  </view>
</template>
```

## 两端差异

| 项 | Web | UniApp |
| :--- | :--- | :--- |
| 源码位置 | `app/composables/useControlledModel.ts` | `packages/uniapp-project/src/composables/useControlledModel.ts` |
| 导入路径 | `~/composables/useControlledModel` | `@/composables/useControlledModel`；`useBooleanModel` 也可以继续从 `@/composables/useBooleanModel` 导入，那个文件只是转出口，库内现有组件用的是这条路径 |
| 「调用方是否传值」的来源 | 经 Web 版 [`useRawProp`](/composables/use-raw-prop)：读组件 vnode 上的属性，组件更新前刷新 | 经 UniApp 版 `useRawProp`：小程序端读原生属性缓存，祖先组件更新后也会刷新 |

导出（`useControlledModel`、`useBooleanModel`、类型 `ControlledModelOptions`）、签名、受控与非受控的读写规则、在 `setup` 之外调用时的报错，两端都相同。

## 使用说明

- **必须在组件 `setup` 里同步调用**：函数用 `getCurrentInstance()` 取组件实例来读属性、派发事件。在 `await` 之后或普通函数里调用时取不到实例，两端都会在调用时立即抛出 `[useControlledModel] 必须在组件 setup 中同步调用`，经 `useBooleanModel` 调用也是这一条。
- **模型要由组件自己声明**：`name` 对应的属性和 `update:<name>` 事件要先用 `defineModel`（或 `defineProps` 加 `defineEmits`）声明。函数直接读组件 props 上的同名属性，没有声明的名字读到的恒为 `undefined`。事件经组件实例派发，使用方写的 `v-model.trim`、`v-model.number` 修饰符照常生效。
- **交互一律读写函数的返回值**：`defineModel` 返回的引用只反映父级传入的值，本地交互不会写它。需要监听父级改写时可以 `watch` 这个引用（`RebornFab`、`RebornHeader` 这样用），不要往里赋值，否则会出现两份互不同步的状态。
- **只要传了值就算受控**：判断依据是组件标签上有没有这个属性，不看有没有 `onUpdate:xxx` 监听。使用方只写 `:open="visible"` 而不处理更新事件时，组件内部的写入只派发事件，展示值保持为 `visible`，直到父级自己改它。
- **显式空值也算受控**：`:model-value="undefined"`、`:open="null"` 都算传了值，展示什么由 `resolve` 决定（`useBooleanModel` 按 `false` 显示）。想表达「不传」，要让属性不出现在标签上，例如 `v-bind="bound ? { open: visible } : {}"`。
- **`initial` 不是响应式的**：它只在调用时读一次，之后修改传入的默认值不会改变已经保存的内部值。库内 `IInput` 的 `defaultValue`、`RebornFab` 的 `active` 都是这个语义。
- **从受控切回非受控时显示内部值**：父级把属性去掉之后，展示的是内部保存的值（上一次非受控交互留下的值，没有交互过就是 `initial`），不是父级最后一次传入的值。
- **非受控写入按 `Object.is` 去重**：值是对象或数组时要整体替换成新引用；原地修改后再赋回同一个引用，会被判定为没有变化，不更新也不派发事件。
- **没有需要清理的东西**：函数不注册事件监听和定时器，内部值与计算属性随组件实例销毁。服务端渲染时同样按是否传值读取，不依赖浏览器接口。
