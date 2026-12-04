---
title: copyToClipboard
description: 文档站自用的命令式工具：把文本写入系统剪贴板，按结果弹出 Nuxt UI 的成功或失败 Toast，并返回是否写入成功。不随 CLI 分发。
category: 交互
navigation:
  badges:
    - label: Web
      color: info
---

`copyToClipboard` 是文档站仓库自己的工具函数，源码在 `app/utils/copyToClipboard.ts`。它**不随组件库分发**：`reborn-ui init` 只复制 `app/lib` 与 `app/composables`，不复制 `app/utils`。业务项目想用它，需要自己把这个文件拷过去，并且项目里要装有 Nuxt UI，因为提示是通过 Nuxt UI 的 `useToast()` 弹出的，取不到组件上下文时还会用到 Nuxt 的 `useNuxtApp()`。它依赖的写入函数 `~/lib/writeClipboardText` 在 `app/lib` 下，会随 `init` 复制，不用另外拷。只需要「复制并在按钮旁显示结果」时，用随库分发的 [`useClipboardFeedback`](/composables/use-clipboard-feedback) 更合适。

它用 `writeClipboardText` 写入文本：先尝试 `navigator.clipboard.writeText()`，这个接口不存在（`http://` 访问的非安全上下文）或被浏览器拒绝时，退回到选中临时 `textarea` 后执行 `document.execCommand('copy')`。写入结束后按结果弹出 Toast：成功时标题「已复制」、描述「内容已写入剪贴板。」、颜色 `success`；失败时标题「复制失败」、描述「无法写入剪贴板，请检查浏览器权限或手动复制。」、颜色 `error`。

它是命令式的工具函数，不是组合式函数：不缓存调用结果，每调用一次就写入一次剪贴板，适合放在复制按钮的点击回调里。在文档站里它位于 `app/utils`，由 Nuxt 自动导入。

## API

```ts
function copyToClipboard(text: string): Promise<boolean>
```

返回的 Promise 解析为是否写入成功。写入失败不会让 Promise 被拒绝，而是解析为 `false`；不关心结果时可以不 `await`。

## 使用示例

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { copyToClipboard } from '~/utils/copyToClipboard'

interface Props {
  /** 要复制的安装命令 */
  command: string
}

const props = defineProps<Props>()

/** 是否已经成功复制过，用来切换按钮文案 */
const copied = shallowRef(false)

// 在点击回调里调用；成功或失败的 Toast 由函数自己弹出
async function handleCopy() {
  const ok = await copyToClipboard(props.command)
  if (ok) copied.value = true
}
</script>

<template>
  <button type="button" @click="handleCopy">
    {{ copied ? '已复制' : '复制命令' }}
  </button>
</template>
```

## 使用说明

- **不要在 `setup` 顶层调用**：调用即执行复制，放在 `setup` 顶层会在组件创建时就写一次剪贴板。它不以 `use` 开头，就是为了和「在 `setup` 里调用、随组件清理」的组合式函数区分开。
- **可在 `setup` 之外调用**：点击回调里没有组件实例，直接调用 `useToast()` 会让 Vue 输出 `inject()` 只能在 `setup` 中使用的告警，所以这种情况下它借 Nuxt 应用上下文创建 Toast；在 `setup` 中调用时照常创建，能读到 `UApp` 提供的 Toast 配置。
- **失败会提示并返回 `false`**：两条写入路径都没有成功时（用户拒绝权限、不在用户手势里调用等），弹出失败提示并解析为 `false`，控制台不会出现未捕获的 Promise 拒绝。
- **HTTP 访问时也能复制**：站点用 `http://` 地址访问（常见于内网部署）时没有 `navigator.clipboard`，函数会直接走选区复制这条退路，与 `useClipboardFeedback`、文档站代码块的复制按钮用的是同一个 `writeClipboardText`。退路依赖 `document.execCommand('copy')`，要求调用发生在点击这类用户手势的回调里。
- **提示文案是固定的**：成功与失败的标题、描述都写在函数里，不能通过参数修改。要自己控制提示或复制状态，用 `useClipboardFeedback`，或使用 `@vueuse/core` 的 `useClipboard`（文档站示例区的复制按钮 `DemoActions` 用的是后者）。
- **仅限客户端交互中调用**：服务端没有 `document`，写入直接返回 `false`。取 Toast 的那一步在写入之前执行，没有错误捕获，上面说的「不会被拒绝」只覆盖写入失败；如果取 Toast 本身抛错（`useToast` 或 `useNuxtApp` 不可用），Promise 会被拒绝。
