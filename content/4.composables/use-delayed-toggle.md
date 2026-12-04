---
title: useDelayedToggle
description: 延时开合：悬停触发的浮层用它避免指针路过就弹出、稍一离开就消失，开与关共用一个定时器，新请求顶掉还没到点的旧请求。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useDelayedToggle` 管理「过一会儿再开 / 过一会儿再关」的定时器。悬停触发的浮层都需要它：没有打开延时，指针从一排按钮上划过会带出一串提示；没有关闭延时，指针从触发器移向浮层的那一小段空隙里浮层就消失了，永远点不到里面的内容。

开与关共用一个定时器。指针移出后在关闭延时之内又移回来，再次调用 `requestOpen` 会取消还没到点的关闭，浮层保持打开。真正的开合由你传入的 `set` 执行，这个函数不持有「是否打开」的状态。

## API

```ts
function useDelayedToggle(options: DelayedToggleOptions): {
  requestOpen: (delay?: number) => void
  requestClose: (delay?: number) => void
  cancel: () => void
  pending: () => boolean | undefined
}
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `set` | `(open: boolean) => void` | — | 到点后真正执行的开合。 |
| `openDelay` | `MaybeRefOrGetter<number \| undefined>` | `0` | 打开前等待的毫秒数。 |
| `closeDelay` | `MaybeRefOrGetter<number \| undefined>` | `0` | 关闭前等待的毫秒数。 |

### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `requestOpen` | 请求打开。不传 `delay` 时用 `openDelay`；小于等于 0 时立即调用 `set(true)`。 |
| `requestClose` | 请求关闭。不传 `delay` 时用 `closeDelay`；小于等于 0 时立即调用 `set(false)`。 |
| `cancel` | 取消还没到点的请求。 |
| `pending` | 还没到点的请求：`true` 待打开，`false` 待关闭，`undefined` 没有。 |

## 使用示例

```vue
<script setup lang="ts">
import { useDelayedToggle } from '~/composables/useDelayedToggle'

interface Props {
  /** 移入后多久显示，单位毫秒 */
  openDelay?: number
  /** 移出后多久隐藏，单位毫秒 */
  closeDelay?: number
}

const props = withDefaults(defineProps<Props>(), { openDelay: 100, closeDelay: 120 })

/** 浮层是否显示，双向绑定 */
const open = defineModel<boolean>({ default: false })

const { requestOpen, requestClose, cancel } = useDelayedToggle({
  set: (value) => { open.value = value },
  openDelay: () => props.openDelay,
  closeDelay: () => props.closeDelay,
})

/** 点击是明确的意图：取消在途的延时，立即切换 */
function onClick() {
  cancel()
  open.value = !open.value
}
</script>

<template>
  <!-- 触发器与浮层绑同一组处理函数：指针在两者之间移动时，移入会取消刚排定的关闭 -->
  <span @mouseenter="requestOpen()" @mouseleave="requestClose()" @click="onClick">
    <slot />
  </span>
  <div v-if="open" @mouseenter="requestOpen()" @mouseleave="requestClose()">
    <slot name="content" />
  </div>
</template>
```

## 使用说明

- **新请求会顶掉旧请求**：任何一次 `requestOpen` / `requestClose` 都先取消还没到点的那一个，所以不会出现「先开后关」两个定时器先后触发、浮层闪一下的情况。
- **延时为 0 是同步的**：`set` 在调用 `requestOpen` / `requestClose` 的当下就执行，不经过定时器。
- **模板里要写成调用**：`@mouseenter="requestOpen()"` 而不是 `@mouseenter="requestOpen"`。后者会把事件对象当成 `delay` 传进去。
- **不去重**：浮层已经打开时再 `requestOpen`，到点后仍会调用一次 `set(true)`。`set` 里直接赋值即可，同值赋值不会触发更新。
- **宿主关闭时记得取消**：浮层所在的对话框、抽屉关闭时，在途的打开请求应当作废。配合 [`useFloatingHost`](/composables/use-floating-host) 时把 `cancel` 传给 `onHostHidden`。
- **随作用域清理**：在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会取消定时器，组件卸载后不会再调用 `set`。
