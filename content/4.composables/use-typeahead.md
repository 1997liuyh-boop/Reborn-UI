---
title: useTypeahead
description: 键入定位：在列表上直接打字，跳到以所打内容开头的那一项，连按同一个字符在匹配项之间轮换，行为同原生 select。
category: 列表
navigation:
  badges:
    - label: Web
      color: info
---

`useTypeahead` 给自己封装的列表、菜单、下拉加上「打字就跳过去」的能力：焦点在列表上时按 `b`，高亮项跳到第一个以 b 开头的选项；接着按 `l`，跳到以 bl 开头的选项。原生 `<select>` 和操作系统的文件列表都是这个行为，选项多的时候比按几十次方向键快得多。

它只做匹配，不管高亮怎么显示、列表怎么滚动：你提供各项的文本和当前位置，它在找到匹配项时调用 `onMatch` 把下标交给你。

列表自带搜索框时不需要它，输入的字符应当进搜索框。

## API

```ts
function useTypeahead(options: TypeaheadOptions): {
  onKeydown: (event: KeyboardEvent) => boolean
  type: (char: string) => number
  reset: () => void
}
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `labels` | `() => string[]` | — | 各候选项的文本，顺序即下标。每次按键时调用，返回当前的列表即可。 |
| `onMatch` | `(index: number) => void` | — | 找到匹配项时调用。 |
| `current` | `() => number` | 返回 `-1` | 当前所在的下标，没有时返回 `-1`。 |
| `isDisabled` | `(index: number) => boolean` | — | 该下标的项是否不可选，不可选的会被跳过。 |
| `timeout` | `number` | `500` | 两次按键间隔超过它就重新开始输入，单位毫秒。 |

### 返回值

| 成员 | 说明 |
| :--- | :--- |
| `onKeydown` | 在 `keydown` 处理函数里调用。按下的是可打印字符时并入输入并返回 `true`，否则返回 `false`。 |
| `type` | 直接并入一个字符，返回命中的下标，没有命中返回 `-1`。 |
| `reset` | 清空已输入的内容。列表关闭时调用。 |

## 使用示例

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { useTypeahead } from '~/composables/useTypeahead'

interface Option {
  label: string
  disabled?: boolean
}

interface Props {
  /** 候选项 */
  options: Option[]
}

const props = defineProps<Props>()

/** 当前高亮的下标 */
const active = shallowRef(-1)

const typeahead = useTypeahead({
  labels: () => props.options.map(option => option.label),
  current: () => active.value,
  isDisabled: index => !!props.options[index]?.disabled,
  onMatch: (index) => { active.value = index },
})

function onKeydown(event: KeyboardEvent) {
  // 可打印字符交给键入定位；返回 false 的再按方向键、回车处理
  if (typeahead.onKeydown(event)) return
  if (event.key === 'ArrowDown') active.value = Math.min(active.value + 1, props.options.length - 1)
  else if (event.key === 'ArrowUp') active.value = Math.max(active.value - 1, 0)
}
</script>

<template>
  <ul tabindex="0" role="listbox" @keydown="onKeydown">
    <li
      v-for="(option, index) in options" :key="option.label"
      role="option" :aria-selected="index === active" :class="index === active && 'bg-gray-2'"
    >
      {{ option.label }}
    </li>
  </ul>
</template>
```

## 使用说明

- **按前缀匹配，不分大小写**：比较前会去掉文本首尾的空白并转成小写。它不做拼音匹配，中文选项只能按首字匹配，而首字通常要经输入法输入——见下一条。
- **输入法合成中的按键不处理**：`event.isComposing` 为 `true` 时 `onKeydown` 返回 `false`。带 Ctrl、Meta、Alt 的组合键同样不处理，快捷键不会被当成输入。
- **同一个字符连按是轮换**：连续按 `a` 会在所有以 a 开头的项之间依次跳转，而不是去找以 aa 开头的项。
- **打错一个字不必等超时**：多字符的前缀接不上任何一项时，退回只看最新按下的那个字符重新匹配。
- **单独的空格留给「确认选中」**：没有在输入途中时按空格，`onKeydown` 返回 `false`；已经打了字符之后的空格算作输入的一部分（如 `New York`）。
- **不调用 `preventDefault`**：字母键本身没有需要拦的默认行为。列表里嵌了输入框时，由调用方判断事件来源，输入框里的按键不要交给它。
- **随作用域清理**：在组件 `setup` 或 `effectScope` 内调用时，作用域销毁会取消超时定时器。
