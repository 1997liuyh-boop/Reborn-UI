---
title: defineShortcuts
description: 注册全局键盘快捷键，支持组合键、链式快捷键、输入框焦点控制和布局无关模式。
category: 交互
navigation:
  badges:
    - label: Web
      color: info
---

`defineShortcuts` 在 `window` 上注册一个 `keydown` 监听，把一组「快捷键 → 回调」配置映射成按键处理。适合命令面板、上下文菜单、编辑器工具栏、页面级热键等场景。

配置在第一次按键时解析成内部的快捷键表，之后只在配置本身变化时重新解析。每次按键先看最近两次按键能否拼成链式快捷键（按着 `Ctrl` / `Meta` / `Alt` 的按键不参与），再按「按键 + 修饰键」匹配组合键；命中后根据当时的焦点决定是否执行（默认输入框聚焦时不执行），执行前调用 `event.preventDefault()`。焦点通过 `@vueuse/core` 的 `useActiveElement` 跟踪。

相比自己写 `keydown` 监听，它替你处理了三件容易漏掉的事：macOS 的 `⌘` 与其他平台的 `Ctrl` 互换、打字时不误触发、组件卸载时移除监听。只有一两个固定按键、又不需要这些处理时，直接用 `useEventListener` 就够了。

同一文件还导出了 `extractShortcuts`，用于从带 `kbds` 字段的菜单数据里直接生成快捷键配置，菜单上展示的按键和实际生效的按键因此只维护一处。

## API

### defineShortcuts

```ts
function defineShortcuts(
  config: MaybeRefOrGetter<ShortcutsConfig>,
  options?: ShortcutsOptions
): () => void
```

返回值是清理函数：`keydown` 监听与内部跟踪焦点用的监听放在同一个作用域里，调用后一起移除。`config` 可以是普通对象、ref 或 getter，后两者内容变化时按新配置匹配。`options` 只在调用时读取一次，之后修改不生效。

### ShortcutsConfig

```ts
interface ShortcutsConfig {
  [key: string]: ShortcutConfig | Handler | false | null | undefined
}

type Handler = (event?: KeyboardEvent) => void
```

键名写法：

- **组合键**：用 `_` 连接修饰键和按键，例如 `meta_k`、`ctrl_shift_f`。修饰键可写 `meta` / `command`、`ctrl`、`shift`、`alt` / `option`。不带修饰键的单个按键（`escape`、`?`）也按这一类处理。
- **链式快捷键**：用 `-` 连接两个按键，表示依次按下，例如 `g-h`。键名里同时含 `_` 时按组合键处理。
- **按键部分写什么**：默认模式下与小写后的 `KeyboardEvent.key` 比对，所以写 `k`、`escape`、`enter`、`arrowup`、`f5`、`?` 这样的名字，大小写不限。空格键写 `space`（如 `meta_space`、链式的 `space-g`）：空格键的 `key` 实际是一个空格字符，解析时会把 `space` 换成它，直接写成 `' '` 也可以。除此之外没有别名，`escape` 不能简写成 `esc`。
- 值为 `false`、`null`、`undefined` 时该项不注册，可用于按条件禁用。

`Handler` 与配置相关的类型都从同一文件导出，需要标注类型时 `import type { Handler, ShortcutsConfig } from '~/composables/defineShortcuts'`。

### ShortcutConfig

```ts
interface ShortcutConfig {
  handler: Handler
  usingInput?: string | boolean
}
```

`usingInput` 控制焦点在输入元素（`input`、`textarea`、`contenteditable` 为 `true` 或 `plaintext-only` 的元素）上时是否生效：

| 取值 | 行为 |
| :--- | :--- |
| `false` / 不传 | 输入元素聚焦时不生效，避免打字时误触发。 |
| `true` | 任何输入元素聚焦时都生效。 |
| `string` | 仅当聚焦元素的 `name` 属性等于该值时生效；焦点不在输入元素上时也不生效。 |

### ShortcutsOptions

```ts
interface ShortcutsOptions {
  chainDelay?: number
  layoutIndependent?: boolean
}
```

| 字段 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `chainDelay` | `800` | 链式快捷键两次按键之间允许的最长间隔，单位 ms；超时未匹配会清空已记录的按键。 |
| `layoutIndependent` | `false` | 为 `true` 时按 `KeyboardEvent.code`（物理键位）匹配，而不是 `KeyboardEvent.key`（输出字符），AZERTY、Dvorak 等布局下按键位置不变。这个模式下键名先换算成 `code`：字母、数字、`f1` 这类功能键按规则换算；`space`、`enter`、`escape`、`tab`、`backspace`、`delete`、四个方向键、`home`、`end`、`pageup`、`pagedown`、`insert`，以及符号 `/`、`\`、`.`、`,`、`;`、`'`、`[`、`]`、`-`、`=` 和反引号按内置对照表换算（符号指的是美式键盘上该符号所在的键位）。对照表之外的键名原样保留：组合键里与 `event.code` 做不区分大小写的比较，所以可以直接写 `numpadenter` 这样的 `code` 名；链式快捷键里则要与 `event.code` 的大小写完全一致。 |

### extractShortcuts

```ts
function extractShortcuts(
  items: ShortcutItem[] | ShortcutItem[][],
  separator?: '_' | '-'
): Record<string, Handler>
```

```ts
interface ShortcutItem {
  kbds?: string[]
  onSelect?: Handler
  onClick?: Handler
  children?: ShortcutItem[] | ShortcutItem[][]
  items?: ShortcutItem[] | ShortcutItem[][]
}
```

它递归遍历 `items`、`children` 和嵌套的 `items`，把同时具有 `kbds` 与回调的项登记为快捷键：键名是 `kbds` 用 `separator`（默认 `'_'`）拼接的结果，回调优先取 `onSelect`，没有时取 `onClick`。多个菜单项的 `kbds` 相同时，后遍历到的覆盖先遍历到的。

`ShortcutItem` 也是导出的类型，可以用来约束自己的菜单数据；菜单项上的其他字段（`label`、`icon` 等）不会被读取。函数返回的是调用那一刻的快照，不会跟随菜单数据变化。

## 使用示例

### 定义页面快捷键

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { defineShortcuts } from '~/composables/defineShortcuts'

/** 命令面板是否打开 */
const paletteOpen = shallowRef(false)

defineShortcuts({
  // macOS 上是 ⌘K，其他平台自动换成 Ctrl+K
  meta_k: () => {
    paletteOpen.value = true
  },
  // 输入框聚焦时也要能关闭
  escape: {
    handler: () => {
      paletteOpen.value = false
    },
    usingInput: true,
  },
  // 依次按 g、h
  'g-h': () => navigateTo('/'),
})
</script>
```

### 从菜单数据提取快捷键

```vue
<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { defineShortcuts, extractShortcuts } from '~/composables/defineShortcuts'

/** 当前是否有选中的行；没有选中时「删除」不可用 */
const hasSelection = shallowRef(false)

function copy() {
  // 复制选中内容
}

function remove() {
  // 删除选中行
}

const items = computed(() => [
  { label: '复制', kbds: ['meta', 'c'], onSelect: copy },
  // 没有 onSelect 的项不会登记为快捷键
  { label: '删除', kbds: ['shift', 'backspace'], onSelect: hasSelection.value ? remove : undefined },
])

// 传 getter：菜单数据变化后按新的结果匹配。有选中行时得到 { meta_c: copy, shift_backspace: remove }
defineShortcuts(() => extractShortcuts(items.value))
</script>
```

菜单数据固定不变时可以直接写 `defineShortcuts(extractShortcuts(items))`。

### 在组件之外注册与清理

```ts
import { defineShortcuts } from '~/composables/defineShortcuts'

function saveDraft() {
  // 保存草稿
}

// 组件之外没有会自动销毁的作用域：保存返回的清理函数
const stopShortcuts = defineShortcuts({
  meta_s: saveDraft,
  // 空格键写 space
  shift_space: saveDraft,
})

// 不再需要时调用，keydown 监听与内部的焦点跟踪一起移除
function disposeShortcuts() {
  stopShortcuts()
}
```

## 使用说明

- **监听是全局的，清理有两条途径**：监听挂在 `window` 上，一共三个：`keydown`，以及内部跟踪焦点用的 `focus` / `blur`。它们放在函数自己建的一个作用域里。在组件 `setup` 或 `effectScope` 里调用时，这个作用域是调用方作用域的子作用域，组件卸载或外层作用域停止时自动清理，不需要处理返回值。在作用域之外调用时没有东西会替你清理，要保存返回的清理函数，不再需要时调用，三个监听一起移除。
- **同时安装了 `@nuxt/ui` 时要显式 import**：`@nuxt/ui` 也提供名为 `defineShortcuts`、`extractShortcuts` 的自动导入，默认优先级与本地文件相同，哪一个生效取决于导入列表的先后顺序。本文档站在 `nuxt.config.ts` 里给本地 composable 抬高了优先级，业务项目没有这段配置，从 `~/composables/defineShortcuts` 显式 import 可以确定用的是这一份。
- **服务端不注册任何东西**：没有 `window` 时不添加监听，配置解析和平台判断都推迟到第一次按键，服务端渲染阶段调用是安全的。
- **命中即阻止默认行为**：匹配到且处于启用状态的快捷键会调用 `event.preventDefault()`，例如 `meta_s` 会拦下浏览器的保存页面。
- **跨平台修饰键**：非 macOS / iOS 平台上，配置里有 `meta`（或 `command`）而没有 `ctrl` 的项会改按 `Ctrl` 匹配。
- **Shift 的匹配规则**：字母键、四个方向键（`arrowup` / `arrowdown` / `arrowleft` / `arrowright`）、`tab`、`escape`、`enter`、`backspace`，以及配置里写了 `shift` 或按下了 `Meta` / `Ctrl` 的情况，`Shift` 状态必须与配置一致；其他按键忽略 `Shift`，例如需要 `Shift` 才能输入的 `?` 直接写成 `'?'` 即可。
- **链式快捷键只看最近两次按键**：没有按着 `Ctrl` / `Meta` / `Alt` 的每次按键都会记入序列，单独按下的 `Shift` 也算一次，因此 `g` 和 `h` 之间按了别的键（包括中途才按下 `Shift`）就不会命中。默认模式下键名与按键都转成小写再比对，开着大写锁定、或从头按住 `Shift` 输入时 `g-h` 同样命中。
- **按着 `Ctrl` / `Meta` / `Alt` 的按键不参与链式匹配**：这类按键不进序列，还会清空已经按了一半的序列。所以按住 `Ctrl` 先后按 `g`、`h` 不会命中 `g-h`，浏览器的 `Ctrl+H` 不受影响；按了 `g` 之后插入一次 `Ctrl+C`，再按 `h` 也不会命中。
- **链式快捷键的首键不要同时注册成单键快捷键**：同时配置 `g` 和 `g-h` 时，按下 `g` 会立即执行 `g` 的回调并清空按键序列，接着按 `h` 时序列里只剩一个键，`g-h` 不会触发。解析配置时（注册后的第一次按键）遇到这种组合会在控制台输出 `[Shortcut] 链式快捷键 g-h 不会触发：首键 g 已注册为单键快捷键`，只是提示，行为不变。
- **键名格式错误只告警**：以 `-` 或 `_` 开头、结尾等不合法的键名会在控制台输出 `[Shortcut] 无效的快捷键`（`console.warn`），不会抛错。解析是惰性的，告警要到注册之后的第一次按键才出现，而不是调用 `defineShortcuts` 的那一刻；配置只在自身变化时重新解析，同一份配置只告警一次。键名格式合法但按键名写错（例如把 `escape` 写成 `esc`）不会有任何告警，只是不触发。
- **焦点只在按键时读取**：配置解析与焦点无关，页面上焦点切换不会让整张快捷键表重新解析；是否因为输入框聚焦而禁用，在每次按键时按当时的焦点判断。
