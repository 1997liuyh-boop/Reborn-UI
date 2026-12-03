---
title: useDarkMode
description: UniApp 端全应用共享的暗色模式开关：记住用户的选择，H5 上同步 html 的 dark 类，页面栈里的每一页读到的都是同一份状态。
category: 主题
navigation:
  badges:
    - label: UniApp
      color: success
---

`useDarkMode` 返回当前是否暗色，以及设置、切换它的两个函数。UniApp 工程的演示页用它做主题开关，`App.vue` 用它接收外部指定的主题，`RebornPickerView` 用它决定自身的绘制颜色。你的页面需要一个暗色开关，或者自己写的组件要按明暗主题取不同的颜色值时，直接用它，不要另存一份状态。

状态放在模块级，整个应用只有一份，第一次调用时初始化。这样做是因为 uni-app 用 `navigateTo` 打开新页面时，上一页留在页面栈里不卸载：如果每页各存一份，在后一页切了主题再返回，前一页的开关图标和页面根类名都还是旧值。

设置主题时它依次做三件事：更新 `isDark`；在 H5 上给 `<html>` 加上或移除 `dark` 类；把布尔值写进本地存储的 `darkMode`。存储写不进去时前两步照常生效，只是下次进入不记得这次的选择。小程序和 App 没有共享的 `<html>` 根节点，暗色类要由每个页面自己用 `page-meta` 挂上，见下面的示例。

## API

```ts
function useDarkMode(): {
  isDark: Readonly<Ref<boolean>>
  setDarkMode: (value: boolean) => void
  toggleDarkMode: () => void
}
```

| 成员 | 说明 |
| :--- | :--- |
| `isDark` | 当前是否暗色，只读。所有调用方拿到的是同一个引用。 |
| `setDarkMode` | 设为指定的主题，同步 H5 的 `dark` 类并写存储。 |
| `toggleDarkMode` | 在明暗之间切换，等价于 `setDarkMode(!isDark.value)`。 |

第一次调用 `useDarkMode()` 时的初始化规则：

| 存储里的 `darkMode` | 初值 | 副作用 |
| :--- | :--- | :--- |
| 不是布尔值（没有存过，或同名键里存的是别的类型，如字符串 `'light'`） | 取宿主 / 系统主题：App 端读应用主题，设为跟随系统时读系统主题；H5 与小程序读宿主主题，读不到按浅色。读取接口不存在时也按浅色。 | 无。不写存储，不覆盖已有的值，也不改 `<html>` 的类名。 |
| 布尔值 | 按记录恢复。 | H5 上同步 `<html>` 的 `dark` 类，并把值写回存储。 |

## 使用示例

### 页面里的主题开关

```vue
<script setup lang="ts">
import { useDarkMode } from '@/composables/useDarkMode'

const { isDark, toggleDarkMode } = useDarkMode()
</script>

<template>
  <!-- 小程序与 App 没有共享的 html 根节点，暗色类由每个页面自己挂 -->
  <page-meta :root-class="isDark ? 'dark' : ''" />

  <view class="min-h-screen bg-white p-[32rpx] dark:bg-black">
    <view class="text-[28rpx] text-black dark:text-white" @click="toggleDarkMode">
      当前是{{ isDark ? '暗色' : '浅色' }}，点击切换
    </view>
  </view>
</template>
```

### 组件里按主题取颜色

类名解决不了的场景（canvas 绘制、行内样式里的颜色值）直接读 `isDark`。`RebornPickerView` 在 Android 上用 canvas 画选项文字，颜色就是这样取的：

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useDarkMode } from '@/composables/useDarkMode'

const { isDark } = useDarkMode()

/** 绘制文字用的颜色，随主题切换 */
const textColor = computed(() => (isDark.value ? 'white' : '#666666'))
</script>
```

### 接收外部指定的主题

主题由应用之外决定时（宿主容器下发、自己监听系统主题变化），在拿到结果的地方调用 `setDarkMode`。UniApp 工程的 `App.vue` 在 H5 下就是这样接收外层页面发来的主题消息的：

```ts
import { useDarkMode } from '@/composables/useDarkMode'

const { setDarkMode } = useDarkMode()

function handleThemeMessage(event: MessageEvent) {
  const { type, theme } = event.data ?? {}
  if (type === 'theme-change' && (theme === 'dark' || theme === 'light')) {
    setDarkMode(theme === 'dark')
  }
}

// 仅 H5：在 onLaunch 里 window.addEventListener('message', handleThemeMessage)
```

## 使用说明

- **全应用只有一份状态**：`isDark` 是模块级的，不随某个页面或组件销毁。在任意页面切换，页面栈里的其他页面、所有读它的组件同时更新。没有监听器也没有定时器，不需要清理，在 `setup` 之外调用也可以。
- **每个页面都要自己挂 `page-meta`**：H5 上 `dark` 类加在 `<html>` 上，全局生效；小程序与 App 端它不会替你改页面根节点，漏掉 `<page-meta :root-class="isDark ? 'dark' : ''" />` 的页面，`dark:` 类名不会生效，尽管 `isDark` 已经是 `true`。
- **`isDark` 是只读的**：对它赋值不会生效。改主题只能通过 `setDarkMode` / `toggleDarkMode`，存储和 H5 的类名才会一起更新。
- **没有布尔记录时不留痕迹**：只读取、从未调用过设置函数时，它不写存储，也不动 `<html>` 的类名。这是有意的：`RebornPickerView` 渲染时就会调用它，如果你用自己的方式管理暗色，渲染一个选择器不该把你设好的 `dark` 类去掉，或替你写下一条存储记录。
- **自己管理暗色时要把结果同步给它**：`RebornPickerView` 的绘制颜色、遮罩与指示器样式只认 `isDark`。你若不用它的开关，而是自己挂 `dark` 类，就在主题变化时调用一次 `setDarkMode(当前是否暗色)`，否则暗色页面里的选择器仍按浅色绘制。注意这次调用会写存储，H5 上也会按传入的值改 `<html>` 的类名。
- **不跟随系统主题的后续变化**：宿主 / 系统主题只在「没有存储记录」时用来取初值，之后系统切换明暗它不会知道。需要跟随时自己监听变化，再调用 `setDarkMode`。一旦调用过设置函数，存储里就有了记录，下次启动按记录恢复，不再看系统主题。
- **存储键是固定的 `darkMode`，只认布尔值**：初始化时读到的不是布尔值就当作没有记录，既不拿它当主题，也不覆盖它，所以你的项目里若已有同名的记录（比如存着字符串 `'light'`），渲染组件不会改动它。但键名没有前缀，一旦调用 `setDarkMode` / `toggleDarkMode`，这个键就会被写成布尔值，仍然不要用同一个键存别的东西。
- **存储写入失败不影响切换**：写存储放在最后并且吞掉了异常，配额已满、隐私模式这类写不进去的情况下，`isDark` 与 H5 的 `dark` 类照常更新，只是下次进入时没有记录可恢复，按宿主 / 系统主题取初值。
- **只用于 UniApp 端**：模块级状态在没有服务端渲染的 UniApp 里是安全的；有服务端渲染的工程里，模块级状态会被所有请求共享，不要把这个文件原样搬过去。
