---
title: useClipboardFeedback
description: 复制文本并给出两个会在 2 秒后自动复位的状态（已复制 / 复制失败），用来在按钮旁就地显示结果；HTTP 访问时退回选区复制。
category: 交互
navigation:
  badges:
    - label: Web
      color: info
---

`useClipboardFeedback` 把「写入剪贴板」和「在按钮旁显示结果」放在一起：调用返回的 `copy(text)`，成功时 `copied` 变为 `true`，失败时 `copyError` 变为 `true`，2 秒后两者自动回到 `false`。模板里用这两个状态切换图标或显示一句提示即可，不需要自己管定时器。

写入由 `~/lib/writeClipboardText` 完成：先尝试 `navigator.clipboard.writeText()`；这个接口不存在（`http://` 访问的非安全上下文）或被浏览器拒绝时，退回到创建临时 `textarea`、选中后执行 `document.execCommand('copy')`。所以它在内网 HTTP 部署下也能复制。

适合用它的场景是反馈要显示在触发按钮附近：复制按钮在抽屉、弹窗里时，全局 Toast 可能被遮住或离操作位置太远。文档站的代码块复制按钮和 AI 助手消息的复制按钮用的就是它。只需要写入、不需要状态时，直接调用 `writeClipboardText(text)`。

## API

```ts
function useClipboardFeedback(): {
  copy: (text: string) => Promise<boolean>
  copied: ShallowRef<boolean>
  copyError: ShallowRef<boolean>
}
```

| 成员 | 说明 |
| :--- | :--- |
| `copy` | 把 `text` 写入剪贴板并更新两个状态。返回的 Promise 在写入结束、状态更新之后解析为是否写入成功；写入失败解析为 `false` 并体现在 `copyError` 上，不会让 Promise 被拒绝。 |
| `copied` | 最近一次复制成功后为 `true`，2 秒后回到 `false`。 |
| `copyError` | 最近一次复制失败后为 `true`，2 秒后回到 `false`。 |

每次调用 `useClipboardFeedback()` 得到一组独立的状态。页面上有多个复制按钮、又希望各自显示反馈时，每个按钮（或每个按钮所在的组件）各调用一次。

它依赖的写入函数可以单独使用：

```ts
// ~/lib/writeClipboardText
function writeClipboardText(text: string): Promise<boolean>
```

解析为是否写入成功；没有 `document` 的环境（服务端）直接解析为 `false`。

## 使用示例

### 复制按钮旁显示结果

```vue
<script setup lang="ts">
import { useClipboardFeedback } from '~/composables/useClipboardFeedback'

interface Props {
  /** 要复制的文本 */
  text: string
}

defineProps<Props>()

const { copy, copied, copyError } = useClipboardFeedback()
</script>

<template>
  <span>
    <button type="button" @click="copy(text)">
      {{ copied ? '已复制' : '复制' }}
    </button>
    <!-- role="status" 让读屏软件播报结果；2 秒后两个状态自动复位，这句提示随之消失 -->
    <span v-if="copied || copyError" role="status">
      {{ copied ? '已复制' : '复制失败，请选取文本手动复制' }}
    </span>
  </span>
</template>
```

### 复制完成后按结果继续处理

```vue
<script setup lang="ts">
import { useClipboardFeedback } from '~/composables/useClipboardFeedback'

interface Props {
  /** 分享链接 */
  link: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  /** 链接复制成功后触发 */
  copied: []
}>()

const { copy, copied, copyError } = useClipboardFeedback()

async function share() {
  // copy 解析为是否写入成功；copied / copyError 只管模板里的反馈
  const ok = await copy(props.link)
  if (ok) emit('copied')
}
</script>

<template>
  <button type="button" @click="share">
    {{ copyError ? '复制失败' : copied ? '链接已复制' : '复制链接' }}
  </button>
</template>
```

## 使用说明

- **在组件 `setup` 或 `effectScope` 里调用**：函数用 `onScopeDispose` 在作用域销毁时清掉复位定时器。在作用域之外调用时 Vue 会在开发环境输出告警，功能照常，只是定时器不会被提前清理（它最多再运行 2 秒）。
- **`copy` 要在用户操作的回调里调用**：浏览器只允许在点击、按键这类用户手势中写剪贴板。放在 `setup` 顶层、定时器或请求返回之后调用，两条写入路径都可能被浏览器拒绝，结果是 `copyError` 变为 `true`。
- **状态固定 2 秒后复位**：时长写在函数里，没有参数可调。再次调用 `copy` 会重新计时：上一次的复位定时器在本次写入完成之后才被清掉、随即建立新的，所以连续复制时，后一次的反馈不会被前一次的定时器提前收掉。
- **按结果分支用 `copy` 的返回值**：`await copy(text)` 得到的布尔值就是这一次的写入结果。`copied` / `copyError` 是给模板显示用的，2 秒后会复位，隔了别的异步操作再读它们可能已经变回 `false`。
- **回退复制会短暂移动焦点和选区**：退回 `execCommand` 时，函数把临时 `textarea` 插到当前焦点所在的对话框（`[role="dialog"]` 或 `<dialog>`）里，没有对话框时插到 `body`；复制后移除节点，并把焦点和原来的文字选区恢复。临时节点留在对话框内，是为了不被对话框的焦点限制把焦点抢走而复制到空内容。
- **临时节点靠 Tailwind 类名隐藏**：`textarea` 的类名是 `fixed top-0 left-0 -z-50 opacity-0`。它在同一个同步任务里就被移除，项目里没有 Tailwind 时也不会显示出来。
- **服务端不执行写入**：`writeClipboardText` 在没有 `document` 时直接返回 `false`；`copy` 本身只应在客户端的交互回调里调用。
