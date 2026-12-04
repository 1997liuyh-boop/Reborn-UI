---
title: useTriggerKeydown
description: 浮层触发器的按键约定：收起时按 ↓、Enter、空格展开，展开时按 Esc 收起，返回是否接管了这次按键。
category: 浮层
navigation:
  badges:
    - label: Web
      color: info
---

`useTriggerKeydown` 生成一个 `keydown` 处理函数，实现下拉类组件触发器的键盘约定：浮层收起时按 ↓、Enter 或空格展开，展开时按 Esc 收起。选择器、级联、日期选择这类「点一下展开面板」的组件都遵循这一套，键盘用户才不必逐个组件去试。

处理函数返回一个布尔值表示这次按键有没有被它接管。组件通常还有自己的按键（展开后的上下移动、回车确认），写法是先交给它，没接管再走自己的逻辑。

## API

```ts
function useTriggerKeydown(options: TriggerKeydownOptions): (event: KeyboardEvent) => boolean
```

### 参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `isOpen` | `() => boolean` | — | 浮层此刻是否展开。 |
| `open` | `() => void` | — | 展开浮层。 |
| `close` | `() => void` | — | 收起浮层。 |
| `openKeys` | `MaybeRefOrGetter<readonly string[]>` | `['ArrowDown', 'Enter', ' ']` | 收起状态下按哪些键展开，取 `KeyboardEvent.key` 的值。 |
| `closeKeys` | `MaybeRefOrGetter<readonly string[]>` | `['Escape']` | 展开状态下按哪些键收起。 |
| `disabled` | `MaybeRefOrGetter<boolean \| undefined>` | `false` | 为 `true` 时不响应任何按键。 |
| `selfOnly` | `boolean` | `false` | 展开键只认触发器自身发出的按键，后代元素冒泡上来的不算。 |

### 返回值

返回 `keydown` 处理函数。接管了按键时返回 `true`，否则返回 `false`。

## 使用示例

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { useTriggerKeydown } from '~/composables/useTriggerKeydown'

interface Props {
  /** 候选项 */
  options: string[]
  /** 是否禁用 */
  disabled?: boolean
}

const props = defineProps<Props>()

/** 选中的值，双向绑定 */
const value = defineModel<string>()

const isOpen = shallowRef(false)
/** 当前高亮的下标 */
const active = shallowRef(0)

const onTriggerKeydown = useTriggerKeydown({
  isOpen: () => isOpen.value,
  open: () => { isOpen.value = true },
  close: () => { isOpen.value = false },
  disabled: () => props.disabled,
})

function onKeydown(event: KeyboardEvent) {
  // 展开与收起交给约定；没接管的是展开状态下的其它按键
  if (onTriggerKeydown(event) || !isOpen.value) return
  if (event.key === 'ArrowDown') active.value = Math.min(active.value + 1, props.options.length - 1)
  else if (event.key === 'ArrowUp') active.value = Math.max(active.value - 1, 0)
  else if (event.key === 'Enter') {
    value.value = props.options[active.value]
    isOpen.value = false
  }
}
</script>

<template>
  <div tabindex="0" role="combobox" :aria-expanded="isOpen" @keydown="onKeydown">
    {{ value }}
  </div>
</template>
```

## 使用说明

- **接管时已经调用了 `preventDefault`**：空格与方向键的默认行为是滚动页面，Enter 在表单里会触发提交，展开浮层时这些都要拦掉。唯一的例外是用 Tab 收起（`closeKeys` 里加了 `'Tab'`）：Tab 的默认行为是移走焦点，要保留。
- **展开状态下只认收起键**：浮层已经展开时按 ↓ 或 Enter，处理函数返回 `false`，留给组件自己做上下移动与确认。「按 Enter 开合切换」的触发器（如纯菜单按钮）不适合直接用它，展开状态下的 Enter 需要自己处理。
- **触发器里嵌了输入框时用 `selfOnly`**：可搜索的选择器把输入框放在触发器内部，输入框里的空格和回车是在打字。`selfOnly` 让展开键只认 `event.target === event.currentTarget` 的按键；收起键不受它限制，在输入框里按 Esc 仍然收起。
- **空格的键值是 `' '`**：`KeyboardEvent.key` 对空格返回一个空格字符，不是 `'Space'`。自定义 `openKeys` 时照此写。
- **禁用时什么都不做**：`disabled` 为 `true` 时直接返回 `false`，也不调用 `preventDefault`。
- **不持有状态**：它不记录浮层是否展开，每次按键都通过 `isOpen()` 现读，所以可以在 `setup` 之外创建，也没有需要清理的东西。
