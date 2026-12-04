---
title: useOverlay
description: 以编程方式管理 Dialog、Drawer 及其二次封装组件的打开、关闭、更新和销毁，支持异步确认，实例随创建者的作用域自动注销。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useOverlay` 用编程方式唤起 `reborn-dialog`、`reborn-drawer` 以及基于它们二次封装的业务弹层：先 `create()` 拿到实例，再在任意逻辑里 `await open()` 等待用户操作结果，模板里不需要预先放置组件。

所有实例登记在客户端共享的响应式登记表里，由宿主组件 `RebornOverlayHost` 统一渲染并经 `Teleport` 输出到 `body`。宿主放在应用根组件里时，浮层留在主组件树中，组件内的 `useId()`、`inject()`、全局组件与指令、应用的错误处理都和普通组件一样可用。打开时传给组件的 `modelValue`（以及供 `v-model:open` 封装用的 `open`）跟随实例的开关状态，组件发出的关闭、确认、取消事件会被转成 `open()` 返回的 Promise 的结果。

实例随创建它的作用域一起注销：创建它的组件卸载后，浮层立即移除、登记随之删除。`create()` 执行时有活跃作用域（组件 `setup`、`effectScope`）就归这个作用域；写在点击回调里时当下没有作用域，退回到 `useOverlay()` 被调用时所在的那个。所以 `useOverlay()` 要在 `setup` 顶层调用，`create()` 写在 `setup` 里或事件回调里都可以。

## API

### useOverlay

```ts
function useOverlay(): {
  create: <T extends Component>(component: T, options?: OverlayOptions<T>) => OverlayInstance<T>
  open: <T extends Component>(id: symbol, props?: OverlayComponentProps<T>) => Promise<any>
  close: (id: symbol, value?: any) => void
  closeAll: () => void
  patch: <T extends Component>(id: symbol, props: Partial<OverlayComponentProps<T>>) => void
  unmount: (id: symbol) => void
  isOpen: (id: symbol) => boolean
  overlays: ComputedRef<OverlaySummary[]>
}

type OverlayReturn = ReturnType<typeof useOverlay>

// 从组件类型推出可传的 props（全部可选）；推不出时退回 Record<string, any>
type OverlayComponentProps<T> = T extends new (...args: any[]) => { $props: infer P }
  ? Partial<P>
  : Record<string, any>
```

`OverlayReturn`、`OverlayComponentProps` 以及下文的 `OverlayOptions`、`OverlayInstance`、`OverlaySummary` 都可以从 `~/composables/useOverlay` 导入。封装自己的打开函数时用 `OverlayComponentProps<typeof RebornDialog>` 标注可传的 props。

登记表是模块级共享的，在不同组件里各调用一次 `useOverlay()` 拿到的是同一批浮层。每次调用只额外记下当时所在的作用域，供 `create()` 在没有作用域的地方（事件回调）决定实例归谁。

| 成员 | 说明 |
| :--- | :--- |
| `create` | 登记一个浮层并返回实例；`options.defaultOpen` 为 `true` 时登记后立即打开。服务端调用时返回不登记、不渲染的空实例。 |
| `open` | 打开指定 `id` 的浮层，本次传入的 `props` 与基础 props（`options.props` 加上之后 `patch()` 的修改）浅合并，只对这一次打开生效；`id` 不存在或已注销时返回被拒绝的 Promise。浮层已打开时再次调用，上一次的 Promise 以 `undefined` 解析，新 props 生效。 |
| `close` | 关闭浮层，用 `value` 解析 `open()` 的 Promise，并把基础 props 还原为 `create()` 时的初始值。组件保留到离场动画结束才移出。异步确认进行中调用也会关闭，回调之后的结果被丢弃。浮层本来就没打开时什么也不做。 |
| `closeAll` | 关闭登记表里所有处于打开状态的浮层。 |
| `patch` | 浅合并新的 props；浮层正在显示时直接更新组件的 props，组件不重建。浮层关闭着时调用，修改留到下一次打开生效。 |
| `unmount` | 立即移除浮层（不播放离场动画）并删除登记，打开中的 Promise 以 `undefined` 解析，之后该 `id` 无法再打开。 |
| `isOpen` | 返回指定 `id` 当前是否打开，可在模板和 `computed` 里使用。 |
| `overlays` | 登记表中全部浮层的列表，增删和开关都会反映。 |

### RebornOverlayHost

```ts
const RebornOverlayHost: Component
```

浮层宿主，放在应用根组件里一次即可（推荐放在 `UApp` 内，浮层能拿到 `UApp` 提供的配置）：

```vue
<script setup lang="ts">
import { RebornOverlayHost } from '~/composables/useOverlay'
</script>

<template>
  <UApp>
    <NuxtPage />
    <RebornOverlayHost />
  </UApp>
</template>
```

宿主只在客户端挂载后渲染，服务端和水合首帧输出为空。页面上有多个宿主时，只有最后挂载的那个渲染浮层。

### OverlayOptions

```ts
interface OverlayOptions<T extends Component> {
  defaultOpen?: boolean
  props?: OverlayComponentProps<T>
  destroyOnClose?: boolean
  persistent?: boolean
  content?: VNode | ((slotProps: any) => VNode | VNode[])
  header?: VNode | ((slotProps: any) => VNode | VNode[])
  footer?: VNode | ((slotProps: any) => VNode | VNode[])
  onConfirm?: () => void | Promise<void>
}
```

| 字段 | 说明 |
| :--- | :--- |
| `defaultOpen` | 创建后立即打开。 |
| `props` | 每次打开时传给组件的基础 props。`modelValue` 与 `open` 由 `useOverlay` 接管，写在这里不生效。 |
| `destroyOnClose` | 为 `true` 时关闭后注销实例，之后再调用该实例的 `open()` 会被拒绝。 |
| `persistent` | 为 `true` 时不随创建者的作用域注销，用于跨组件长期持有同一个实例；不再使用时要自己调用 `unmount(id)`。 |
| `content` | 传给组件的默认插槽（`RebornDialog` 的正文是 `default` 插槽，选项名沿用 `content`）。 |
| `header` / `footer` | 同名透传为 `header` / `footer` 具名插槽。 |
| `onConfirm` | 异步确认回调，行为见下文「确认流程」。 |

三个插槽选项可以直接给 VNode，也可以给渲染函数。写成函数时，参数是组件传给该插槽的作用域数据：`RebornDialog` 的 `header` 与正文是 `{ open, close }`，`footer` 是 `{ open, close, confirm, cancel }`。

### OverlayInstance

```ts
interface OverlayInstance<T extends Component = Component> {
  open: (props?: OverlayComponentProps<T>) => Promise<any>
  close: (value?: any) => void
  patch: (props: Partial<OverlayComponentProps<T>>) => void
  id: symbol
}
```

实例上的三个方法等价于以实例 `id` 调用 `useOverlay()` 返回的同名方法。

### OverlaySummary

```ts
interface OverlaySummary {
  id: symbol
  component: Component
  isOpen: boolean
  props: Record<string, any>
}
```

`overlays` 列表的每一项：`props` 是当前渲染用的 props。

### open() 的解析结果

| 触发方式 | 解析值 | 是否关闭 |
| :--- | :--- | :--- |
| 组件发出 `confirm`，未提供 `onConfirm` | `'confirm'` | 否，由调用方决定何时关闭 |
| 组件发出 `confirm`，提供了 `onConfirm` 且回调正常返回 | `'confirm'` | 是 |
| 组件发出 `cancel`，没传 `beforeClose` | `'cancel'` | 是 |
| 组件发出 `cancel`，传了 `beforeClose` | `'cancel'` | 等 `beforeClose` 放行后关闭；不放行则保持打开，Promise 继续等待 |
| 关闭按钮、Esc、点击遮罩，经 `beforeClose` 放行 | `undefined` | 是 |
| 组件发出 `close`（二次封装组件可带参数） | 事件的第一个参数 | 是 |
| 组件发出 `update:modelValue` / `update:open` 且值为 `false` | `undefined` | 是 |
| 调用 `close(value)` / 实例 `close(value)` | `value` | 是 |
| 浮层已打开时再次 `open()` | `undefined`（上一次的 Promise） | 否，以新 props 继续显示 |
| 创建者的作用域销毁、调用 `unmount(id)` | `undefined` | 是，立即移除 |

## 使用示例

### 等待用户确认

```vue
<script setup lang="ts">
import RebornDialog from '~/components/reborn/ui/reborn-dialog/RebornDialog.vue'
import { useOverlay } from '~/composables/useOverlay'

const emit = defineEmits<{
  /** 用户确认删除 */
  remove: []
}>()

// useOverlay() 在 setup 顶层调用：由它创建的实例随本组件卸载一起注销
const overlay = useOverlay()
const dialog = overlay.create(RebornDialog, {
  props: {
    title: '删除确认',
    confirmBtn: '删除',
    cancelBtn: '取消',
  },
})

async function handleDelete() {
  // 本次传入的 props 只对这一次打开生效
  const result = await dialog.open({ describe: '删除后无法恢复，确定继续吗？' })
  if (result !== 'confirm') return
  // 未提供 onConfirm 时确认不会自动关闭，处理完再手动关闭
  emit('remove')
  dialog.close()
}
</script>
```

### 异步确认

```vue
<script setup lang="ts">
import RebornDialog from '~/components/reborn/ui/reborn-dialog/RebornDialog.vue'
import { useOverlay } from '~/composables/useOverlay'

/** 提交审核的请求，由使用方传入 */
const props = defineProps<{
  submit: () => Promise<void>
}>()

const overlay = useOverlay()
const dialog = overlay.create(RebornDialog, {
  props: {
    title: '提交审核',
    // 可不传 confirmBtn：loading 照样注入，按钮文案沿用组件默认值
    confirmBtn: '提交',
  },
  // 回调期间确认按钮显示 loading；正常返回则关闭并解析为 'confirm'，抛错则保持打开、可再次点击
  // 抛出的错误只会打印到控制台，不会上抛：要给用户的提示在回调里自己做
  onConfirm: async () => {
    await props.submit()
  },
})

async function handleSubmit() {
  const result = await dialog.open()
  if (result === 'confirm') {
    // 走到这里时请求已成功、弹窗已关闭
  }
}
</script>
```

### 跨组件共用同一个实例

```ts
// composables/useSettingsDrawer.ts
import type { OverlayInstance } from '~/composables/useOverlay'
import RebornDrawer from '~/components/reborn/ui/reborn-drawer/RebornDrawer.vue'
import { useOverlay } from '~/composables/useOverlay'

let drawer: OverlayInstance<typeof RebornDrawer> | undefined

/** 全站共用的设置抽屉：谁先调用谁创建，之后都拿到同一个实例 */
export function useSettingsDrawer() {
  // persistent：首个调用它的组件卸载后，实例仍留给其他组件使用
  drawer ??= useOverlay().create(RebornDrawer, {
    persistent: true,
    props: { title: '全局设置', withHeader: true },
  })
  return drawer
}

// 确定不再需要时由持有方注销：useOverlay().unmount(drawer.id)
```

## 使用说明

- **宿主放一次，`useOverlay()` 在 `setup` 顶层调用**：`create()` 先看自己执行那一刻有没有活跃作用域，没有（写在点击回调里）就退回 `useOverlay()` 被调用时所在的作用域，实例随那个作用域注销。因此在 `setup` 里拿到 `overlay` 之后，`overlay.create()` 写在回调里也会随组件卸载清掉。两处都没有作用域（`useOverlay()` 本身就在组件和 `effectScope` 之外调用），或那个作用域在 `create()` 时已经停止，实例就不会自动注销，要自己 `unmount(id)` 或传 `destroyOnClose: true`。在回调里每次都 `create()` 一个新实例时，旧实例要等组件卸载才清，反复使用的浮层还是在 `setup` 里创建一次、每次只 `open()`。
- **确认流程**：提供 `onConfirm` 后，点击确认会先把确认按钮置为 loading 再执行回调；回调执行期间重复点击被忽略，组件发出的取消、关闭、`update:modelValue` 也全部被拦下，避免异步流程中途被用户打断。代码里调用 `close()` / `unmount()` 不受这个限制，会立即关闭，回调之后的结果被丢弃。回调抛错时按钮恢复，浮层保持打开。
- **`onConfirm` 抛出的错误只打印，不上抛**：抛出被当作「保持打开」的信号，错误对象经 `console.error` 打印后就此结束，不会进入应用的错误处理，`open()` 的 Promise 也不会被拒绝。给用户的失败提示要在回调里自己做。回调不接收参数，组件 `confirm` 事件带的参数也不会进入 `open()` 的结果（恒为 `'confirm'`）；二次封装组件要把数据交还给调用方时，发 `close` 事件并带上数据。
- **`props` 里的事件监听照常生效**：`useOverlay` 自己要监听 `confirm`、`cancel`、`close`、`closed`、`update:modelValue`、`update:open`，写在 `props` 或 `open(props)` 里的同名监听（`onConfirm`、`onCancel` 等）不会被覆盖，每次事件先调用你传的，再执行内部的关闭逻辑。`props` 里的 `onConfirm` 只是事件监听，没有 loading 与自动关闭；要这两样时用 `options.onConfirm`。被接管的只有 `modelValue` 与 `open` 两个值。
- **`beforeClose` 对「取消」同样生效**：`props` 里传了 `beforeClose` 时，`useOverlay` 会包一层再交给组件。组件发出 `cancel` 后紧接着调用 `beforeClose`（`RebornDialog` 的取消按钮就是这个顺序），放行才关闭，`open()` 解析为 `'cancel'`；不放行则保持打开。右上角关闭、Esc、点击遮罩经它放行后解析为 `undefined`。放行的判定跟随组件自己的约定：`RebornDialog` 调用 `done()` 即放行，`RebornDrawer` 是 `done(false)` 放行、`done()` / `done(true)` 不关闭。自己封装的组件如果发出 `cancel` 后没有紧接着调用 `beforeClose`，会在下一个微任务里直接关闭并解析为 `'cancel'`。没传 `beforeClose` 时，发出 `cancel` 即关闭。
- **loading 注入到确认按钮配置**：字符串规整为 `{ label, loading }`，对象补上 `loading`，`props` 里没有传 `confirmBtn` 时注入 `{ loading }`，按钮文案等其余配置由组件默认值补齐（`RebornDialog` 显示「确认」）。`confirmBtn: false` 原样透传，按钮隐藏，也就没有 loading 可显示。
- **关闭会播放离场动画**：关闭时先把 `modelValue` 置为 `false`、立即解析 Promise，组件留在宿主里播放离场过渡，发出 `closed` 后才移出；组件不发 `closed`（多数二次封装组件没有转发它）时，最多等 1 秒再加上组件的 `closeDelay` 由定时器移出。离场期间再次 `open()` 会直接切回打开状态，组件不重建。
- **随创建者作用域注销**：`RebornDialogDemo` 这类在 `setup` 里一次创建多个实例的页面，离开时实例全部注销，不会在登记表里越积越多，打开中的弹窗也不会留在下一个页面上。注销走 `unmount()`，所以没有离场动画。实例要交给其他组件长期使用时传 `persistent: true` 退出自动注销，并自己负责 `unmount()`；`useOverlay()` 与 `create()` 都在组件和 `effectScope` 之外调用时，实例本来就不会自动注销，同样要自己 `unmount()`。
- **没有放置宿主时退回独立应用**：未放 `RebornOverlayHost` 时，首次 `open()` 会在 `body` 下创建一个独立的 Vue 应用承载宿主，所有浮层共用它，`useId()` 带独立前缀 `rb-overlay-N`，不会与主应用或彼此撞号。这个应用会复制首个调用方所在应用的错误处理、全局属性、全局组件与指令、应用级 `provide`，但拿不到组件层级的 `provide`（例如 `UApp` 提供的配置），所以仍推荐放置宿主。之后宿主挂载时，独立应用会被销毁，浮层改由宿主渲染。
- **`patch()` 不重建组件**：浮层显示期间 `patch()` 只更新 props，输入中的表单、滚动位置和焦点都保留。浮层由打开变为关闭时基础 props 还原为初始值，打开期间 `patch()` 的修改不会保留到下一次打开。浮层关闭着时调用 `patch()` 则是预设下一次打开的内容，中间多余的 `close()` 不会把它清掉，它会保留到下一次打开后的那次关闭。
- **服务端不登记**：服务端调用 `create()` 返回空实例，实例的 `open()` 直接以 `undefined` 解析，`close()` / `patch()` 什么也不做，不会在服务端进程里跨请求积累记录。`defaultOpen` 在服务端同样不生效，浮层只在客户端出现。
