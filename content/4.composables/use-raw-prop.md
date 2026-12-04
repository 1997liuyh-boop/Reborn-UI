---
title: useRawProp
description: 读取使用方在组件标签上实际写的属性：有没有写（包括显式写成 undefined）以及写的原始值，不受组件默认值与布尔转换的影响。
category: 表单
navigation:
  badges:
    - label: Web
      color: info
    - label: UniApp
      color: success
---

`useRawProp` 是给**自己封装组件的人**用的。组件里读到的 `props.xxx` 已经被 Vue 处理过：没传的属性会填上默认值，布尔类型没传会变成 `false`。因此从 `props` 上分不清「使用方没写这个属性」和「写了，但值恰好等于默认值或是 `undefined`」。`useRawProp` 绕开 `props`，直接看使用方在组件标签上实际写了什么。

它读取的是组件实例的原始属性表（Web 端是 `vnode.props`），按属性名的驼峰与连字符两种写法查找，返回两个响应式引用：`present` 表示有没有写，`value` 是写的原始值。原始属性表本身不是响应式数据，所以函数在组件每次更新前重新读一遍，父级增删这个属性时两个引用会跟着变。

库内用到它的地方：[`useControlledModel`](/composables/use-controlled-model) 靠 `present` 判断 `v-model` 是否由父级接管；[`useFormInject`](/composables/use-field-group) 靠 `value` 判断控件有没有显式写 `size`。封装组件时遇到「不写就跟随上层配置，写了就以自己为准」或「不绑定就由组件自己保存状态」的需求，用它而不是比较 `props.xxx` 与默认值是否相等。只是想做受控 / 非受控的 `v-model`，直接用 `useControlledModel` 即可。

## API

```ts
function useRawProp(name: string): {
  present: ShallowRef<boolean>
  value: ShallowRef<unknown>
  refresh: () => void
}
```

两端签名与返回值相同。Web 端源码在 `app/composables/useRawProp.ts`，UniApp 端在 `packages/uniapp-project/src/composables/useRawProp.ts`。

| 成员 | 说明 |
| :--- | :--- |
| `name`（参数） | 属性名，写驼峰形式，例如 `'modelValue'`。使用方在模板里写成 `model-value` 也能识别；两种写法同时存在时取驼峰的那个。 |
| `present` | 使用方是否显式写了这个属性。属性的值是 `undefined` / `null` 时同样为 `true`；组件自己的默认值不参与判断。 |
| `value` | 使用方写的原始值，没写时为 `undefined`；不经过默认值填充和布尔转换。 |
| `refresh` | 立即重新读取一次。组件更新前会自动调用，在事件回调里需要当下的结果时手动调用。 |

## 使用示例

### 用 present：没写 size 时跟随上层，写了以自己为准

```vue
<script setup lang="ts">
import type { Ref } from 'vue'
import { computed, inject } from 'vue'
import { useRawProp } from '~/composables/useRawProp'

type Size = 'sm' | 'md' | 'lg'

interface Props {
  /** 尺寸；不写时跟随外层工具栏 */
  size?: Size
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
})

/** 外层工具栏下发的默认尺寸，不在工具栏内时为 undefined */
const toolbarSize = inject<Ref<Size> | undefined>('toolbarSize', undefined)

// props.size 带着默认值 'md'，分不出使用方有没有写；present 只看标签上有没有这个属性
const { present: sizeBound } = useRawProp('size')

const size = computed(() => (sizeBound.value ? props.size : toolbarSize?.value ?? props.size))
</script>

<template>
  <button type="button" :data-size="size">
    <slot />
  </button>
</template>
```

### 用 value：把显式空值也当作没写

使用方常写 `:size="cond ? 'lg' : undefined"`。这时属性一直在标签上，`present` 恒为 `true`；想让 `undefined` 也回到「跟随上层」，改看原始值是否为空：

```vue
<script setup lang="ts">
import type { Ref } from 'vue'
import { computed, inject } from 'vue'
import { useRawProp } from '~/composables/useRawProp'

type Size = 'sm' | 'md' | 'lg'

interface Props {
  /** 尺寸；不写或传空值时跟随外层工具栏 */
  size?: Size
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
})

const toolbarSize = inject<Ref<Size> | undefined>('toolbarSize', undefined)

// value 是使用方写的原始值：没写、写成 undefined / null 都按「没指定」处理
const { value: rawSize } = useRawProp('size')

const size = computed(() => (rawSize.value != null ? props.size : toolbarSize?.value ?? props.size))
</script>

<template>
  <button type="button" :data-size="size">
    <slot />
  </button>
</template>
```

两端的 `useFormInject` 判断控件尺寸用的就是第二种写法。UniApp 端把导入路径换成 `@/composables/useRawProp`，其余写法相同。

## 两端差异

| 项 | Web | UniApp |
| :--- | :--- | :--- |
| 读取来源 | 组件实例的 `vnode.props` | H5、App 等非小程序端同样读 `vnode.props`；小程序端读运行时按原生属性 `uP` 缓存的属性表（`findComponentPropsData`），缓存里查不到时按「什么都没写」处理 |
| 小程序端为什么不同 | 不涉及 | 小程序端的属性缓存在父级渲染时生成，原生的属性观察者不会更新 `vnode.props`，只能从运行时的属性缓存里读 |
| 自动刷新时机 | 组件自身的 `onBeforeUpdate` | 组件自身的 `onBeforeUpdate`；小程序端另外在**每一层祖先组件**更新后、等该祖先的 `$nextTick`（原生 `setData` 完成）再刷新一次 |
| 为什么要监听祖先 | 不涉及 | 插槽内容可能由任何一层祖先拥有；属性解析后的值没有变化时组件自身不会更新，只能靠祖先更新后的回调刷新 |
| 清理 | 只有组件自己的生命周期钩子，随组件销毁 | 小程序端在调用方作用域销毁时退订；某个祖先名下最后一个订阅者离开时，把挂在该祖先上的更新钩子一并摘掉 |

## 使用说明

- **必须在组件 `setup` 里同步调用**：函数用 `getCurrentInstance()` 取当前组件实例，并注册 `onBeforeUpdate`。在 `await` 之后或普通函数里调用时取不到实例，函数不会报错，但 `present` 一直是 `false`、`value` 一直是 `undefined`，组件会把所有情况都当成「没写」。
- **`present` 判断的是「标签上有没有这个键」**：`:size="undefined"`、`:open="null"` 都算写了，`present` 为 `true`。通过 `v-bind="obj"` 展开进来的属性同样算。想表达「不写」，要让这个键不出现，例如 `v-bind="bound ? { size } : {}"`；或者像上面第二个示例那样改看 `value` 是否为空。
- **只认属性本身，不认事件监听**：使用方只写了 `@update:model-value` 而没有传 `model-value` 时，`present` 是 `false`。
- **在响应式上下文里读**：`present` 与 `value` 都是 `shallowRef`，放进 `computed`、`watch` 或模板里使用，父级增删属性后会在组件更新前刷新。在 `setup` 里把 `.value` 存成普通变量只能拿到初始结果。每次刷新都会重新赋值，值相同时不触发依赖。
- **事件回调里先 `refresh()` 再读**：自动刷新发生在组件更新前；回调执行时如果父级刚改过绑定而组件还没更新，读到的可能是上一次的结果。`useControlledModel` 的写入、UniApp 端 `RebornSearchBox` 保存搜索历史之前都先调了一次 `refresh()`。
- **`value` 是原始值，不是 `props` 的值**：使用方写 `<MyButton disabled>` 时原始值是空字符串而不是 `true`，写连字符形式的属性也不会做类型转换。它适合用来判断「有没有给值」，要用值本身时仍然读 `props.xxx`。
- **UniApp 小程序端依赖运行时内部结构**：实现用到了 `uni-mp-vue` 的 `findComponentPropsData`、原生属性 `uP` 和组件实例上的更新钩子数组，这些都不是公开接口。运行时里没有 `findComponentPropsData`、或组件实例上没有 `$scope` 时会改读 `vnode.props`，小程序端父级更新后的结果就可能不准。升级 `@dcloudio/uni-mp-vue` 之后要在小程序上回归受控 / 非受控切换。
- **服务端渲染可用**：Web 端读取的 `vnode.props` 在服务端同样存在，初次结果是准确的；服务端不执行 `onBeforeUpdate`，也没有需要刷新的时机。
