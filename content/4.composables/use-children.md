---
title: useChildren
description: 父组件收集插槽里的子组件实例并维护它们的顺序，子组件用配套的 useParent 取到父组件提供的数据和自己的序号。
category: 组件通信
navigation:
  badges:
    - label: UniApp
      color: success
---

`useChildren` 与同文件导出的 `useParent` 是一对：父组件调用 `useChildren(key)` 得到一个子组件实例列表和 `linkChildren()`，子组件调用 `useParent(key)` 把自己登记进去，同时拿到父组件提供的数据和自己在兄弟中的序号。UniApp 端的 `RebornTabbar` / `RebornTabbarTrigger`、`RebornBreadcrumb` / `RebornBreadcrumbItem` 用它协作。

它解决的是「父组件 + 写在插槽里的若干子项」这类复合组件的两个问题：父组件要知道一共有几个子项、各自是谁；子项要知道自己排第几。底层是 `provide` / `inject`，登记与注销在子组件创建和销毁时自动完成。业务页面一般用不到，自己封装这类复合组件时才需要。

顺序是它最需要留意的地方。H5 上能读到父组件的 VNode 树，子项按模板里的实际位置排序；小程序端没有可供排序的 VNode 树，子项只能按登记的先后排，除非每一项都显式传了 `order`。

## API

```ts
function useChildren<
  Child extends ComponentPublicInstance = ComponentPublicInstance<{}, any>,
  ProvideValue = never,
>(key: InjectionKey<ProvideValue>): {
  children: Child[]
  linkChildren: (value?: ProvideValue) => void
}

function useParent<T>(key: InjectionKey<T>):
  | {
    parent: T & {
      link: (child: ComponentInternalInstance) => void
      unlink: (child: ComponentInternalInstance) => void
    }
    index: ComputedRef<number>
  }
  | { parent: null, index: ShallowRef<number> }

function flattenVNodes(children: VNode): VNode[]

function sortChildren(
  parent: ComponentInternalInstance,
  publicChildren: ComponentPublicInstance[],
  internalChildren: ComponentInternalInstance[],
): void
```

| 成员 | 说明 |
| :--- | :--- |
| `useChildren` 的 `children` | 已登记子组件的公开实例列表，顺序即子项顺序。是浅层响应式数组，增删和重排可以被 `computed` / `watch` 追踪。 |
| `linkChildren` | 把登记入口连同 `value` 一起 `provide` 给后代。不调用它，子组件就登记不进来。 |
| `useParent` 的 `parent` | 父组件 `linkChildren(value)` 提供的对象；找不到父组件时为 `null`。 |
| `useParent` 的 `index` | 当前子组件在父组件列表里的序号，随兄弟的增删、重排更新；找不到父组件时恒为 `-1`。 |
| `flattenVNodes` | 把一棵 VNode 树按深度优先展开成数组，会进入子组件已渲染的 subTree。`RebornTabs` 用它给面板排序。 |
| `sortChildren` | `useChildren` 内部使用的排序函数，规则见下文「顺序」。一般不需要直接调用。 |

## 使用示例

一个最小的「步骤条 + 步骤项」。注入键和提供的数据类型放在单独的文件里，父子两边共用。

```ts
// steps.ts
import type { InjectionKey, Ref } from 'vue'

export interface StepsProvide {
  /** 当前步骤的序号 */
  current: Ref<number>
  /** 子项被点击时调用 */
  select: (index: number) => void
}

export const STEPS_KEY: InjectionKey<StepsProvide> = Symbol('my-steps')
```

父组件：

```vue
<script setup lang="ts">
import { useChildren } from '@/composables/useChildren'
import { STEPS_KEY } from './steps'

/** 当前步骤的序号，双向绑定 */
const current = defineModel<number>({ default: 0 })

const { children, linkChildren } = useChildren(STEPS_KEY)

// 必须在 setup 里同步调用：它内部是 provide
linkChildren({
  current,
  select: (index) => { current.value = index },
})
</script>

<template>
  <view>
    <view class="flex items-center gap-[16rpx]">
      <slot />
    </view>
    <text class="text-[24rpx]">第 {{ current + 1 }} 步，共 {{ children.length }} 步</text>
  </view>
</template>
```

子组件：

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useParent } from '@/composables/useChildren'
import { STEPS_KEY } from './steps'

interface StepProps {
  /** 步骤标题 */
  title?: string
  /** 显式序位；小程序端列表会动态增删时，每一项都要传 */
  order?: number
}

defineProps<StepProps>()

// 不在步骤条里使用时 parent 为 null、index 为 -1
const { parent, index } = useParent(STEPS_KEY)

const active = computed(() => parent?.current.value === index.value)

function handleClick() {
  parent?.select(index.value)
}
</script>

<template>
  <view :class="active ? 'font-semibold' : ''" @click="handleClick">
    {{ title }}
  </view>
</template>
```

小程序端子项来自 `v-for` 且会增删、重排时，像 `RebornTabbarTrigger` 的文档要求的那样逐项传序位：

```vue
<MyStep v-for="(step, i) in steps" :key="step.id" :order="i" :title="step.title" />
```

## 使用说明

- **都必须在 `setup` 里同步调用**：`useChildren` 要取当前组件实例，`linkChildren` 与 `useParent` 内部是 `provide` / `inject`。放到生命周期钩子或 `await` 之后，子组件拿到的 `parent` 就是 `null`。
- **顺序**：按下面的规则确定，子项的 `order` 变化时重新排序。
  - 所有子项的 `order` 都是有限数值时，按 `order` 升序排，两端一致。只要有一项没传，`order` 整体不生效。
  - 否则在 H5 上按子项在父组件 VNode 树里的位置排，父组件每次更新后还会再排一次，所以插槽里换了顺序、中间插了一项都能跟上。
  - 否则在小程序端保持登记顺序，也就是子组件创建的先后。首次渲染的静态子项顺序是对的；之后再往中间插入的子项会被排到最后。
- **子组件要自己声明 `order` 这个 prop**：排序读的是子组件实例上的 `props.order`，没声明的 prop 读不到。`RebornTabbarTrigger` 与 `RebornBreadcrumbItem` 都声明了 `order?: number`。
- **`linkChildren(value)` 是浅合并**：`value` 的顶层属性会被复制到提供出去的对象上，所以会变化的数据要放 `ref`、`computed` 或 `reactive` 对象（`RebornTabbar` 提供的是 `props: reactive({ ...toRefs(props), modelValue })`），直接放原始值的话子组件只能拿到调用那一刻的快照。`link`、`unlink`、`children`、`internalChildren` 是登记用的内部成员，`value` 里不要用这四个名字，同名会把它们覆盖掉。
- **`children` 里是公开实例**：能读到的是子组件的 `$props` 和它用 `defineExpose` 暴露的成员（`RebornTabbar` 读的是 `child.$props.name`）。`<script setup>` 组件没有暴露的内部状态读不到。
- **注销是自动的**：子组件在 `setup` 里调用 `useParent` 时，组件卸载会把自己从父组件的列表里移除，其余子项的 `index` 随之更新，不需要自己写清理。
- **子组件可以脱离父组件单独使用**：找不到父组件时 `useParent` 返回 `{ parent: null, index }`，`index.value` 为 `-1`，不报错。子组件里对 `parent` 的访问都要按可能为 `null` 来写。
- **适合子项不多的场景**：每登记一个子组件就会重新排序一次，H5 上排序前要展开父组件的整棵 VNode 树，父组件每次更新后还会再排一次。标签栏、面包屑这种个位数子项没有负担；上百个子项的长列表不要用它来收集。
- **只有 UniApp 端有这个文件**：Web 端的 `composables` 目录里没有 `useChildren`，不要在 Web 工程里按这个路径导入。
