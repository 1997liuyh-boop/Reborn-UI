---
title: Dialog 对话框
description: 用于模态确认与内容展示的对话框组件，属性对齐 Element Plus Dialog，附 Modal 命令式确认框，仅 web 端。
category: 反馈
platform: web
---

::ComponentViewer{demoFile="RebornDialogDemo.vue" config="RebornDialogConfig" componentId="reborn-dialog" :componentFiles='["RebornDialog.vue", "reborn-dialog.config.ts", "index.ts"]'}

#api

::warning
**本组件仅 Web 端提供**，UniApp 端没有对应实现（`packages/uniapp-project` 下无 `reborn-dialog` 目录），因此下方 API 无需区分平台。UniApp 端的模态确认请改用 `RebornPopup` 自行组合，或用 `RebornActionSheet`；轻量反馈用双端通用的 `RebornToast`。
::

::

## 简介

Dialog 是居中弹出的模态面板，由标题区、正文区和按钮区三段组成。属性命名对齐 Element Plus Dialog（`closeOnClickModal`、`alignCenter`、`beforeClose` 等），迁移时基本不用改名；另外扩展了 `describe` 描述行、`scrollable` 正文滚动和 `cancelBtn` / `confirmBtn` 按钮配置。

显隐有两种控制方式：绑定 `v-model` 受控，或者不绑定、把触发按钮放进 `trigger` 插槽由组件自管理，两者可以同时使用。确认按钮只抛出 `confirm` 事件、不会自动关闭，所以"提交成功后再关"的流程不需要额外拦截；取消按钮、右上角关闭、点击遮罩和 `Esc` 则统一走关闭流程，并都经过 `beforeClose`。

除组件用法外，`index.ts` 还导出了 `Modal` 命令式确认框（`Modal.primary` / `info` / `success` / `warning` / `error` / `confirm`），不需要在模板里预先占位，适合在请求回调、路由守卫这类逻辑里直接弹出。

### 何时使用

- 删除、覆盖、提交这类需要用户明确确认的操作：用 `Modal.confirm`，一行调用即可，`onBeforeOk` 能挂异步校验。
- 在当前页完成一小段表单填写或信息查看，不想跳转页面：组件式 Dialog，正文放表单，`confirmBtn` 传对象控制 loading。
- 长篇协议、更新日志等内容较多的阅读场景：开启 `scrollable`，页头页脚固定，只滚正文。
- 需要在任意逻辑里唤起、并等待用户操作结果的二次封装弹窗：配合 `useOverlay` 创建实例后 `await open()`。

### 何时不使用

- 侧边抽屉或底部面板：Web 用 `reborn-drawer` 按方位贴边滑入；UniApp 用 `reborn-popup`。
- 只需告知结果、不需要用户操作的轻提示：用 `reborn-toast`，它会自动消失，不打断流程。
- 跟随某个按钮的轻量二次确认：用 `reborn-popconfirm`，气泡就近展示，不遮挡整页。

## 用法

### 命令式调用：Modal 类型方法

`Modal.primary` / `info` / `success` / `warning` / `error` / `confirm` 按类型带出对应图标并直接打开确认框，默认宽 420、垂直居中、不显示右上角关闭按钮。`confirm` 类型默认带取消按钮，其余类型传了 `cancelText` 才会出现取消按钮。`onBeforeOk` 返回 `false` 可阻断确定，或通过 `done(true)` 异步关闭；`onOk` / `onCancel` 返回 Promise 时 resolve 才关闭。`Modal.destroyAll()` 一次销毁所有存活的确认框。

```ts
import { Modal } from "~/components/reborn/ui/reborn-dialog";

Modal.confirm({
  title: "确认删除该分支？",
  content: "删除后分支上的未合并提交将无法恢复，此操作不可撤销。",
  okText: "删除",
  onBeforeOk: (done) => {
    // 确定按钮在 done 调用前保持 loading
    setTimeout(() => done(true), 2000);
  },
});

// 路由切换时统一清理
Modal.destroyAll();
```

### 布局：顶部落位、垂直居中与头尾居中

默认在视口水平垂直居中，设置 `:align-center="false"` 后可用 `top`（默认 `15vh`）指定顶部距离；`center` 让标题区与按钮区的内容居中排列，关闭按钮改为绝对定位留在右上角。`width` 传数字按 px 处理，也可传任意 CSS 宽度。

```vue
<template>
  <RebornDialog v-model="open" title="布局演示" describe="头尾居中，宽度 360px。" align-center center :width="360"
    confirm-btn="知道了" :cancel-btn="false">
    <p>正文内容</p>
  </RebornDialog>
</template>
```

### 过渡动画预设

`transition` 内置四种预设：`scale` 缩放（默认）、`slide` 自上方滑入、`fade` 淡入淡出、`bounce` 弹跳（入场走关键帧，离场是普通缩放淡出）。传其他字符串会当作 RebornTransition 的过渡名，传对象则作为过渡属性透传。

```vue
<template>
  <RebornDialog v-model="open" title="过渡动画演示" transition="slide" align-center>
    <p>关闭时同样带对应的离场动画。</p>
  </RebornDialog>
</template>
```

### 嵌套弹窗

内层 Dialog 可以直接写在外层的插槽里（示例写在外层的 `footer` 插槽）。各层默认 `zIndex` 都是 2400，上下顺序靠 Teleport 挂载先后决定，内层后挂载所以在上面；滚动锁按引用计数管理，内层关闭时不会提前解除外层的锁。

```vue
<template>
  <RebornDialog v-model="outerOpen" title="第一层对话框">
    <template #trigger>
      <RebornButton label="开启嵌套流程" />
    </template>
    <p>第一层业务内容</p>
    <template #footer>
      <RebornDialog v-model="innerOpen" title="第二层确认">
        <template #trigger>
          <RebornButton label="下一步" color="primary" />
        </template>
        <p>此操作不可撤销。</p>
        <template #footer>
          <RebornButton label="我已确认" color="primary" @click="innerOpen = false; outerOpen = false" />
        </template>
      </RebornDialog>
    </template>
  </RebornDialog>
</template>
```

### 长内容：scrollable 正文滚动

开启 `scrollable` 后正文区交给浮层滚动条（`RebornScrollbar`）滚动，内容超出时只滚正文，标题区和按钮区保持在面板内。滚动条悬浮在面板右侧留白里，不占正文宽度，只在悬停正文或滚动时淡入、停止后隐藏，不会像原生滚动条那样在 Windows 上常驻。未开启时组件会拦截根节点上的滚轮事件，内容过长会被面板截断，所以长文本务必开启此项。

```vue
<template>
  <RebornDialog title="用户服务协议" describe="更新日期：2026年3月" scrollable>
    <template #trigger>
      <RebornButton label="阅读协议详情" />
    </template>
    <div class="whitespace-pre-wrap">{{ longContent }}</div>
  </RebornDialog>
</template>
```

### 异步确认：按钮 loading

`confirmBtn` / `cancelBtn` 除字符串外还能传 `ButtonProps` 对象（传 `false` 隐藏）。因为确认按钮不会自动关闭，可以在 `confirm` 回调里发请求，期间把 `loading` 置真、隐藏取消按钮，完成后再把 `v-model` 置为 `false`。

```vue
<script setup lang="ts">
import { ref } from "vue";

const open = ref(false);
const saving = ref(false);

function handleConfirm() {
  saving.value = true;
  setTimeout(() => {
    saving.value = false;
    open.value = false;
  }, 2000);
}
</script>

<template>
  <RebornDialog v-model="open" title="同步云端设置" :confirm-btn="{ label: '立即同步', loading: saving }"
    :cancel-btn="saving ? false : '稍后再说'" @confirm="handleConfirm">
    <p>系统检测到 3 项配置需要合并同步。</p>
  </RebornDialog>
</template>
```

### 拖拽与 ui 样式定制

`draggable` 后按住标题区即可平移面板（标题区里的按钮、输入框不触发拖拽，全屏时无效），默认拖动范围限制在可视区内，开启 `overflow` 后可以拖出屏幕；每次重新打开都会复位，也可调用 expose 的 `resetPosition()`。`ui` 按结构键覆盖各节点类名，键位见「自定义样式（ui）」。

```vue
<template>
  <RebornDialog title="自由拖拽" describe="按住标题区域即可平移。" draggable />

  <RebornDialog :show-close="false" title="精简模式" :ui="{
    panel: 'max-w-[360px] rounded-3xl',
    body: 'text-center pt-2 pb-6',
    footer: 'justify-center pb-6',
  }">
    <p>您的设置已即时生效。</p>
  </RebornDialog>
</template>
```

### 服务式调用：延迟、全屏与关闭图标

通过 `useOverlay().create(RebornDialog, { props })` 创建实例，之后在任意逻辑里 `await instance.open()`，不需要在模板里占位。示例同时演示了三个属性：`openDelay` / `closeDelay` 推迟开关动作（单位 ms），`fullscreen` 铺满视口并去掉圆角，`closeIcon` 替换右上角图标。

```ts
import { useOverlay } from "~/composables/useOverlay";
import RebornDialog from "~/components/reborn/ui/reborn-dialog/RebornDialog.vue";

const overlay = useOverlay();
const delayedDialog = overlay.create(RebornDialog, {
  props: {
    title: "延迟效果演示",
    describe: "此对话框有 500ms 的打开和关闭延迟",
    openDelay: 500,
    closeDelay: 500,
  },
});

await delayedDialog.open();
```

## API

### Props

属性命名与 Element Plus Dialog 对齐，另保留 `describe` / `scrollable` / `cancelBtn` / `confirmBtn` 等扩展属性。

| 属性名                    | 类型                                       | 默认值       | 描述                                                                                                                                         |
| :------------------------ | :----------------------------------------- | :----------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `model-value` / `v-model` | `boolean`                                  | `undefined`  | 是否显示 Dialog；未绑定时组件内部自管理（trigger 插槽点击即可打开）。                                                                        |
| `title`                   | `string`                                   | `''`         | 标题，也可通过 `header` 具名插槽传入。                                                                                                       |
| `describe`                | `string`                                   | `''`         | 标题下方的描述文字，与标题间隔 8px。                                                                                                         |
| `description`             | `string`                                   | `''`         | `describe` 的旧属性名，保留兼容；两者同传时 `describe` 优先。                                                                                |
| `width`                   | `string \| number`                         | `''`         | 对话框宽度，数字按 `px` 处理；不传时走主题默认宽度（最大 560px）。                                                                           |
| `fullscreen`              | `boolean`                                  | `false`      | 是否全屏展示；开启后 `width`、`top`、拖拽均不生效。                                                                                          |
| `top`                     | `string`                                   | `'15vh'`     | 非居中形态下距视口顶部的距离（`margin-top` 语义）；`alignCenter` 或 `fullscreen` 时忽略。                                                    |
| `modal`                   | `boolean`                                  | `true`       | 是否需要遮罩层；`false` 时遮罩变为透明，仍拦截点击。                                                                                         |
| `modal-penetrable`        | `boolean`                                  | `false`      | 是否允许穿透遮罩层与背后页面交互；`modal` 必须为 `false` 才生效。                                                                            |
| `append-to-body`          | `boolean`                                  | `false`      | 是否插入至 body（本实现默认已挂载 body，该属性用于强制指回 body）。                                                                          |
| `append-to`               | `string \| HTMLElement`                    | `'body'`     | 挂载到哪个 DOM 元素，打开时解析，找不到目标或选择器非法时回退 body；`append-to-body` 为真时以后者为准。                                      |
| `lock-scroll`             | `boolean`                                  | `true`       | 出现时是否锁定 body 滚动；多个 Dialog 共享引用计数，最后一个关闭 200ms 后才解锁。                                                            |
| `open-delay`              | `number`                                   | `0`          | 打开延时，单位毫秒。                                                                                                                         |
| `close-delay`             | `number`                                   | `0`          | 关闭延时，单位毫秒。                                                                                                                         |
| `close-on-click-modal`    | `boolean`                                  | `true`       | 是否可以通过点击遮罩（含面板外空白处）关闭。                                                                                                 |
| `close-on-press-escape`   | `boolean`                                  | `true`       | 是否可以通过按下 `Esc` 关闭。                                                                                                                |
| `show-close`              | `boolean`                                  | `true`       | 是否显示右上角关闭按钮；关闭按钮位于标题区内，没有标题区时不渲染。                                                                           |
| `before-close`            | `(done: () => void) => void`               | `undefined`  | 关闭前拦截：回调内执行 `done()` 才真正关闭，覆盖关闭按钮、取消、遮罩、`Esc` 与 expose 的 `close()`。                                         |
| `draggable`               | `boolean`                                  | `false`      | 是否启用拖拽（按住头部平移，全屏模式下无效）。                                                                                               |
| `overflow`                | `boolean`                                  | `false`      | 拖动范围是否可以超出可视区；默认拖拽被限制在视口内。                                                                                         |
| `center`                  | `boolean`                                  | `false`      | header 与 footer 内容是否居中排列。                                                                                                          |
| `align-center`            | `boolean`                                  | `true`      | 是否水平垂直居中对话框；`false` 时按 `top` 顶部落位。                                                                                        |
| `destroy-on-close`        | `boolean`                                  | `false`      | 关闭时是否销毁其中的元素；`false` 时首开后 DOM 常驻、复用状态。                                                                              |
| `close-icon`              | `string`                                   | `'lucide:x'` | 自定义关闭按钮图标名。                                                                                                                       |
| `header-aria-level`       | `string`                                   | `'2'`        | 标题的 `aria-level` 属性。                                                                                                                   |
| `transition`              | `DialogTransition`                         | `'scale'`    | 面板过渡动画：`scale` 缩放 / `slide` 滑动 / `fade` 淡入淡出 / `bounce` 弹跳；也接受任意 RebornTransition 过渡名或属性对象（`name` / `duration` 等）。 |
| `scrollable`              | `boolean`                                  | `false`      | 正文区域是否独立滚动（页头页脚固定，扩展属性），滚动条为浮层式、悬停或滚动时显示；关闭时根节点拦截滚轮事件，但放行面板里还能继续滚动的元素。 |
| `cancelBtn`               | `string \| false \| ButtonProps`           | `'取消'`     | 取消按钮配置，传 `false` 时隐藏（扩展属性）；默认 `neutral` + `outlined`。                                                                   |
| `confirmBtn`              | `string \| false \| ButtonProps`           | `'确认'`     | 确认按钮配置，传 `false` 时隐藏（扩展属性）；默认 `filled`。                                                                                 |
| `z-index`                 | `number`                                   | `2400`       | 基础层级，打开时生效；嵌套弹窗或与 Drawer 叠放时自动递增，保证后打开的在上层。                                                               |
| `class`                   | `any`                                      | `-`          | 自定义弹窗面板类名（作用于 `panel` 节点，不是根节点）。                                                                                      |
| `ui`                      | `RebornDialogUi`                           | `{}`         | 细粒度样式覆盖，键位见「自定义样式（ui）」。                                                                                                 |

### Emits

| 事件名              | 回调参数           | 描述                                                              |
| :------------------ | :----------------- | :---------------------------------------------------------------- |
| `update:modelValue` | `(value: boolean)` | 显示状态变更。                                                    |
| `beforeOpen`        | `-`                | 打开动作发生时触发（动画开始前，已计入 `openDelay`）。            |
| `opened`            | `-`                | 打开动画结束时触发。                                              |
| `beforeClose`       | `-`                | 关闭动作发生时触发（动画开始前，已计入 `closeDelay`）。           |
| `closed`            | `-`                | 关闭动画结束时触发。                                              |
| `openAutoFocus`     | `-`                | 打开动画结束、焦点移入面板后触发，与 `opened` 同时发出。          |
| `closeAutoFocus`    | `-`                | 关闭动画结束、焦点归还给打开前的元素后触发，与 `closed` 同时发出。 |
| `confirm`           | `-`                | 点击确认按钮时触发，默认不会自动关闭。                            |
| `cancel`            | `-`                | 点击取消按钮时触发，随后走关闭流程（经过 `before-close`）。       |

### Slots

| 插槽名    | 作用域参数                         | 描述                                                                                                 |
| :-------- | :--------------------------------- | :--------------------------------------------------------------------------------------------------- |
| `default` | `{ open, close }`                  | 对话框的正文内容；不传时不渲染正文区。                                                               |
| `header`  | `{ open, close }`                  | 标题区内容；替换标题与描述，但保留右上角关闭按钮。                                                   |
| `footer`  | `{ open, close, confirm, cancel }` | 底部操作区内容；`confirm` / `cancel` 与默认按钮行为一致（`cancel` 会走关闭流程）。                   |
| `trigger` | `{ open }`                         | 触发器内容，点击即打开 Dialog（扩展插槽）；`open` 是当前是否打开的布尔值，不是打开函数。             |

`header` / `default` / `footer` 作用域里的 `open` 同样是布尔值，`close` 是关闭函数（等同 expose 的 `close`）。

### Expose

| 方法名          | 签名         | 描述                                       |
| :-------------- | :----------- | :----------------------------------------- |
| `open`          | `() => void` | 打开对话框。                               |
| `close`         | `() => void` | 关闭对话框（走 `before-close` 拦截流程）。 |
| `handleClose`   | `() => void` | 同 `close`，对齐 Element Plus 命名。       |
| `resetPosition` | `() => void` | 重置拖拽产生的位置偏移。                   |

### Modal 命令式调用

从 `~/components/reborn/ui/reborn-dialog` 导入 `Modal`，包含 `Modal.primary` / `Modal.info` / `Modal.success` / `Modal.warning` / `Modal.error` / `Modal.confirm` 六个方法。参数为对象，支持除 `cancelBtn` / `confirmBtn` / `beforeClose` 外的全部 Props（驼峰形式），默认值改为 `width: 420`、`alignCenter: true`、`showClose: false`；生命周期事件以 `onBeforeOpen` / `onOpened` / `onBeforeClose` / `onClosed` 传入，另有以下命令式专属项：

| 参数             | 类型                                                                               | 描述                                                                                                |
| :--------------- | :--------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `content`        | `string \| VNode \| () => VNode`                                                   | 内容，渲染在 `describe` 描述位置（标题下方 8px、与标题文字左对齐）；未传时回退 `describe`。         |
| `icon`           | `string`                                                                           | 自定义头部图标名，默认按类型取内置图标。                                                            |
| `okText`         | `string`                                                                           | 确定按钮文案，默认「确定」。                                                                        |
| `cancelText`     | `string`                                                                           | 取消按钮文案；`confirm` 类型默认渲染取消按钮，其余类型传入此项后也会渲染。                          |
| `onBeforeOk`     | `(done: (closed: boolean) => void) => void \| boolean \| Promise<void \| boolean>` | 触发 ok 前的回调：返回 `false` 阻断后续事件；也可用 `done(true)` 异步关闭、`done(false)` 结束加载。 |
| `onBeforeCancel` | `() => boolean`                                                                    | 触发 cancel 前的回调，返回 `false` 阻断后续事件。                                                   |
| `onOk`           | `(close: () => void) => any`                                                       | 点击确定回调，参数为关闭函数；返回 Promise 时 resolve 关闭、reject 不关闭。                         |
| `onCancel`       | `(close: () => void) => any`                                                       | 点击取消回调（遮罩 / `Esc` / 关闭按钮同样进入此流程），Promise 语义同 `onOk`。                      |
| `onLoading`      | `boolean`                                                                          | 是否允许按钮加载中状态：异步回调未落定期间按钮显示 loading，默认开启。                              |

方法返回 `{ close, destroy }` 实例句柄：`close()` 走关闭动画正常关闭，`destroy()` 立即销毁。`Modal.destroyAll()` 可批量销毁所有存活的确认框，常用于路由监听中处理前进/后退无法逐个关闭的问题。

内置类型图标：`info` → `lucide:info`、`success` → `lucide:circle-check`、`warning` → `lucide:circle-alert`、`error` → `lucide:circle-x`、`confirm` → `lucide:circle-help`。

### 自定义样式（ui）

`ui` 按 `reborn-dialog.config.ts` 的 `slots` 覆盖对应节点的类名，共 15 个键：

| 键名            | 描述                                                                                                                                                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`       | 触发器包裹层。**仅填充了 trigger 插槽时渲染**，默认 `inline-flex`，点击它即打开。                                                                                                                                                  |
| `root`          | Teleport 之后的全屏根节点，默认 `fixed inset-0`；层级由 `zIndex` 以内联样式写入。`modalPenetrable` 生效时追加 `pointer-events-none`。                                                                                              |
| `backdrop`      | 遮罩层，默认 `absolute inset-0 bg-black/45`（刻意不做 backdrop-blur——全屏背景模糊在动画期间每帧重算会严重掉帧）；`modal=false` 时转为 `bg-transparent` 的透明拦截层，`modalPenetrable` 生效时不渲染。                            |
| `shell`         | 面板定位壳（静态层，不参与动画），默认 `absolute inset-0 flex justify-center px-4 sm:px-6`：`alignCenter` 时加 `items-center` 垂直居中，否则 `items-start` 并按 `top` 写入顶部内边距；点击面板外空白等同点击遮罩。                |
| `panelWrapper`  | 面板动画包裹层（过渡动画作用在这一层），默认 `flex w-full justify-center pointer-events-none`：只有面板大小，避免整屏尺寸图层参与缩放导致每帧重栅格化。                                                                          |
| `panel`         | 弹窗面板本体。默认 `pointer-events-auto relative flex w-full max-w-[560px] flex-col gap-[20px] overflow-hidden rounded-lg border bg-white p-5 shadow-…`；`fullscreen` 时改为 `h-full`、去掉最大宽度与圆角。`width` prop 与 `class` prop 也作用于该节点。 |
| `header`        | 头部条（无分隔线），默认 `flex items-start justify-between gap-4`，拖拽手柄绑定在它身上。**仅传了 `title` / `describe` 或填充 `header` 插槽时渲染**；`center` 时追加 `justify-center px-[26px]`。                                 |
| `headerContent` | 头部左侧的文字区容器，默认 `flex min-w-0 flex-1 flex-col gap-[8px]`（标题与描述间隔 8px）；它在 `header` 插槽外层，填充插槽后依然生效。                                                                                          |
| `title`         | 标题节点（`role="heading"`，层级由 `header-aria-level` 指定），默认 `text-lg font-medium text-gray-10`。**仅在传了 `title` 且未填充 `header` 插槽时渲染**。                                                                       |
| `description`   | 描述 `<p>`，默认 `text-base text-gray-8`。**仅在传了 `describe`（或 `description`）且未填充 `header` 插槽时渲染**。                                                                                                               |
| `close`         | 右上角关闭图标，默认 `size-[18px] shrink-0 cursor-pointer text-gray-5`。**仅 `show-close` 为真且标题区渲染时出现**，图标名走 `close-icon` prop；`center` 时改为 `absolute top-5 right-5`。                              |
| `body`          | 内容区，承载 `default` 插槽，默认无类名（`overflow-visible`）；`scrollable` 时改为 `flex min-h-0 flex-col overflow-visible`，滚动交给内部的浮层滚动条。**未传 default 插槽时不渲染**。 |
| `scrollbar`     | 浮层滚动条根节点（`RebornScrollbar`）。**仅 `scrollable` 时渲染**，默认 `-mr-[16px] flex min-h-0 flex-1 flex-col`：向右伸进面板内边距，让滚动条落在留白里；面板右内边距小于 16px 时需同步调整这里与 `scrollbarWrap`。 |
| `scrollbarWrap` | 浮层滚动条内部的滚动层（`wrap-class`）。**仅 `scrollable` 时渲染**，默认 `h-auto min-h-0 flex-1 pr-[16px]`，右内边距补回 `scrollbar` 伸出的 16px，正文宽度不变。 |
| `footer`        | 底部条（无分隔线），默认 `flex items-center justify-end gap-2`，按钮靠右、间隔 8px。**仅底部有内容时渲染**（填充了 `footer` 插槽或至少启用了一个默认按钮）；`center` 时按钮居中。                                                           |

```vue
<template>
  <RebornDialog
    v-model="open"
    title="删除确认"
    describe="该操作不可撤销"
    :width="420"
    align-center
    :ui="{
      backdrop: 'bg-black/60',
      panel: 'rounded-2xl',
      title: 'text-base font-bold',
      footer: 'justify-between',
    }"
  />
</template>
```

## 注意事项

- **`trigger` 插槽与 `v-model` 可以同时参与打开 Dialog，不会互斥**；未绑定 `v-model` 时组件内部自管理显隐。
- **确认按钮不会自动关闭**。点击确认只触发 `confirm`，需要自己把 `v-model` 置为 `false`；点击取消会先触发 `cancel`，再执行关闭流程。
- **直接改 `v-model` 不经过 `before-close`**。拦截只作用于关闭按钮、取消按钮、遮罩、`Esc` 和 expose 的 `close()` / `handleClose()`。
- **没有标题区就没有关闭按钮**。关闭图标放在头部条里，既没传 `title` / `describe` 也没填 `header` 插槽时，`show-close` 为真也不会显示，此时应保证按钮区或遮罩能关闭。
- **嵌套时 `Esc` 只关闭最上层**。Dialog 与 Drawer 共用一个弹层栈，按一次 `Esc` 只有最后打开的那一层响应；最上层设了 `close-on-press-escape="false"` 时，这次 `Esc` 不会落到下面一层。
- **`z-index` 是基础层级，嵌套时自动递增**。打开时从弹层栈分配实际层级：不低于 `z-index`，且比栈里已打开的弹层高 2，所以内层 Dialog、Dialog 里打开的 Drawer 都会盖在外层之上；打开期间修改 `z-index` 要到下次打开才生效。
- **长内容必须开 `scrollable`**。未开启时根节点会 `preventDefault` 滚轮事件（`modalPenetrable` 生效时除外），面板本身 `overflow-hidden`，超长内容既滚不动也看不全。面板里自带滚动的元素（带最大高度的表格、内容超出的 textarea、关闭 portal 的下拉列表）不受影响，能正常滚动；滚到尽头后滚轮仍被拦截，不会带动背后页面。
- **`append-to` 在打开时解析**。目标节点可以晚于 Dialog 渲染（写在模板后面或在 `v-if` 分支里），只要打开时已存在即可；仍找不到或选择器非法时回退到 body。
- **未声明的属性透传到面板**。Dialog 关闭了自动继承，`id`、`style`、`data-*`、`aria-*` 与未声明的事件监听都落在 `panel` 节点上（与 `class` 一致），不是 Teleport 根节点。
- `destroy-on-close=false`（默认）时首开后内容 DOM 常驻，重开即复用；开启后每次关闭都会销毁内容。
- **关闭时一并收起内部浮层**。面板里展开着的下拉类组件（Select、Cascader、DatePicker、TimePicker、TreeSelect、Dropdown）、Popover / Popconfirm / ColorPicker 与 Tooltip 会在弹窗开始关闭的同时收起；内容常驻时它们不会再留在页面上，重开弹窗也是收起状态。
- 打开时焦点移入面板，关闭后归还给打开前的焦点元素（例如 trigger 按钮）。
- **打开期间 Tab 圈在面板内**。在最后一个可聚焦元素上按 Tab 回到第一个，Shift + Tab 反向；面板里没有可聚焦元素时焦点留在面板上。只有弹层栈最上面那一层接管，嵌套时下层不抢焦点；`modal=false` 且 `modal-penetrable` 为真时背后页面本就可以操作，不圈。焦点在正文里传送到 body 的下拉、气泡卡片里时也不接管，从那里按 Tab 仍可能走到页面上。默认的关闭图标不是按钮，不在 Tab 顺序里，键盘关闭用 `Esc`。
