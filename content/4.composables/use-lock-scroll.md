---
title: useLockScroll
description: UniApp H5 端的页面滚动锁：传入「是否需要锁定」的函数，展开时锁住页面滚动，多个遮罩叠加时共享计数，最后一个关闭才解锁。
category: 浮层
navigation:
  badges:
    - label: UniApp
      color: success
---

`useLockScroll` 是 UniApp 端 `reborn-overlay` 用来锁页面滚动的函数，`reborn-popup` 等建立在遮罩之上的组件经由它间接使用。它只在 H5 平台起作用：H5 的页面滚动发生在文档上，遮罩盖住页面后底下的内容仍能被滚轮和触摸拖动，需要改 `body` 的样式才能锁住。小程序与 App 端没有 `document`，在那里调用它拿到的是什么也不做的空实现，不会报错；这些平台上库内靠拦截遮罩上的 `touchmove` 阻止滚动穿透。

用法是声明式的：传入一个返回「当前是否需要锁定」的函数，内部监听它的变化，变为 `true` 时上锁、变为 `false` 时解锁，组件卸载或被 `KeepAlive` 停用时自动解锁。计数放在模块级，所有调用方共用：计数从 0 变为 1 才写样式，回到 0 才还原，所以嵌套弹层关掉内层时不会把外层仍需要的锁解开。

自己封装全屏遮罩或弹层、又没有用 `reborn-overlay` 做底时，用它而不是直接改 `body` 的样式，否则会和库内遮罩互相解锁。

## API

```ts
function useLockScroll(shouldLock: () => boolean): {
  lock: () => void
  unlock: () => void
}
```

| 成员 | 说明 |
| :--- | :--- |
| `shouldLock` | 返回当前是否需要锁定的函数，只接受函数。调用时立即求值一次（以打开状态挂载的遮罩也会上锁），之后随它依赖的响应式状态变化自动上锁、解锁。 |
| `lock` | 手动上锁。当前调用方未持锁时计数加 1，已持锁时重复调用不会重复计数。 |
| `unlock` | 手动解锁。只有持锁时才让计数减 1，计数归零时还原页面样式。 |

一般只需要传 `shouldLock`，返回值可以不接。`lock` / `unlock` 与自动逻辑共用同一个持锁标记：手动 `lock()` 之后，要等 `shouldLock` 的结果变为 `false`、手动 `unlock()` 或组件卸载才会释放。没有 `document` 的平台上，`shouldLock` 不会被求值，返回的 `lock` / `unlock` 是空函数。

计数从 0 变为 1 时写入的样式，回到 0 时全部还原：

| 元素 | 样式 | 解锁时 |
| :--- | :--- | :--- |
| `body` | `overflow: hidden` | 还原为上锁前的行内值 |
| `html`、`body` | `overscroll-behavior: none` | 还原为上锁前的行内值 |

## 使用示例

```vue
<script setup lang="ts">
import { useLockScroll } from '@/composables/useLockScroll'

interface Props {
  /** 展开时是否锁定页面滚动 */
  lockScroll?: boolean
}

const props = withDefaults(defineProps<Props>(), { lockScroll: true })

/** 遮罩是否显示，双向绑定 */
const show = defineModel<boolean>({ default: false })

/** 小程序与 App 端靠拦截 touchmove 阻止滚动穿透，处理函数本身不需要做事 */
function noop() {}

// 在 setup 顶层调用；显示且允许锁定时上锁，任一条件不满足即解锁
// 各端都可以直接调用：小程序与 App 端没有 document，这里拿到的是空实现
useLockScroll(() => show.value && props.lockScroll)
</script>

<template>
  <view
    v-if="show"
    style="position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 10; background: rgba(0, 0, 0, 0.5);"
    @touchmove.stop.prevent="noop"
    @click="show = false"
  >
    <slot />
  </view>
</template>
```

## 两端差异

Web 端对应的是 [useGlobalScrollLock](/composables/use-global-scroll-lock)。两端各有一份实现，文件互相独立，`init` 按平台只复制其中一份，不会在同一个项目里同时出现，也不共享计数。它们解决的是同一个问题（多个遮罩叠加时不互相解锁），做法相同的部分是「模块级计数，每个调用方各记自己是否持锁」，其余都不一样：

| | Web 端 `useGlobalScrollLock` | UniApp 端 `useLockScroll` |
| :--- | :--- | :--- |
| 调用方式 | 返回 `acquire` / `release` / `isHolding`，何时上锁由调用方决定 | 传入 `shouldLock` 函数，内部监听并自动上锁、解锁；另返回 `lock` / `unlock` |
| 锁的对象 | `document.scrollingElement`（经 `@vueuse/core` 的 `useScrollLock`），不动 `body` | `body` 的 `overflow`，外加 `html`、`body` 的 `overscroll-behavior` |
| 滚动条占位 | 页面有滚动条时给 `<html>` 写行内的 `scrollbar-gutter: stable`，解锁时还原 | 没有 |
| 释放时机 | 调用方可以把 `release()` 推迟到离场动画结束 | 状态变化立即解锁 |
| 自动清理 | 登记在作用域上，组件 `setup` 与 `effectScope` 内都有效 | 登记在组件生命周期上，只在组件 `setup` 内有效；额外处理 `KeepAlive` 的停用与激活 |
| 环境保护 | `acquire()` 在没有 `document` 时直接返回，服务端可调用 | 没有 `document` 时整个函数返回空实现，小程序与 App 端可调用 |

## 使用说明

- **只在 H5 生效，其它平台调用不报错**：函数开头判断有没有 `document`，没有就直接返回空实现，不建监听、不登记生命周期钩子，所以各端可以写同一份代码。库内的 `reborn-overlay` 仍把 `import` 和调用放在 `#ifdef H5` 条件编译块里，非 H5 端不编译这两行；自己封装组件时两种写法都可以。空实现不负责防穿透，小程序与 App 端仍要像上面的示例那样拦截遮罩上的 `touchmove`。
- **必须在组件 `setup` 顶层调用**：清理登记在 `onBeforeUnmount`、`onActivated`、`onDeactivated` 上，这些钩子只在组件 `setup` 里有效。在事件回调或组件之外调用时，监听不会停止，锁也不会随组件卸载释放。
- **`KeepAlive` 停用时释放，激活时重新上锁**：页面被缓存、切到后台时调用 `unlock()`，不会带着锁进入下一个页面；再次激活时重新对 `shouldLock()` 求值，为 `true` 就上锁。
- **状态一变立即解锁**：`shouldLock` 的结果变为 `false` 的那一刻就解锁，不等遮罩的离场动画结束。离场动画期间页面已经可以滚动。
- **解锁还原的是上锁前的行内值**：计数从 0 变为 1 时记下 `body` 的行内 `overflow` 以及 `html`、`body` 的行内 `overscroll-behavior`，归零时原样写回，页面自己设过的值不会丢。记录只在 0 变 1 那一刻做一次：持锁期间别处又改了 `body.style.overflow` 的话，解锁时会被上锁前的值盖掉。需要锁页面时统一走本函数，不要另外手写 `body.style.overflow`。
- **不补偿滚动条宽度**：上锁后 `body` 的滚动条消失，没有占位处理。在桌面浏览器里预览 H5 时，页面内容会横向移动一个滚动条的宽度。
